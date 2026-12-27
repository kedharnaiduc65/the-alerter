import {
  LocationData,
  LocationFixType,
  LocationPermissionState,
} from '../types/disaster';
import { INDIAN_DISTRICTS, DistrictPreset } from '../data/disasterData';
import { StorageService } from './storage';

export type LocationErrorCode =
  | 'PERMISSION_DENIED'
  | 'POSITION_UNAVAILABLE'
  | 'TIMEOUT'
  | 'INSECURE_CONTEXT'
  | 'UNSUPPORTED'
  | 'UNKNOWN';

export interface LocationError {
  code: LocationErrorCode;
  message: string;
  details: string;
  suggestManual: boolean;
  canOpenSettings?: boolean;
}

export interface LocationFixResult {
  success: boolean;
  location?: LocationData;
  error?: LocationError;
}

export interface LocationAcquisitionProgress {
  accuracyMeters: number | null;
  provider: string;
  sampleCount: number;
  statusText: string;
}

interface RawPositionFix {
  latitude: number;
  longitude: number;
  accuracy: number | null;
  altitude: number | null;
  speed: number | null;
  heading: number | null;
  timestamp: number;
  provider: string;
  usedHighAccuracy: boolean;
}

interface ReverseGeocodeResult {
  locality?: string;
  district?: string;
  state?: string;
  postcode?: string;
  country?: string;
}

const TARGET_HIGH_ACCURACY_M = 20;
const WATCH_MAX_DURATION_MS = 10000;
const WATCH_MIN_REFINEMENT_MS = 1800;

export class LocationService {
  /**
   * Detect if running inside THE ALERTER Android APK with native GNSS bridge.
   */
  public static hasNativeAndroidLocation(): boolean {
    if (typeof window === 'undefined') return false;
    const bridge = (window as any).AlerterNative;
    return !!(bridge && typeof bridge.requestLocationFix === 'function');
  }

  /**
   * Open Android system Location Settings when GPS toggle is turned off on phone.
   */
  public static openNativeLocationSettings(): boolean {
    if (typeof window === 'undefined') return false;
    const bridge = (window as any).AlerterNative;
    if (bridge && typeof bridge.openLocationSettings === 'function') {
      try {
        bridge.openLocationSettings();
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }

  /**
   * Check permission status across native Android bridge and W3C Permissions API.
   */
  public static async queryPermissionStatus(): Promise<LocationPermissionState> {
    if (typeof window === 'undefined') return 'unknown';

    if (LocationService.hasNativeAndroidLocation()) {
      try {
        const bridge = (window as any).AlerterNative;
        if (typeof bridge.getLocationPermissionStatus === 'function') {
          const state = String(bridge.getLocationPermissionStatus());
          if (state === 'granted' || state === 'denied' || state === 'prompt') {
            return state;
          }
        }
      } catch {
        // Fall through to browser check
      }
    }

    if (!('geolocation' in navigator)) {
      return 'unavailable';
    }

    try {
      if ('permissions' in navigator && navigator.permissions?.query) {
        const status = await navigator.permissions.query({ name: 'geolocation' });
        return status.state as LocationPermissionState;
      }
    } catch {
      // Some mobile browsers (e.g. iOS Safari) do not support querying geolocation permissions
    }

    return 'prompt';
  }

  /**
   * Acquire a genuine high-accuracy live device GPS fix.
   *
   * 1. On Android APK: uses Google Play Services FusedLocationProviderClient + raw GNSS
   *    via `window.AlerterNative.requestLocationFix` with progressive accuracy refinement.
   * 2. On Mobile & Desktop Browsers: uses multi-sample `navigator.geolocation.watchPosition`
   *    with `enableHighAccuracy: true` so the phone's GPS radio warms up and locks onto
   *    satellites (refining from coarse cell-tower fixes down to <=20m) instead of returning
   *    the very first noisy cell-tower reading.
   * 3. Never fabricates coordinates.
   */
  public static async acquireLiveFix(
    onProgress?: (progress: LocationAcquisitionProgress) => void
  ): Promise<LocationFixResult> {
    if (typeof window === 'undefined') {
      return {
        success: false,
        error: {
          code: 'UNSUPPORTED',
          message: 'Location hardware unavailable outside browser/device runtime.',
          details: 'Please select your district manually.',
          suggestManual: true,
        },
      };
    }

    let rawFix: RawPositionFix | null = null;
    let fixError: LocationError | null = null;

    // Path A: Native Android FusedLocation / Hardware GNSS Bridge
    if (LocationService.hasNativeAndroidLocation()) {
      onProgress?.({
        accuracyMeters: null,
        provider: 'Android Fused GNSS',
        sampleCount: 0,
        statusText: 'Locking Android GPS / GNSS satellites...',
      });

      const nativeResult = await LocationService.acquireNativeAndroidFix(onProgress);
      if (nativeResult.fix) {
        rawFix = nativeResult.fix;
      } else if (nativeResult.error) {
        // If explicitly denied or GPS turned off, return immediately with Android guidance
        if (
          nativeResult.error.code === 'PERMISSION_DENIED' ||
          nativeResult.error.code === 'POSITION_UNAVAILABLE'
        ) {
          return { success: false, error: nativeResult.error };
        }
        fixError = nativeResult.error;
      }
    }

    // Path B: Browser / WebView W3C Geolocation API (Multi-sample GNSS Refinement)
    if (!rawFix) {
      const browserResult = await LocationService.acquireBrowserRefinedFix(onProgress);
      if (browserResult.fix) {
        rawFix = browserResult.fix;
      } else {
        fixError = browserResult.error || fixError;
      }
    }

    if (!rawFix) {
      return {
        success: false,
        error: fixError || {
          code: 'UNKNOWN',
          message: 'Unable to acquire device GPS fix.',
          details: 'Ensure phone GPS is turned ON and retry outdoors or near a window.',
          suggestManual: true,
        },
      };
    }

    const { latitude, longitude, accuracy, altitude, speed, heading, timestamp, provider, usedHighAccuracy } = rawFix;
    const roundedAccuracy = accuracy !== null && !isNaN(accuracy) ? Math.round(accuracy) : null;
    const roundedAltitude = altitude !== null && !isNaN(altitude) ? Math.round(altitude) : null;

    // Honest fix classification: LIVE only when horizontal accuracy <= 100m
    const fixType: LocationFixType =
      roundedAccuracy !== null && roundedAccuracy <= 100 ? 'LIVE' : 'APPROXIMATE';

    // Compute true Haversine distance to nearest monitored Indian district
    const { preset: closestDistrict, distanceKm: nearestDistrictKm } =
      LocationService.findClosestDistrictWithDistance(latitude, longitude);

    // Reverse geocode exact locality/district/state/postcode when online
    const geocoded = await LocationService.reverseGeocode(latitude, longitude);

    const isNearKnownDistrict = nearestDistrictKm <= 80;
    const districtName =
      geocoded.district ||
      geocoded.locality ||
      (isNearKnownDistrict ? closestDistrict.name : `Lat ${latitude.toFixed(3)}, Lon ${longitude.toFixed(3)}`);
    const stateName =
      geocoded.state ||
      geocoded.country ||
      (isNearKnownDistrict ? closestDistrict.state : 'Live Coordinates');

    const localityName =
      geocoded.locality && geocoded.locality.toLowerCase() !== districtName.toLowerCase()
        ? geocoded.locality
        : undefined;

    const accuracyTier =
      roundedAccuracy !== null && roundedAccuracy <= 25
        ? 'High-Precision GNSS Lock'
        : roundedAccuracy !== null && roundedAccuracy <= 100
        ? 'Live GPS Lock'
        : usedHighAccuracy
        ? 'Approximate GNSS/Network Fix'
        : 'Network/Wi-Fi Positioning';

    const zoneText = isNearKnownDistrict
      ? `${provider} (${accuracyTier}) · ${closestDistrict.zoneClassification}`
      : `${provider} (${accuracyTier}) · Exact Coordinates`;

    const liveLocation: LocationData = {
      mode: 'gps',
      fixType,
      locality: localityName,
      district: districtName,
      state: stateName,
      postcode: geocoded.postcode,
      country: geocoded.country,
      coordinates: { latitude, longitude },
      accuracyMeters: roundedAccuracy,
      altitudeMeters: roundedAltitude,
      speedMps: speed !== null && !isNaN(speed) ? Math.round(speed * 10) / 10 : null,
      headingDeg: heading !== null && !isNaN(heading) ? Math.round(heading) : null,
      provider,
      nearestDistrictKm: Math.round(nearestDistrictKm * 10) / 10,
      lastUpdated: new Date(timestamp || Date.now()).toISOString(),
      vulnerabilityRating: isNearKnownDistrict ? closestDistrict.vulnerabilityRating : 'Moderate',
      zoneClassification: zoneText,
    };

    StorageService.setLocation(liveLocation);

    return {
      success: true,
      location: liveLocation,
    };
  }

  /**
   * Native Android FusedLocationProviderClient + LocationManager bridge query.
   */
  private static acquireNativeAndroidFix(
    onProgress?: (progress: LocationAcquisitionProgress) => void
  ): Promise<{ fix?: RawPositionFix; error?: LocationError }> {
    return new Promise((resolve) => {
      const bridge = (window as any).AlerterNative;
      const requestId = `loc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      let settled = false;
      let sampleCount = 0;

      const prevProgress = (window as any).onNativeLocationProgress;
      const prevResult = (window as any).onNativeLocationResult;

      const cleanup = () => {
        (window as any).onNativeLocationProgress = prevProgress;
        (window as any).onNativeLocationResult = prevResult;
      };

      const safetyTimer = setTimeout(() => {
        if (settled) return;
        settled = true;
        cleanup();
        try {
          bridge.stopLocationWatch?.();
        } catch {}
        resolve({
          error: {
            code: 'TIMEOUT',
            message: 'Native Android GPS fix timed out.',
            details: 'Could not lock satellite signal within 14 seconds. Retrying browser geolocation...',
            suggestManual: true,
          },
        });
      }, 14500);

      (window as any).onNativeLocationProgress = (payload: any) => {
        if (!payload || payload.requestId !== requestId) return;
        sampleCount += 1;
        const acc = typeof payload.accuracy === 'number' ? Math.round(payload.accuracy) : null;
        onProgress?.({
          accuracyMeters: acc,
          provider: payload.provider || 'Android Fused GNSS',
          sampleCount,
          statusText: acc !== null ? `Refining phone GPS (±${acc}m)...` : 'Refining phone GPS...',
        });
      };

      (window as any).onNativeLocationResult = (payload: any) => {
        if (!payload || payload.requestId !== requestId || settled) return;
        settled = true;
        clearTimeout(safetyTimer);
        cleanup();

        if (payload.success && payload.coords) {
          const c = payload.coords;
          resolve({
            fix: {
              latitude: Number(c.latitude),
              longitude: Number(c.longitude),
              accuracy: typeof c.accuracy === 'number' ? c.accuracy : null,
              altitude: typeof c.altitude === 'number' ? c.altitude : null,
              speed: typeof c.speed === 'number' ? c.speed : null,
              heading: typeof c.bearing === 'number' ? c.bearing : null,
              timestamp: typeof c.timestamp === 'number' ? c.timestamp : Date.now(),
              provider: c.provider || 'Android Fused GNSS',
              usedHighAccuracy: true,
            },
          });
        } else {
          const code = (payload.code as LocationErrorCode) || 'UNKNOWN';
          resolve({
            error: {
              code,
              message: payload.message || 'Android location acquisition failed.',
              details: payload.details || 'Ensure Precise Location is enabled in phone settings.',
              suggestManual: true,
              canOpenSettings: code === 'POSITION_UNAVAILABLE',
            },
          });
        }
      };

      try {
        bridge.requestLocationFix(requestId);
      } catch (err: any) {
        if (!settled) {
          settled = true;
          clearTimeout(safetyTimer);
          cleanup();
          resolve({
            error: {
              code: 'UNKNOWN',
              message: 'Failed to invoke Android native location bridge.',
              details: err?.message || 'Falling back to standard geolocation.',
              suggestManual: true,
            },
          });
        }
      }
    });
  }

  /**
   * High-accuracy multi-sample browser geolocation acquisition.
   * Uses watchPosition so mobile phones refine from initial coarse cell-tower fix
   * to true GNSS satellite accuracy (<= 20m).
   */
  private static async acquireBrowserRefinedFix(
    onProgress?: (progress: LocationAcquisitionProgress) => void
  ): Promise<{ fix?: RawPositionFix; error?: LocationError }> {
    if (!('geolocation' in navigator)) {
      return {
        error: {
          code: 'UNSUPPORTED',
          message: 'Hardware Geolocation is not supported in this browser.',
          details: 'Your device or browser lacks GPS sensor integration. Please select your district manually.',
          suggestManual: true,
        },
      };
    }

    // Allow HTTPS, localhost, 127.0.0.1, and file:// (Android WebView)
    const protocol = window.location.protocol;
    const host = window.location.hostname;
    const isAllowedContext =
      protocol === 'https:' ||
      protocol === 'file:' ||
      host === 'localhost' ||
      host === '127.0.0.1';

    if (!isAllowedContext) {
      return {
        error: {
          code: 'INSECURE_CONTEXT',
          message: 'Mobile GPS requires HTTPS or the installed Android app.',
          details: 'Browsers block GPS sensors on unencrypted HTTP links. Open via HTTPS or use the Android APK.',
          suggestManual: true,
        },
      };
    }

    onProgress?.({
      accuracyMeters: null,
      provider: 'Device GNSS / GPS',
      sampleCount: 0,
      statusText: 'Acquiring high-accuracy GPS satellite lock...',
    });

    // Stage 1: Multi-sample high-accuracy watchPosition refinement
    const highAccAttempt = await new Promise<{
      position?: GeolocationPosition;
      error?: GeolocationPositionError;
    }>((resolve) => {
      let bestPosition: GeolocationPosition | null = null;
      let sampleCount = 0;
      let settled = false;
      const startTime = Date.now();
      let watchId: number | null = null;

      const finish = (pos?: GeolocationPosition, err?: GeolocationPositionError) => {
        if (settled) return;
        settled = true;
        if (watchId !== null) {
          try {
            navigator.geolocation.clearWatch(watchId);
          } catch {}
        }
        clearTimeout(overallTimer);
        resolve({ position: pos, error: err });
      };

      const overallTimer = setTimeout(() => {
        if (bestPosition) {
          finish(bestPosition);
        } else {
          finish(undefined, {
            code: 3,
            message: 'High-accuracy GNSS lock timed out',
            PERMISSION_DENIED: 1,
            POSITION_UNAVAILABLE: 2,
            TIMEOUT: 3,
          } as GeolocationPositionError);
        }
      }, WATCH_MAX_DURATION_MS);

      try {
        watchId = navigator.geolocation.watchPosition(
          (pos) => {
            sampleCount += 1;
            const acc = pos.coords.accuracy;
            const elapsed = Date.now() - startTime;

            const isBetter =
              !bestPosition ||
              acc < bestPosition.coords.accuracy ||
              (acc <= bestPosition.coords.accuracy + 5 && pos.timestamp > bestPosition.timestamp);

            if (isBetter) {
              bestPosition = pos;
              onProgress?.({
                accuracyMeters: Math.round(acc),
                provider: acc <= 35 ? 'GNSS Hardware GPS' : 'GPS / Wi-Fi Hybrid',
                sampleCount,
                statusText: `Refining GPS accuracy (±${Math.round(acc)}m)...`,
              });
            }

            // Lock immediately once we have a crisp high-accuracy fix after brief refinement
            if (
              bestPosition &&
              bestPosition.coords.accuracy <= TARGET_HIGH_ACCURACY_M &&
              (elapsed >= WATCH_MIN_REFINEMENT_MS || sampleCount >= 2)
            ) {
              finish(bestPosition);
            } else if (
              bestPosition &&
              bestPosition.coords.accuracy <= 50 &&
              elapsed >= 4500
            ) {
              finish(bestPosition);
            }
          },
          (err) => {
            if (err.code === err.PERMISSION_DENIED) {
              finish(undefined, err);
            } else if (bestPosition) {
              finish(bestPosition);
            } else if (err.code === err.POSITION_UNAVAILABLE) {
              finish(undefined, err);
            }
          },
          {
            enableHighAccuracy: true,
            timeout: WATCH_MAX_DURATION_MS,
            maximumAge: 0,
          }
        );
      } catch (e: any) {
        finish(undefined, {
          code: 2,
          message: e?.message || 'Geolocation watch failed',
          PERMISSION_DENIED: 1,
          POSITION_UNAVAILABLE: 2,
          TIMEOUT: 3,
        } as GeolocationPositionError);
      }
    });

    if (highAccAttempt.position) {
      const c = highAccAttempt.position.coords;
      return {
        fix: {
          latitude: c.latitude,
          longitude: c.longitude,
          accuracy: c.accuracy ?? null,
          altitude: c.altitude ?? null,
          speed: c.speed ?? null,
          heading: c.heading ?? null,
          timestamp: highAccAttempt.position.timestamp,
          provider: c.accuracy && c.accuracy <= 40 ? 'GNSS Hardware GPS' : 'Device GPS / Wi-Fi',
          usedHighAccuracy: true,
        },
      };
    }

    if (highAccAttempt.error?.code === 1) {
      return {
        error: {
          code: 'PERMISSION_DENIED',
          message: 'Location permission was denied.',
          details:
            'Allow Precise Location in your phone/browser settings so THE ALERTER can lock your exact location and local weather.',
          suggestManual: true,
        },
      };
    }

    // Stage 2: Indoor cellular / Wi-Fi fallback
    onProgress?.({
      accuracyMeters: null,
      provider: 'Network / Wi-Fi Positioning',
      sampleCount: 0,
      statusText: 'Satellite occluded indoors — trying Wi-Fi/Cellular fix...',
    });

    try {
      const fallbackPos = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: false,
          timeout: 6500,
          maximumAge: 30000,
        });
      });

      const c = fallbackPos.coords;
      return {
        fix: {
          latitude: c.latitude,
          longitude: c.longitude,
          accuracy: c.accuracy ?? null,
          altitude: c.altitude ?? null,
          speed: c.speed ?? null,
          heading: c.heading ?? null,
          timestamp: fallbackPos.timestamp,
          provider: 'Network / Wi-Fi Positioning',
          usedHighAccuracy: false,
        },
      };
    } catch (fallbackErr: any) {
      let code: LocationErrorCode = 'UNKNOWN';
      let message = 'Unable to determine device location.';
      let details = 'GPS satellite and cellular/Wi-Fi positioning lock failed.';

      if (fallbackErr?.code === 2 || highAccAttempt.error?.code === 2) {
        code = 'POSITION_UNAVAILABLE';
        message = 'Phone GPS / location sensors are unavailable or turned off.';
        details = 'Turn ON Location/GPS in your phone quick settings and tap Refresh.';
      } else if (fallbackErr?.code === 3 || highAccAttempt.error?.code === 3) {
        code = 'TIMEOUT';
        message = 'Location request timed out after satellite and network queries.';
        details = 'Move closer to a window or outdoors, or pick your district manually below.';
      }

      return {
        error: {
          code,
          message,
          details,
          suggestManual: true,
          canOpenSettings: code === 'POSITION_UNAVAILABLE' && LocationService.hasNativeAndroidLocation(),
        },
      };
    }
  }

  /**
   * Dual-provider reverse geocoding (BigDataCloud primary + OSM Nominatim enrichment)
   * to resolve exact neighborhood/locality, district/city, state, and postal code.
   */
  public static async reverseGeocode(
    latitude: number,
    longitude: number
  ): Promise<ReverseGeocodeResult> {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return {};
    }
    if (StorageService.isSimulatedOffline()) {
      return {};
    }

    const result: ReverseGeocodeResult = {};

    // 1. Primary fast client-safe reverse geocoder (BigDataCloud)
    try {
      const bdcUrl = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude.toFixed(5)}&longitude=${longitude.toFixed(5)}&localityLanguage=en`;
      const res = await fetch(bdcUrl, { signal: AbortSignal.timeout(4000) });
      if (res.ok) {
        const json = await res.json();
        const adminList: any[] = json.localityInfo?.administrative || [];
        // Try to find Indian/regional district level (adminLevel 5 or 6)
        const districtEntry = adminList.find(
          (a) =>
            a?.name &&
            (a.adminLevel === 5 ||
              a.adminLevel === 6 ||
              String(a.description || '').toLowerCase().includes('district'))
        );

        result.locality = json.locality || undefined;
        result.district = json.city || districtEntry?.name || json.locality || undefined;
        result.state = json.principalSubdivision || undefined;
        result.postcode = json.postcode || undefined;
        result.country = json.countryName || undefined;
      }
    } catch {
      // Continue to secondary fallback
    }

    // 2. Secondary enrichment (OpenStreetMap Nominatim) if locality/district/postcode still missing
    if (!result.district || !result.locality || !result.postcode) {
      try {
        const nomUrl = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude.toFixed(5)}&lon=${longitude.toFixed(5)}&zoom=16&addressdetails=1`;
        const res = await fetch(nomUrl, {
          signal: AbortSignal.timeout(4000),
          headers: { Accept: 'application/json' },
        });
        if (res.ok) {
          const json = await res.json();
          const addr = json.address || {};
          const subLocality =
            addr.neighbourhood ||
            addr.suburb ||
            addr.residential ||
            addr.village ||
            addr.town ||
            addr.hamlet;
          const cityOrDistrict =
            addr.city ||
            addr.town ||
            addr.state_district ||
            addr.county ||
            addr.municipality ||
            addr.village;

          if (!result.locality && subLocality) result.locality = subLocality;
          if (!result.district && cityOrDistrict) {
            result.district = String(cityOrDistrict).replace(/\s+District$/i, '').trim();
          }
          if (!result.state && addr.state) result.state = addr.state;
          if (!result.postcode && addr.postcode) result.postcode = addr.postcode;
          if (!result.country && addr.country) result.country = addr.country;
        }
      } catch {
        // Keep whatever BigDataCloud resolved
      }
    }

    return result;
  }

  /**
   * Set a manually selected Indian district fallback.
   */
  public static setManualDistrict(preset: DistrictPreset): LocationData {
    const manualLocation: LocationData = {
      mode: 'manual',
      fixType: 'MANUALLY_SELECTED',
      locality: undefined,
      district: preset.name,
      state: preset.state,
      country: 'India',
      coordinates: preset.coordinates,
      accuracyMeters: null,
      altitudeMeters: null,
      provider: 'Manual District Preset',
      nearestDistrictKm: 0,
      lastUpdated: new Date().toISOString(),
      vulnerabilityRating: preset.vulnerabilityRating,
      zoneClassification: preset.zoneClassification,
    };

    StorageService.setLocation(manualLocation);
    return manualLocation;
  }

  /**
   * Calculate human-readable age of a location fix.
   */
  public static formatFixAge(timestampIso?: string | null): string {
    if (!timestampIso) return 'Unknown';
    try {
      const timeMs = new Date(timestampIso).getTime();
      if (isNaN(timeMs)) return 'Unknown';
      const diffMs = Date.now() - timeMs;
      const diffSecs = Math.floor(diffMs / 1000);
      if (diffSecs < 45) return 'Just now';
      const diffMins = Math.floor(diffMs / 60000);
      if (diffMins < 60) return `${diffMins}m ago`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `${diffHours}h ago`;
      const diffDays = Math.floor(diffHours / 24);
      return `${diffDays}d ago`;
    } catch {
      return 'Unknown';
    }
  }

  /**
   * True spherical Haversine distance in kilometers between two coordinates.
   */
  public static haversineDistanceKm(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
  ): number {
    const R = 6371;
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) *
        Math.cos(toRad(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  /**
   * Find nearest Indian district along with exact Haversine distance in km.
   */
  public static findClosestDistrictWithDistance(
    lat: number,
    lng: number
  ): { preset: DistrictPreset; distanceKm: number } {
    let closest = INDIAN_DISTRICTS[0];
    let minDistanceKm = Number.MAX_VALUE;

    for (const dist of INDIAN_DISTRICTS) {
      const d = LocationService.haversineDistanceKm(
        lat,
        lng,
        dist.coordinates.latitude,
        dist.coordinates.longitude
      );
      if (d < minDistanceKm) {
        minDistanceKm = d;
        closest = dist;
      }
    }
    return { preset: closest, distanceKm: minDistanceKm };
  }

  /**
   * Helper to find nearest Indian district for geofencing context.
   */
  public static findClosestDistrict(lat: number, lng: number): DistrictPreset {
    return LocationService.findClosestDistrictWithDistance(lat, lng).preset;
  }
}
