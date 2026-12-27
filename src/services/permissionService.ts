/**
 * Unified runtime permission service for THE ALERTER.
 *
 * - On native Android APK: reads and requests real Android runtime permissions
 *   via the hardened `window.AlerterNative` bridge (`AlerterPermissionManager.kt`).
 * - On web browser preview: reports honest browser API states (Geolocation /
 *   Notifications) and clearly indicates that real BLE Nearby Devices requires
 *   the installed Android application.
 */

export type LocationPermissionMode = 'precise' | 'approximate' | 'denied';

export interface AppPermissionSnapshot {
  platform: 'android' | 'web';
  sdkInt?: number;
  firstLaunchPending: boolean;
  location: {
    granted: boolean;
    precise: boolean;
    approximate: boolean;
    mode: LocationPermissionMode;
    permanentlyDenied: boolean;
    backgroundRequested: boolean;
  };
  bluetooth: {
    supported: boolean;
    enabled: boolean;
    nearbyGranted: boolean;
    missingPermissions: string[];
    permanentlyDenied: boolean;
  };
  notifications: {
    runtimePermissionGranted: boolean;
    enabled: boolean;
    permanentlyDenied: boolean;
    requiresRuntimePermission: boolean;
  };
}

interface NativePermissionBridge {
  getPermissionStatus?: () => string;
  requestLocationPermission?: (precise: boolean) => boolean;
  requestBluetoothPermissions?: () => boolean;
  requestEnableBluetooth?: () => boolean;
  requestNotificationPermission?: () => boolean;
  completeFirstLaunchOnboarding?: () => boolean;
  openAppSettings?: () => boolean;
  openNotificationSettings?: () => boolean;
  showEmergencyAlertNotification?: (
    alertId: string,
    title: string,
    body: string,
    severity: string
  ) => boolean;
}

declare global {
  interface Window {
    AlerterNative?: NativePermissionBridge;
    onNativePermissionStatusChanged?: (snapshot: unknown) => void;
    onNativeNotificationOpenAlert?: (alertId: string) => void;
  }
}

const WEB_ONBOARDING_STORAGE_KEY = 'the_alerter_first_launch_permissions_done';

function isValidMode(value: unknown): value is LocationPermissionMode {
  return value === 'precise' || value === 'approximate' || value === 'denied';
}

export function validatePermissionSnapshot(raw: unknown): AppPermissionSnapshot | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (obj.error) return null;

  const loc = obj.location as Record<string, unknown> | undefined;
  const bt = obj.bluetooth as Record<string, unknown> | undefined;
  const notif = obj.notifications as Record<string, unknown> | undefined;

  if (!loc || !bt || !notif) return null;

  const mode = isValidMode(loc.mode)
    ? loc.mode
    : loc.precise === true
    ? 'precise'
    : loc.approximate === true
    ? 'approximate'
    : 'denied';

  const missingPermissions = Array.isArray(bt.missingPermissions)
    ? bt.missingPermissions.filter((item): item is string => typeof item === 'string')
    : [];

  return {
    platform: obj.platform === 'android' ? 'android' : 'web',
    sdkInt: typeof obj.sdkInt === 'number' ? obj.sdkInt : undefined,
    firstLaunchPending: Boolean(obj.firstLaunchPending),
    location: {
      granted: Boolean(loc.granted),
      precise: Boolean(loc.precise),
      approximate: Boolean(loc.approximate),
      mode,
      permanentlyDenied: Boolean(loc.permanentlyDenied),
      backgroundRequested: Boolean(loc.backgroundRequested),
    },
    bluetooth: {
      supported: Boolean(bt.supported),
      enabled: Boolean(bt.enabled),
      nearbyGranted: Boolean(bt.nearbyGranted),
      missingPermissions,
      permanentlyDenied: Boolean(bt.permanentlyDenied),
    },
    notifications: {
      runtimePermissionGranted: Boolean(notif.runtimePermissionGranted),
      enabled: Boolean(notif.enabled),
      permanentlyDenied: Boolean(notif.permanentlyDenied),
      requiresRuntimePermission: Boolean(notif.requiresRuntimePermission),
    },
  };
}

class PermissionServiceImpl {
  private listeners = new Set<(snapshot: AppPermissionSnapshot) => void>();
  private webLocationMode: LocationPermissionMode = 'denied';
  private webLocationDenied = false;
  private webForceOnboardingOpen = false;
  private initialized = false;
  private cachedSnapshot: AppPermissionSnapshot | null = null;
  private notificationTapHandler: ((alertId: string) => void) | null = null;

  isNativeAndroid(): boolean {
    return (
      typeof window !== 'undefined' &&
      typeof window.AlerterNative?.getPermissionStatus === 'function'
    );
  }

  private getWebOnboardingDone(): boolean {
    if (typeof window === 'undefined') return true;
    try {
      return window.localStorage.getItem(WEB_ONBOARDING_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  }

  private setWebOnboardingDone(done: boolean): void {
    if (typeof window === 'undefined') return;
    try {
      if (done) {
        window.localStorage.setItem(WEB_ONBOARDING_STORAGE_KEY, 'true');
      } else {
        window.localStorage.removeItem(WEB_ONBOARDING_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }

  private buildWebSnapshot(): AppPermissionSnapshot {
    const notifSupported =
      typeof window !== 'undefined' && typeof window.Notification !== 'undefined';
    const notifPerm = notifSupported ? window.Notification.permission : 'default';
    const notifGranted = notifPerm === 'granted';

    return {
      platform: 'web',
      firstLaunchPending: this.webForceOnboardingOpen || !this.getWebOnboardingDone(),
      location: {
        granted: this.webLocationMode !== 'denied',
        precise: this.webLocationMode === 'precise',
        approximate: this.webLocationMode === 'approximate',
        mode: this.webLocationMode,
        permanentlyDenied: this.webLocationDenied,
        backgroundRequested: false,
      },
      bluetooth: {
        supported: false,
        enabled: false,
        nearbyGranted: false,
        missingPermissions: [],
        permanentlyDenied: false,
      },
      notifications: {
        runtimePermissionGranted: notifGranted,
        enabled: notifGranted,
        permanentlyDenied: notifPerm === 'denied',
        requiresRuntimePermission: true,
      },
    };
  }

  private readNativeSnapshot(): AppPermissionSnapshot | null {
    if (!this.isNativeAndroid()) return null;
    try {
      const raw = window.AlerterNative!.getPermissionStatus!();
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      const validated = validatePermissionSnapshot(parsed);
      if (!validated) return null;
      if (this.webForceOnboardingOpen) {
        return { ...validated, firstLaunchPending: true };
      }
      return validated;
    } catch {
      return null;
    }
  }

  private attachGlobalHandlers(): void {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;

    window.onNativePermissionStatusChanged = (raw: unknown) => {
      const validated = validatePermissionSnapshot(raw);
      if (validated) {
        const next = this.webForceOnboardingOpen
          ? { ...validated, firstLaunchPending: true }
          : validated;
        this.cachedSnapshot = next;
        this.emit(next);
      } else {
        this.refresh();
      }
    };

    window.onNativeNotificationOpenAlert = (alertId: string) => {
      if (typeof alertId === 'string' && alertId.trim().length > 0 && this.notificationTapHandler) {
        this.notificationTapHandler(alertId.trim());
      }
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          this.refresh();
        }
      });
    }
  }

  private emit(snapshot: AppPermissionSnapshot): void {
    this.listeners.forEach((cb) => {
      try {
        cb(snapshot);
      } catch {
        // Prevent subscriber error from breaking other listeners
      }
    });
  }

  getSnapshot(): AppPermissionSnapshot {
    this.attachGlobalHandlers();
    if (this.isNativeAndroid()) {
      const nativeSnap = this.readNativeSnapshot();
      if (nativeSnap) {
        this.cachedSnapshot = nativeSnap;
        return nativeSnap;
      }
    }
    const webSnap = this.buildWebSnapshot();
    this.cachedSnapshot = webSnap;
    return webSnap;
  }

  async refresh(): Promise<AppPermissionSnapshot> {
    this.attachGlobalHandlers();
    if (this.isNativeAndroid()) {
      const snap = this.getSnapshot();
      this.emit(snap);
      return snap;
    }

    if (
      typeof navigator !== 'undefined' &&
      'permissions' in navigator &&
      typeof navigator.permissions.query === 'function'
    ) {
      try {
        const status = await navigator.permissions.query({
          name: 'geolocation' as PermissionName,
        });
        if (status.state === 'granted') {
          this.webLocationMode = 'precise';
          this.webLocationDenied = false;
        } else if (status.state === 'denied') {
          this.webLocationMode = 'denied';
          this.webLocationDenied = true;
        } else {
          this.webLocationMode = 'denied';
          this.webLocationDenied = false;
        }
      } catch {
        // Permissions API may be restricted in some browsers
      }
    }

    const webSnap = this.buildWebSnapshot();
    this.cachedSnapshot = webSnap;
    this.emit(webSnap);
    return webSnap;
  }

  subscribe(callback: (snapshot: AppPermissionSnapshot) => void): () => void {
    this.attachGlobalHandlers();
    this.listeners.add(callback);
    // Sync web geolocation permission state on first subscribe
    if (!this.isNativeAndroid()) {
      void this.refresh();
    }
    return () => {
      this.listeners.delete(callback);
    };
  }

  async requestLocation(precise: boolean = true): Promise<boolean> {
    if (this.isNativeAndroid() && window.AlerterNative?.requestLocationPermission) {
      return window.AlerterNative.requestLocationPermission(precise);
    }

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      return false;
    }

    return new Promise<boolean>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        () => {
          this.webLocationMode = precise ? 'precise' : 'approximate';
          this.webLocationDenied = false;
          const snap = this.buildWebSnapshot();
          this.cachedSnapshot = snap;
          this.emit(snap);
          resolve(true);
        },
        (err) => {
          if (err.code === err.PERMISSION_DENIED) {
            this.webLocationMode = 'denied';
            this.webLocationDenied = true;
          }
          const snap = this.buildWebSnapshot();
          this.cachedSnapshot = snap;
          this.emit(snap);
          resolve(false);
        },
        { enableHighAccuracy: precise, timeout: 10000, maximumAge: 60000 }
      );
    });
  }

  requestNearbyBluetooth(): boolean {
    if (this.isNativeAndroid() && window.AlerterNative?.requestBluetoothPermissions) {
      const ok = window.AlerterNative.requestBluetoothPermissions();
      setTimeout(() => void this.refresh(), 600);
      return ok;
    }
    return false;
  }

  requestEnableBluetooth(): boolean {
    if (this.isNativeAndroid() && window.AlerterNative?.requestEnableBluetooth) {
      const ok = window.AlerterNative.requestEnableBluetooth();
      setTimeout(() => void this.refresh(), 800);
      return ok;
    }
    return false;
  }

  async requestNotifications(): Promise<boolean> {
    if (this.isNativeAndroid() && window.AlerterNative?.requestNotificationPermission) {
      return window.AlerterNative.requestNotificationPermission();
    }

    if (typeof window === 'undefined' || typeof window.Notification === 'undefined') {
      return false;
    }

    try {
      const result = await window.Notification.requestPermission();
      const snap = this.buildWebSnapshot();
      this.cachedSnapshot = snap;
      this.emit(snap);
      return result === 'granted';
    } catch {
      return false;
    }
  }

  completeFirstLaunchOnboarding(): void {
    this.webForceOnboardingOpen = false;
    this.setWebOnboardingDone(true);
    if (this.isNativeAndroid() && window.AlerterNative?.completeFirstLaunchOnboarding) {
      window.AlerterNative.completeFirstLaunchOnboarding();
    }
    const next = this.getSnapshot();
    this.emit(next);
  }

  reopenOnboardingGuide(): void {
    this.webForceOnboardingOpen = true;
    const next = this.getSnapshot();
    this.emit(next);
  }

  openAppSettings(): boolean {
    if (this.isNativeAndroid() && window.AlerterNative?.openAppSettings) {
      return window.AlerterNative.openAppSettings();
    }
    return false;
  }

  openNotificationSettings(): boolean {
    if (this.isNativeAndroid() && window.AlerterNative?.openNotificationSettings) {
      return window.AlerterNative.openNotificationSettings();
    }
    return false;
  }

  sendEmergencyAlertNotification(
    alertId: string,
    title: string,
    body: string,
    severity: string
  ): boolean {
    if (this.isNativeAndroid() && window.AlerterNative?.showEmergencyAlertNotification) {
      return window.AlerterNative.showEmergencyAlertNotification(alertId, title, body, severity);
    }
    return false;
  }

  registerNotificationTapHandler(handler: ((alertId: string) => void) | null): void {
    this.attachGlobalHandlers();
    this.notificationTapHandler = handler;
  }
}

export const PermissionService = new PermissionServiceImpl();
