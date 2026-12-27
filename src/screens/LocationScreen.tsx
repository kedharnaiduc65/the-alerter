import React, { useState, useEffect } from 'react';
import {
  MapPin,
  Navigation,
  Database,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  Compass,
  Crosshair,
  Search,
  RefreshCw,
  Info,
  Shield,
  Smartphone,
  Lock,
} from 'lucide-react';
import {
  Language,
  LocationData,
  LocationFixType,
  LocationPermissionState,
} from '../types/disaster';
import { translations } from '../i18n/translations';
import { INDIAN_DISTRICTS, DistrictPreset } from '../data/disasterData';
import {
  LocationService,
  LocationFixResult,
  LocationAcquisitionProgress,
} from '../services/locationService';

interface LocationScreenProps {
  currentLang: Language;
  location: LocationData;
  onUpdateLocation: (newLocation: LocationData) => void;
  onBack: () => void;
}

export const LocationScreen: React.FC<LocationScreenProps> = ({
  currentLang,
  location,
  onUpdateLocation,
  onBack,
}) => {
  const t = translations[currentLang];
  const [isLocating, setIsLocating] = useState(false);
  const [gpsProgress, setGpsProgress] = useState<LocationAcquisitionProgress | null>(null);
  const [errorDetails, setErrorDetails] = useState<LocationFixResult['error'] | null>(null);
  const [searchFilter, setSearchFilter] = useState('');
  const [permissionState, setPermissionState] = useState<LocationPermissionState>('unknown');
  const isNativeAndroid = LocationService.hasNativeAndroidLocation();

  useEffect(() => {
    LocationService.queryPermissionStatus().then(setPermissionState);
  }, []);

  // 1. Acquire Live GPS Fix (with multi-sample GNSS refinement)
  const handleAcquireGps = async () => {
    setIsLocating(true);
    setErrorDetails(null);
    setGpsProgress(null);

    const result = await LocationService.acquireLiveFix((prog) => {
      setGpsProgress(prog);
    });
    setIsLocating(false);
    setGpsProgress(null);

    if (result.success && result.location) {
      onUpdateLocation(result.location);
      LocationService.queryPermissionStatus().then(setPermissionState);
    } else if (result.error) {
      setErrorDetails(result.error);
      LocationService.queryPermissionStatus().then(setPermissionState);
    }
  };

  // 2. Select District Manually
  const handleSelectDistrict = (preset: DistrictPreset) => {
    const updated = LocationService.setManualDistrict(preset);
    onUpdateLocation(updated);
    setErrorDetails(null);
  };

  const filteredDistricts = INDIAN_DISTRICTS.filter(
    (d) =>
      d.name.toLowerCase().includes(searchFilter.toLowerCase()) ||
      d.state.toLowerCase().includes(searchFilter.toLowerCase()) ||
      d.primaryRisk.toLowerCase().includes(searchFilter.toLowerCase())
  );

  const locationAge = LocationService.formatFixAge(location.lastUpdated);

  return (
    <div className="space-y-4 pb-8">
      {/* Header Info */}
      <div className="bg-white rounded-3xl border border-sky-200/90 p-4 sm:p-5 shadow-xs">
        <div className="flex items-start justify-between">
          <div>
            <div className="text-[11px] font-bold text-blue-700 uppercase tracking-wider mb-0.5">
              Platform Geolocation Engine
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              Location Service & Fallback Radar
            </h2>
            <p className="text-xs text-slate-500">
              Live GPS, horizontal sensor accuracy, and manual Indian district selection
            </p>
          </div>
        </div>

        {/* Current Active Location Card */}
        <div className="mt-4 p-4 rounded-2xl border bg-sky-50/70 border-sky-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div
                className={`p-2 rounded-2xl ${
                  (location?.fixType || 'CACHED') === 'LIVE'
                    ? 'bg-emerald-600 text-white animate-pulse'
                    : (location?.fixType || 'CACHED') === 'APPROXIMATE'
                    ? 'bg-amber-600 text-white'
                    : (location?.fixType || 'CACHED') === 'CACHED'
                    ? 'bg-blue-600 text-white'
                    : 'bg-indigo-600 text-white'
                }`}
              >
                {(location?.fixType || 'CACHED') === 'LIVE' ? (
                  <Navigation className="w-5 h-5" />
                ) : (location?.fixType || 'CACHED') === 'CACHED' ? (
                  <Database className="w-5 h-5" />
                ) : (
                  <Sliders className="w-5 h-5" />
                )}
              </div>
              <div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs font-black text-slate-900">
                    Fix Status: {location?.fixType === 'LIVE' ? 'Live GPS' : location?.fixType === 'APPROXIMATE' ? 'Approximate GPS' : location?.fixType === 'MANUALLY_SELECTED' ? 'Manually Selected' : 'Cached Location'}
                  </span>
                  <span className="text-[10px] text-slate-400">·</span>
                  <span className="text-[10px] text-slate-600 font-medium">
                    Age: {locationAge}
                  </span>
                </div>
                <h3 className="text-base font-extrabold text-slate-900">
                  {location.locality ? `${location.locality}, ` : ''}
                  {location.district}, {location.state}
                  {location.postcode ? ` (${location.postcode})` : ''}
                </h3>
              </div>
            </div>

            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-sky-200 text-blue-800 uppercase tracking-wider shadow-2xs">
              {location.mode}
            </span>
          </div>

          {/* Coordinates & Accuracy Grid */}
          <div className="mt-3.5 pt-3 border-t border-sky-200/80 grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-[11px] text-slate-600">
            <div>
              <span className="text-slate-400 block text-[10px]">Coordinates</span>
              <span className="font-mono font-bold text-slate-900">
                {Math.abs(location.coordinates.latitude).toFixed(5)}°{location.coordinates.latitude >= 0 ? 'N' : 'S'},{' '}
                {Math.abs(location.coordinates.longitude).toFixed(5)}°{location.coordinates.longitude >= 0 ? 'E' : 'W'}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Sensor Accuracy</span>
              <span className="font-bold text-slate-900 font-mono">
                {location.accuracyMeters !== null && location.accuracyMeters !== undefined
                  ? `±${location.accuracyMeters} metres`
                  : 'N/A (District Centroid)'}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Position Provider</span>
              <span className="font-bold text-slate-900">
                {location.provider || (location.mode === 'manual' ? 'Manual Preset' : 'Device GPS')}
              </span>
            </div>
          </div>

          <div className="mt-2.5 text-[11px] text-slate-600 bg-white/80 p-2.5 rounded-xl border border-sky-100">
            <strong className="text-slate-800">Zone Classification:</strong> {location.zoneClassification}
          </div>
        </div>
      </div>

      {/* Mode 1: Real Live GPS Fix Action */}
      <div className="bg-white rounded-3xl border border-sky-200/90 p-4 sm:p-5 shadow-xs">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
              <Crosshair className="w-4 h-4 text-emerald-700" />
              <span>1. Request Live Hardware GPS Fix</span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              {isNativeAndroid
                ? 'Uses Android FusedLocationProviderClient + raw GNSS hardware with multi-sample accuracy refinement (target ≤15m).'
                : 'Uses multi-sample high-accuracy GPS refinement (watchPosition) to lock satellites (target ≤20m) before fetching hyper-local weather.'}
            </p>
            <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-1 font-mono">
              <Lock className="w-3 h-3 text-slate-400" />
              <span>
                {isNativeAndroid ? 'Android Runtime Permission' : 'Browser Permission State'}: {permissionState.toUpperCase()}
              </span>
            </div>
          </div>

          <button
            onClick={handleAcquireGps}
            disabled={isLocating}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-2xl whitespace-nowrap transition-all shadow-md shadow-blue-500/20 disabled:opacity-60 min-h-[44px]"
          >
            {isLocating ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Locking GPS...</span>
              </>
            ) : (
              <>
                <Navigation className="w-3.5 h-3.5" />
                <span>Acquire Live GPS</span>
              </>
            )}
          </button>
        </div>

        {/* Live Satellite Refinement Feedback */}
        {isLocating && gpsProgress && (
          <div className="mt-3 p-2.5 rounded-2xl bg-blue-50 border border-blue-200 text-xs text-blue-900 flex items-center justify-between gap-2">
            <span className="font-semibold">{gpsProgress.statusText}</span>
            <span className="font-mono text-[11px] font-bold text-blue-700 shrink-0">
              {gpsProgress.accuracyMeters !== null ? `±${gpsProgress.accuracyMeters}m` : 'Searching...'}
            </span>
          </div>
        )}

        {/* Error State Banner with Clear Guidance */}
        {errorDetails && (
          <div className="mt-3.5 p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-xs text-amber-950 space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
              <span>{errorDetails.message}</span>
            </div>
            <p className="text-[11px] text-amber-900/90 leading-relaxed">
              {errorDetails.details}
            </p>
            {errorDetails.canOpenSettings && (
              <button
                onClick={() => LocationService.openNativeLocationSettings()}
                className="mt-1 px-3 py-1.5 bg-amber-700 hover:bg-amber-800 text-white rounded-xl text-[11px] font-bold"
              >
                Open Phone Location Settings
              </button>
            )}
            {errorDetails.suggestManual && (
              <span className="text-[10px] font-bold text-blue-800 block pt-0.5">
                Recommendation: Select your district manually below if indoors without GPS signal.
              </span>
            )}
          </div>
        )}
      </div>

      {/* Mode 2: Manual District Fallback Picker */}
      <div className="bg-white rounded-3xl border border-sky-200/90 p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
            <Sliders className="w-4 h-4 text-blue-600" />
            <span>2. Manual District Fallback Selection</span>
          </div>
          <span className="text-[11px] text-slate-400">Indian Vulnerability Presets</span>
        </div>

        {/* Filter Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            placeholder="Search district, hazard, or state..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* District Presets List */}
        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
          {filteredDistricts.map((preset) => {
            const isSelected =
              location.mode === 'manual' &&
              location.district.toLowerCase() === preset.name.toLowerCase();

            return (
              <div
                key={preset.id}
                onClick={() => handleSelectDistrict(preset)}
                className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                  isSelected
                    ? 'bg-blue-50 border-blue-400 text-blue-950 font-bold shadow-2xs'
                    : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-800'
                }`}
              >
                <div className="min-w-0 pr-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs sm:text-sm text-slate-900">
                      {preset.name}
                    </span>
                    <span className="text-[11px] text-slate-500">· {preset.state}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 truncate font-normal">
                    <strong className="text-slate-700">Primary Risk:</strong> {preset.primaryRisk}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                      preset.vulnerabilityRating === 'High'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {preset.vulnerabilityRating}
                  </span>
                  {isSelected && <CheckCircle2 className="w-4 h-4 text-blue-700 shrink-0" />}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Technical Info: Mobile Browser & Native Android Hardware GPS */}
      <div className="p-4 rounded-3xl bg-slate-900 text-white text-xs space-y-2">
        <div className="flex items-center gap-2 font-bold text-blue-300">
          <Smartphone className="w-4 h-4" />
          <span>Phone & Web Precision Positioning Engine</span>
        </div>
        <p className="text-slate-300 text-[11px] leading-relaxed">
          <strong>On Android Phone APK:</strong> Uses Google Play Services <code>FusedLocationProviderClient</code> (<code>PRIORITY_HIGH_ACCURACY</code>) + Android GNSS <code>LocationManager</code> via the native <code>AlerterNative</code> bridge, refining satellite fixes down to ≤15m and matching Open-Meteo <code>best_match</code> high-resolution weather models to exact 5-decimal coordinates.
        </p>
        <p className="text-slate-300 text-[11px] leading-relaxed">
          <strong>On Mobile & Desktop Browsers:</strong> Uses multi-sample <code>watchPosition</code> refinement over HTTPS so phones lock onto GNSS satellites instead of returning a coarse cell-tower position.
        </p>
      </div>

      {/* Bottom Back Button */}
      <div className="flex justify-end pt-1">
        <button
          onClick={onBack}
          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-2xl transition-colors shadow-sm min-h-[44px]"
        >
          Confirm & Return to Dashboard
        </button>
      </div>
    </div>
  );
};
