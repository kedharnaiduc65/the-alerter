import React, { useState } from 'react';
import {
  MapPin,
  Bluetooth,
  Bell,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Settings,
  ArrowRight,
  Lock,
} from 'lucide-react';
import { AppPermissionSnapshot, PermissionService } from '../services/permissionService';

interface FirstLaunchPermissionsModalProps {
  snapshot: AppPermissionSnapshot;
  onContinue: () => void;
}

export const FirstLaunchPermissionsModal: React.FC<FirstLaunchPermissionsModalProps> = ({
  snapshot,
  onContinue,
}) => {
  const [busyCard, setBusyCard] = useState<'location' | 'bluetooth' | 'notifications' | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const isAndroid = snapshot.platform === 'android';

  const handleLocationAction = async () => {
    setFeedback(null);
    if (snapshot.location.permanentlyDenied && isAndroid) {
      PermissionService.openAppSettings();
      return;
    }
    setBusyCard('location');
    const granted = await PermissionService.requestLocation(true);
    setBusyCard(null);
    if (!granted && !isAndroid) {
      setFeedback('Location permission was not granted in this browser. Offline guides and 112 calling remain available.');
    }
  };

  const handleBluetoothAction = () => {
    setFeedback(null);
    if (!isAndroid) {
      setFeedback('Real offline Bluetooth discovery requires the installed THE ALERTER Android application.');
      return;
    }
    if (snapshot.bluetooth.permanentlyDenied) {
      PermissionService.openAppSettings();
      return;
    }
    if (!snapshot.bluetooth.nearbyGranted) {
      PermissionService.requestNearbyBluetooth();
      return;
    }
    if (!snapshot.bluetooth.enabled) {
      PermissionService.requestEnableBluetooth();
    }
  };

  const handleNotificationsAction = async () => {
    setFeedback(null);
    if (snapshot.notifications.permanentlyDenied && isAndroid) {
      PermissionService.openNotificationSettings();
      return;
    }
    setBusyCard('notifications');
    const granted = await PermissionService.requestNotifications();
    setBusyCard(null);
    if (!granted && !isAndroid) {
      setFeedback('Notification access was not granted in this browser. You can still view alerts inside the app.');
    }
  };

  const locationStatusLabel = snapshot.location.granted
    ? snapshot.location.precise
      ? 'Granted (Precise)'
      : 'Granted (Approximate)'
    : snapshot.location.permanentlyDenied
    ? 'Blocked in Settings'
    : 'Not granted';

  const bluetoothStatusLabel = !isAndroid
    ? 'Android App Only'
    : !snapshot.bluetooth.supported
    ? 'Not supported'
    : snapshot.bluetooth.nearbyGranted && snapshot.bluetooth.enabled
    ? 'Ready'
    : snapshot.bluetooth.nearbyGranted && !snapshot.bluetooth.enabled
    ? 'Bluetooth Off'
    : snapshot.bluetooth.permanentlyDenied
    ? 'Blocked in Settings'
    : 'Not granted';

  const notificationsStatusLabel = snapshot.notifications.enabled
    ? 'Enabled'
    : snapshot.notifications.permanentlyDenied
    ? 'Disabled in Settings'
    : 'Not granted';

  return (
    <div
      className="fixed inset-0 z-50 bg-[#eaf3f8] flex flex-col items-center justify-between overflow-y-auto px-4 py-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="first-launch-permissions-title"
    >
      <div className="w-full max-w-md flex flex-col gap-5 my-auto">
        {/* Header with official dark-teal icon */}
        <div className="flex flex-col items-center text-center gap-3 pt-2">
          <img
            src="/assets/icon-192.png?v=3"
            alt="THE ALERTER"
            className="w-16 h-16 rounded-2xl shadow-md border border-[#183D4F]/15"
          />
          <div>
            <h1
              id="first-launch-permissions-title"
              className="text-2xl font-extrabold tracking-tight text-[#183D4F]"
            >
              Welcome to THE ALERTER
            </h1>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed max-w-xs mx-auto">
              Enable essential permissions to receive emergency assistance and stay connected.
            </p>
          </div>
        </div>

        {/* Optional feedback banner */}
        {feedback && (
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p className="leading-relaxed">{feedback}</p>
          </div>
        )}

        {/* Three Permission Cards */}
        <div className="space-y-3">
          {/* Card 1: LOCATION ACCESS */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-[#183D4F]/10 text-[#183D4F] shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xs font-extrabold tracking-wider text-slate-900 uppercase">
                    Location Access
                  </h2>
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md ${
                      snapshot.location.granted
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : snapshot.location.permanentlyDenied
                        ? 'bg-red-50 text-red-700 border border-red-200'
                        : 'bg-slate-100 text-slate-600 border border-slate-200'
                    }`}
                  >
                    {snapshot.location.granted && <CheckCircle2 className="w-3 h-3" />}
                    {locationStatusLabel}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  Allow location access to provide location-based disaster alerts and nearby hazard information.
                </p>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500">
                    Foreground only · Approximate or Precise
                  </span>
                  {snapshot.location.granted ? (
                    <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Enabled
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleLocationAction}
                      disabled={busyCard === 'location'}
                      className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#183D4F] hover:bg-[#133140] text-white transition-colors disabled:opacity-60 inline-flex items-center gap-1.5 shrink-0"
                    >
                      {snapshot.location.permanentlyDenied && isAndroid ? (
                        <>
                          <Settings className="w-3.5 h-3.5" /> Open Settings
                        </>
                      ) : busyCard === 'location' ? (
                        'Requesting…'
                      ) : (
                        'Enable'
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: NEARBY DEVICES / BLUETOOTH */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-[#183D4F]/10 text-[#183D4F] shrink-0">
                <Bluetooth className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xs font-extrabold tracking-wider text-slate-900 uppercase">
                    Nearby Devices / Bluetooth
                  </h2>
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md ${
                      isAndroid && snapshot.bluetooth.nearbyGranted && snapshot.bluetooth.enabled
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : snapshot.bluetooth.permanentlyDenied
                        ? 'bg-red-50 text-red-700 border border-red-200'
                        : 'bg-slate-100 text-slate-600 border border-slate-200'
                    }`}
                  >
                    {isAndroid && snapshot.bluetooth.nearbyGranted && snapshot.bluetooth.enabled && (
                      <CheckCircle2 className="w-3 h-3" />
                    )}
                    {bluetoothStatusLabel}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  Allow Bluetooth access to discover nearby THE ALERTER devices and communicate offline.
                </p>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500">
                    {isAndroid ? 'BLE scan, connect & advertise' : 'Available on Android app'}
                  </span>
                  {isAndroid && snapshot.bluetooth.nearbyGranted && snapshot.bluetooth.enabled ? (
                    <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Enabled
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleBluetoothAction}
                      disabled={isAndroid && !snapshot.bluetooth.supported}
                      className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#183D4F] hover:bg-[#133140] text-white transition-colors disabled:opacity-50 inline-flex items-center gap-1.5 shrink-0"
                    >
                      {!isAndroid ? (
                        'Android Only'
                      ) : !snapshot.bluetooth.supported ? (
                        'Unavailable'
                      ) : snapshot.bluetooth.permanentlyDenied ? (
                        <>
                          <Settings className="w-3.5 h-3.5" /> Open Settings
                        </>
                      ) : snapshot.bluetooth.nearbyGranted && !snapshot.bluetooth.enabled ? (
                        'Turn On'
                      ) : (
                        'Enable'
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Card 3: NOTIFICATIONS */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-[#183D4F]/10 text-[#183D4F] shrink-0">
                <Bell className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xs font-extrabold tracking-wider text-slate-900 uppercase">
                    Notifications
                  </h2>
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md ${
                      snapshot.notifications.enabled
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : snapshot.notifications.permanentlyDenied
                        ? 'bg-red-50 text-red-700 border border-red-200'
                        : 'bg-slate-100 text-slate-600 border border-slate-200'
                    }`}
                  >
                    {snapshot.notifications.enabled && <CheckCircle2 className="w-3 h-3" />}
                    {notificationsStatusLabel}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  Allow notifications to receive important disaster warnings and emergency updates.
                </p>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500">
                    Respects Android & Do Not Disturb settings
                  </span>
                  {snapshot.notifications.enabled ? (
                    <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Enabled
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleNotificationsAction}
                      disabled={busyCard === 'notifications'}
                      className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#183D4F] hover:bg-[#133140] text-white transition-colors disabled:opacity-60 inline-flex items-center gap-1.5 shrink-0"
                    >
                      {snapshot.notifications.permanentlyDenied && isAndroid ? (
                        <>
                          <Settings className="w-3.5 h-3.5" /> Open Settings
                        </>
                      ) : busyCard === 'notifications' ? (
                        'Requesting…'
                      ) : (
                        'Enable'
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Privacy Explanation */}
        <div className="bg-[#F0F7FB] rounded-2xl border border-[#183D4F]/15 p-3.5 flex items-start gap-2.5">
          <Lock className="w-4 h-4 text-[#183D4F] shrink-0 mt-0.5" />
          <div className="text-[11px] text-slate-700 leading-relaxed space-y-1">
            <p className="font-bold text-[#183D4F] flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" /> Privacy & Offline Safety
            </p>
            <p>
              Permissions are requested only for core safety features. Background location is never requested automatically on first launch, and personal data stays encrypted on your device.
            </p>
            <p>
              Even if you skip these permissions, the offline disaster knowledge base, offline chatbot, cached safety guides, and 112 emergency calling always remain available.
            </p>
          </div>
        </div>

        {/* Continue Button */}
        <button
          type="button"
          onClick={onContinue}
          className="w-full py-3.5 rounded-2xl bg-[#183D4F] hover:bg-[#133140] text-white font-bold text-sm shadow-sm transition-colors flex items-center justify-center gap-2"
        >
          <span>Continue</span>
          <ArrowRight className="w-4 h-4" />
        </button>

        <p className="text-center text-[11px] text-slate-500 pb-2">
          You can change any permission later under Settings → Permission &amp; Privacy.
        </p>
      </div>
    </div>
  );
};
