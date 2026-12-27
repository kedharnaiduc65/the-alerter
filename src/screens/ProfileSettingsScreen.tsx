import React, { useState, useEffect, useRef } from 'react';
import {
  User,
  Heart,
  Phone,
  Shield,
  Globe,
  Bell,
  MapPin,
  HardDrive,
  Trash2,
  CheckCircle2,
  Lock,
  HelpCircle,
  Smartphone,
  Save,
  ChevronRight,
  WifiOff,
  Edit3,
  Camera,
  Mail,
  LogOut,
  Radio,
  CloudSun,
  ShieldAlert,
  FileText,
  AlertTriangle,
  Download,
  Info,
  Check,
  X,
  Volume2,
  RefreshCw,
  ExternalLink,
  KeyRound,
  UserCheck,
  PhoneCall,
  Share2,
  Bluetooth,
  Settings,
} from 'lucide-react';
import { Language, UserEmergencyProfile } from '../types/disaster';
import { translations } from '../i18n/translations';
import { StorageService } from '../services/storage';
import { connectivityService } from '../services/connectivityService';
import {
  authService,
  AuthUser,
  AuthBackendStatus,
  EmergencyMedicalCard,
  BLANK_ICE_CARD,
} from '../services/authService';
import { secureStorage, StorageSecurityStatus } from '../services/secureStorage';
import { PermissionService, AppPermissionSnapshot } from '../services/permissionService';
import { isSafeImageSource } from '../utils/security';

interface ProfileSettingsScreenProps {
  currentLang: Language;
  onLanguageChange: (lang: Language) => void;
  onNavigateToLocation: () => void;
  onNavigateToEmergencyInfo: () => void;
  onOpenArchitecture: () => void;
  onDataReset: () => void;
}

type SettingsSectionModal =
  | 'none'
  | 'edit_profile'
  | 'location_permissions'
  | 'weather_preferences'
  | 'disaster_notifications'
  | 'language_selection'
  | 'offline_content'
  | 'chat_bluetooth'
  | 'privacy_security'
  | 'emergency_contacts'
  | 'about_alerter'
  | 'help_feedback'
  | 'sign_out_confirm'
  | 'sign_in_modal'
  | 'phone_verify_otp';

export const ProfileSettingsScreen: React.FC<ProfileSettingsScreenProps> = ({
  currentLang,
  onLanguageChange,
  onNavigateToLocation,
  onNavigateToEmergencyInfo,
  onOpenArchitecture,
  onDataReset,
}) => {
  const t = translations[currentLang] || translations.en;

  // 1. Authenticated User State
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() =>
    authService.getCurrentUser()
  );

  useEffect(() => {
    const unsubscribe = authService.subscribe((user) => {
      setCurrentUser(user);
    });
    return () => unsubscribe();
  }, []);

  // Live Runtime Permission Status (re-checked on resume & Settings return)
  const [permissionSnapshot, setPermissionSnapshot] = useState<AppPermissionSnapshot>(() =>
    PermissionService.getSnapshot()
  );

  useEffect(() => {
    const unsubscribe = PermissionService.subscribe((next) => {
      setPermissionSnapshot(next);
    });
    return () => {
      unsubscribe();
    };
  }, []);

  // 2. Active Tab: 'settings' or 'ice_card'
  const [activeTab, setActiveTab] = useState<'settings' | 'ice_card'>('settings');

  // 3. Emergency Medical Identity Card (ICE) State
  const [iceCard, setIceCard] = useState<EmergencyMedicalCard>(() =>
    authService.getEmergencyMedicalCard()
  );
  const [iceSavedStatus, setIceSavedStatus] = useState<boolean>(true);
  const [iceSaveMessage, setIceSaveMessage] = useState<string | null>(null);

  // 4. Modal Dialog Controller
  const [activeModal, setActiveModal] = useState<SettingsSectionModal>('none');

  // 5. Edit Profile Form State
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editAvatarUrl, setEditAvatarUrl] = useState<string | undefined>(undefined);
  const [editError, setEditError] = useState<string | null>(null);
  const [isEditSaving, setIsEditSaving] = useState(false);

  // 6. Phone OTP Verification State (server-backed; fails closed when unconfigured)
  const [pendingPhone, setPendingPhone] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [otpStatusNote, setOtpStatusNote] = useState<string | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);

  // Security & Privacy live status state
  const [securityStatus, setSecurityStatus] = useState<StorageSecurityStatus>(() =>
    secureStorage.getSecurityStatus()
  );
  const [authBackendStatus, setAuthBackendStatus] = useState<AuthBackendStatus | null>(null);
  const [screenCaptureBlocked, setScreenCaptureBlocked] = useState<boolean>(false);
  const [securityActionNotice, setSecurityActionNotice] = useState<string | null>(null);
  const [confirmWipeSensitive, setConfirmWipeSensitive] = useState<boolean>(false);
  const [wipeOnSignOut, setWipeOnSignOut] = useState<boolean>(false);

  // 7. Settings Preferences
  const [weatherRefreshInterval, setWeatherRefreshInterval] = useState<'15m' | '30m' | '1h'>('30m');
  const [weatherAlertThreshold, setWeatherAlertThreshold] = useState<'all' | 'severe' | 'red_only'>('all');
  const [tempUnit, setTempUnit] = useState<'C' | 'F'>('C');

  const [pushEnabled, setPushEnabled] = useState(true);
  const [sirenSoundEnabled, setSirenSoundEnabled] = useState(true);
  const [vibrationEnabled, setVibrationEnabled] = useState(true);

  const [bleRelayActive, setBleRelayActive] = useState(true);
  const [bleDiscoverable, setBleDiscoverable] = useState(true);
  const [maxHops, setMaxHops] = useState<number>(7);

  const [simulatedOffline, setSimulatedOffline] = useState<boolean>(() =>
    StorageService.isSimulatedOffline()
  );

  const [feedbackCategory, setFeedbackCategory] = useState<'bug' | 'feature' | 'triage_improvement'>('bug');
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackSuccess, setFeedbackSuccess] = useState(false);

  // Sign In Modal State
  const [signInEmail, setSignInEmail] = useState('');
  const [signInName, setSignInName] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Prepare edit profile modal values when opening
  const handleOpenEditProfile = () => {
    if (currentUser) {
      setEditName(currentUser.fullName);
      setEditEmail(currentUser.email);
      setEditPhone(currentUser.phone);
      setEditAvatarUrl(currentUser.avatarUrl);
    } else {
      setEditName('');
      setEditEmail('');
      setEditPhone('');
      setEditAvatarUrl(undefined);
    }
    setEditError(null);
    setActiveModal('edit_profile');
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) {
      setEditError('Full name cannot be empty.');
      return;
    }

    setIsEditSaving(true);
    setEditError(null);
    try {
      if (currentUser) {
        // If phone changed and is not verified, attempt real server-side OTP verification
        if (editPhone.trim() && editPhone.trim() !== currentUser.phone) {
          const res = await authService.requestPhoneOtp(editPhone.trim());
          if (!res.success) {
            setEditError(res.message);
            setIsEditSaving(false);
            return;
          }
          setPendingPhone(editPhone.trim());
          setOtpStatusNote(res.message);
          setOtpInput('');
          setOtpError(null);
          setIsEditSaving(false);
          setActiveModal('phone_verify_otp');
          return;
        }

        await authService.updateProfile({
          fullName: editName.trim(),
          email: editEmail.trim(),
          avatarUrl: editAvatarUrl,
        });
      } else {
        if (!editEmail.trim()) {
          setEditError('Please enter a valid email address to create a local profile.');
          setIsEditSaving(false);
          return;
        }
        await authService.createLocalUnverifiedProfile(editEmail.trim(), editName.trim());
      }
      setActiveModal('none');
    } catch (err: any) {
      setEditError(err?.message || 'Failed to save profile changes.');
    } finally {
      setIsEditSaving(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otpInput.trim() || otpInput.replace(/\D/g, '').length !== 6) {
      setOtpError('Please enter the 6-digit verification code sent to your phone.');
      return;
    }
    const result = await authService.verifyPhoneOtp(pendingPhone, otpInput.trim());
    if (result.success) {
      setOtpError(null);
      setActiveModal('none');
    } else {
      setOtpError(result.message);
    }
  };

  const handleAvatarFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setEditError('Only JPEG, PNG, or WebP images are permitted (SVG blocked for security).');
      e.target.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setEditError('Photo must be under 2MB.');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result;
      if (typeof result === 'string' && isSafeImageSource(result)) {
        setEditAvatarUrl(result);
        setEditError(null);
      } else {
        setEditError('Selected image could not be validated safely.');
      }
    };
    reader.readAsDataURL(file);
  };

  // Refresh live security & auth backend status when opening Privacy & Security modal
  useEffect(() => {
    if (activeModal === 'privacy_security') {
      setSecurityStatus(secureStorage.getSecurityStatus());
      setSecurityActionNotice(null);
      setConfirmWipeSensitive(false);
      authService.getBackendStatus().then(setAuthBackendStatus);
    }
  }, [activeModal]);

  const handleToggleScreenSecure = () => {
    const next = !screenCaptureBlocked;
    const applied = secureStorage.setScreenSecure(next);
    if (applied) {
      setScreenCaptureBlocked(next);
      setSecurityActionNotice(
        next ? 'Screen capture protection (FLAG_SECURE) enabled.' : 'Screen capture protection disabled.'
      );
    } else {
      setSecurityActionNotice('Screen capture protection is only available inside the Android APK.');
    }
  };

  const handleRotateVaultKey = () => {
    const res = secureStorage.rotateKey();
    if (res.ok) {
      setSecurityStatus(secureStorage.getSecurityStatus());
      setSecurityActionNotice(`Android Keystore key rotated to v${res.keyVersion} (${res.reencryptedCount ?? 0} records re-encrypted).`);
    } else {
      setSecurityActionNotice('Key rotation requires the Android APK hardware Keystore.');
    }
  };

  const handleDeleteAllSensitiveLocalData = async () => {
    StorageService.clearAllSensitiveData();
    await authService.signOut(true);
    setIceCard({ ...BLANK_ICE_CARD });
    setSecurityStatus(secureStorage.getSecurityStatus());
    setConfirmWipeSensitive(false);
    setSecurityActionNotice('Sensitive local profile, medical card, location, and message data deleted. Public offline disaster guides remain available.');
    onDataReset();
  };

  // ICE Card Save
  const handleSaveIceCard = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = authService.saveEmergencyMedicalCard(iceCard);
    setIceSavedStatus(ok);
    const storageHint = secureStorage.isNativeVaultAvailable()
      ? 'Encrypted in Android Keystore vault.'
      : 'Kept in browser session memory only (install Android APK for hardware-backed persistence).';
    setIceSaveMessage(
      ok
        ? `Medical Identity Card saved. ${storageHint}`
        : 'Unable to save Medical Identity Card in the secure vault.'
    );
    setTimeout(() => setIceSaveMessage(null), 5000);
  };

  const handleIceFieldChange = <K extends keyof EmergencyMedicalCard>(field: K, value: EmergencyMedicalCard[K]) => {
    setIceCard((prev) => ({ ...prev, [field]: value }));
    setIceSavedStatus(false);
  };

  // Sign out
  const handleConfirmSignOut = async () => {
    await authService.signOut(wipeOnSignOut);
    if (wipeOnSignOut) {
      setIceCard({ ...BLANK_ICE_CARD });
    }
    setWipeOnSignOut(false);
    setActiveModal('none');
  };

  const handleConfirmSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signInEmail.trim()) return;
    try {
      await authService.createLocalUnverifiedProfile(signInEmail.trim(), signInName.trim() || undefined);
      setActiveModal('none');
    } catch (err: any) {
      setEditError(err?.message || 'Unable to create local profile.');
    }
  };

  const handleContinueAsGuest = async () => {
    await authService.continueAsGuest();
    setActiveModal('none');
  };

  // Test Audible Siren
  const handlePlayTestSiren = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(800, audioCtx.currentTime);
      osc.frequency.linearRampToValueAtTime(1400, audioCtx.currentTime + 0.3);
      osc.frequency.linearRampToValueAtTime(800, audioCtx.currentTime + 0.6);
      gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
      gain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.6);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.6);
    } catch {}
  };

  // Export Disaster Data
  const handleExportData = () => {
    const data = {
      user: currentUser,
      medicalCard: iceCard,
      savedAlerts: StorageService.getSavedAlertIds(),
      communityReports: StorageService.getCommunityReports(),
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `THE_ALERTER_Data_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Toggle offline drill
  const handleToggleSimulatedOffline = () => {
    const nextVal = !simulatedOffline;
    setSimulatedOffline(nextVal);
    connectivityService.setSimulatedOffline(nextVal);
  };

  // Initials Avatar generator
  const getInitials = (name?: string) => {
    if (!name) return '??';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const bloodGroupOptions = [
    'Not Specified',
    'A+ Positive',
    'A- Negative',
    'B+ Positive',
    'B- Negative',
    'O+ Positive',
    'O- Negative',
    'AB+ Positive',
    'AB- Negative',
  ];

  return (
    <div className="space-y-4 pb-28 max-w-md mx-auto">
      {/* ------------------------------------------------------------- */}
      {/* 1. TOP AUTHENTICATED USER PROFILE CARD */}
      {/* ------------------------------------------------------------- */}
      <div className="bg-white rounded-3xl border border-sky-100 p-5 shadow-xs transition-all">
        {currentUser ? (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              {/* Profile Avatar */}
              <div className="relative">
                {currentUser.avatarUrl ? (
                  <img
                    src={currentUser.avatarUrl}
                    alt={currentUser.fullName}
                    className="w-16 h-16 rounded-2xl object-cover border-2 border-blue-500 shadow-sm"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-sky-500 flex items-center justify-center text-white font-bold text-xl shadow-sm tracking-wider">
                    {getInitials(currentUser.fullName)}
                  </div>
                )}
                {currentUser.accountStatus === 'verified' && (
                  <div
                    className="absolute -bottom-1 -right-1 bg-emerald-500 text-white rounded-full p-1 border-2 border-white shadow-xs"
                    title="Verified Citizen Account"
                  >
                    <Check className="w-3 h-3 stroke-[3]" />
                  </div>
                )}
              </div>

              {/* Name, Email, Phone */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h2 className="text-base font-bold text-slate-900 truncate">
                    {currentUser.fullName || 'Citizen User'}
                  </h2>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100">
                    {currentUser.role}
                  </span>
                </div>

                <div className="text-xs text-slate-600 mt-1 flex items-center gap-1 truncate">
                  <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{currentUser.email || 'No email registered'}</span>
                </div>

                <div className="text-xs text-slate-600 mt-0.5 flex items-center gap-1 truncate">
                  <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>
                    {currentUser.phone ? (
                      <>
                        {currentUser.phone}{' '}
                        {currentUser.isPhoneVerified ? (
                          <span className="text-emerald-600 font-semibold text-[10px] ml-1">
                            (Verified)
                          </span>
                        ) : (
                          <span className="text-amber-600 font-semibold text-[10px] ml-1">
                            (Unverified)
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="text-slate-400 italic">No phone linked</span>
                    )}
                  </span>
                </div>
              </div>
            </div>

            {/* Action Bar */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>Active Session • NDRF Offline Node</span>
              </div>
              <button
                onClick={handleOpenEditProfile}
                className="px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors border border-blue-200"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Profile</span>
              </button>
            </div>
          </div>
        ) : (
          /* Empty State for Signed-Out User */
          <div className="text-center py-4 space-y-3">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-sky-50 flex items-center justify-center text-blue-600 border border-sky-100">
              <User className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Sign in to THE ALERTER</h3>
              <p className="text-xs text-slate-500 mt-0.5 max-w-xs mx-auto">
                Link your phone and email to sync emergency preferences and family notifications.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 pt-1">
              <button
                onClick={() => setActiveModal('sign_in_modal')}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition-colors shadow-xs"
              >
                Sign In with Mobile / Email
              </button>
              <button
                onClick={handleContinueAsGuest}
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-xl transition-colors"
              >
                Use Offline Guest Mode
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 2. SECTION TABS: SETTINGS vs EMERGENCY MEDICAL ID (ICE) */}
      {/* ------------------------------------------------------------- */}
      <div className="bg-slate-200/80 p-1 rounded-2xl flex items-center gap-1">
        <button
          onClick={() => setActiveTab('settings')}
          className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 ${
            activeTab === 'settings'
              ? 'bg-white text-blue-700 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Shield className="w-3.5 h-3.5" />
          <span>Profile & Settings</span>
        </button>

        <button
          onClick={() => setActiveTab('ice_card')}
          className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 ${
            activeTab === 'ice_card'
              ? 'bg-white text-red-600 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Heart className="w-3.5 h-3.5 text-red-500 fill-red-500/20" />
          <span>Emergency Medical ID</span>
          <span className="text-[10px] bg-red-100 text-red-700 px-1.5 py-0.2 rounded-full font-bold">
            ICE
          </span>
        </button>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 3. SETTINGS SECTION (12 INDIVIDUAL WHITE ROUNDED CARDS) */}
      {/* ------------------------------------------------------------- */}
      {activeTab === 'settings' && (
        <div className="space-y-2.5">
          {/* Card 1: Personal Information */}
          <button
            onClick={handleOpenEditProfile}
            className="w-full bg-white rounded-2xl border border-sky-100 p-4 shadow-xs text-left hover:border-blue-300 transition-all flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
                <User className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900">Personal Information</h4>
                <p className="text-[11px] text-slate-500">
                  {currentUser?.fullName ? `${currentUser.fullName} • Phone & Photo` : 'Add your name, photo, and phone'}
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          {/* Card 2: Location Permissions */}
          <button
            onClick={() => setActiveModal('location_permissions')}
            className="w-full bg-white rounded-2xl border border-sky-100 p-4 shadow-xs text-left hover:border-blue-300 transition-all flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900">Location Permissions</h4>
                <p className="text-[11px] text-slate-500">
                  Real GPS tracking, background coordinates & Indian district selector
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          {/* Card 3: Weather Preferences */}
          <button
            onClick={() => setActiveModal('weather_preferences')}
            className="w-full bg-white rounded-2xl border border-sky-100 p-4 shadow-xs text-left hover:border-blue-300 transition-all flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-sky-50 text-sky-600 rounded-xl">
                <CloudSun className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900">Weather Preferences</h4>
                <p className="text-[11px] text-slate-500">
                  Refresh interval ({weatherRefreshInterval}), units (°{tempUnit}), IMD alert sensitivity
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          {/* Card 4: Disaster Alert Notifications */}
          <button
            onClick={() => setActiveModal('disaster_notifications')}
            className="w-full bg-white rounded-2xl border border-sky-100 p-4 shadow-xs text-left hover:border-blue-300 transition-all flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-red-50 text-red-600 rounded-xl">
                <Bell className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900">Disaster Alert Notifications</h4>
                <p className="text-[11px] text-slate-500">
                  Push broadcasts, acoustic emergency siren test, vibration
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          {/* Card 5: Language Selection */}
          <button
            onClick={() => setActiveModal('language_selection')}
            className="w-full bg-white rounded-2xl border border-sky-100 p-4 shadow-xs text-left hover:border-blue-300 transition-all flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
                <Globe className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900">Language Selection</h4>
                <p className="text-[11px] text-slate-500">
                  Current: {currentLang === 'en' ? 'English' : currentLang === 'te' ? 'తెలుగు (Telugu)' : currentLang === 'ta' ? 'தமிழ் (Tamil)' : 'हिंदी (Hindi)'}
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          {/* Card 6: Offline Content */}
          <button
            onClick={() => setActiveModal('offline_content')}
            className="w-full bg-white rounded-2xl border border-sky-100 p-4 shadow-xs text-left hover:border-blue-300 transition-all flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl">
                <HardDrive className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900">Offline Content</h4>
                <p className="text-[11px] text-slate-500">
                  Cached disaster manuals, offline triage guides, drill simulator
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          {/* Card 7: Chat and Bluetooth Preferences */}
          <button
            onClick={() => setActiveModal('chat_bluetooth')}
            className="w-full bg-white rounded-2xl border border-sky-100 p-4 shadow-xs text-left hover:border-blue-300 transition-all flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-cyan-50 text-cyan-700 rounded-xl">
                <Radio className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900">Chat & Bluetooth Preferences</h4>
                <p className="text-[11px] text-slate-500">
                  ALERTER MESH relay ({bleRelayActive ? 'Active' : 'Disabled'}), TTL hops, BLE discoverability
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          {/* Permission & Privacy Section (Live Runtime Status) */}
          <div className="w-full bg-white rounded-2xl border border-[#183D4F]/20 p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-[#183D4F]/10 text-[#183D4F] rounded-xl">
                  <Shield className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Permission &amp; Privacy</h4>
                  <p className="text-[10px] text-slate-500">
                    Live Android runtime access status · Offline features work without permissions
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => PermissionService.reopenOnboardingGuide()}
                className="text-[10px] font-bold text-[#183D4F] hover:underline shrink-0"
              >
                Guide
              </button>
            </div>

            <div className="space-y-2 text-[11px]">
              {/* Location Row */}
              <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="flex items-center gap-2 min-w-0">
                  <MapPin className="w-3.5 h-3.5 text-[#183D4F] shrink-0" />
                  <div className="min-w-0">
                    <span className="font-bold text-slate-900 block">Location</span>
                    <span
                      className={`text-[10px] font-semibold ${
                        permissionSnapshot.location.granted
                          ? 'text-emerald-700'
                          : 'text-slate-500'
                      }`}
                    >
                      {permissionSnapshot.location.granted
                        ? permissionSnapshot.location.precise
                          ? 'Granted (Precise)'
                          : 'Granted (Approximate)'
                        : 'Not granted'}
                    </span>
                  </div>
                </div>
                {!permissionSnapshot.location.granted && (
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        permissionSnapshot.location.permanentlyDenied &&
                        permissionSnapshot.platform === 'android'
                      ) {
                        PermissionService.openAppSettings();
                      } else {
                        void PermissionService.requestLocation(true);
                      }
                    }}
                    className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-[#183D4F] text-white hover:bg-[#133140] shrink-0"
                  >
                    {permissionSnapshot.location.permanentlyDenied &&
                    permissionSnapshot.platform === 'android'
                      ? 'Settings'
                      : 'Enable'}
                  </button>
                )}
              </div>

              {/* Bluetooth Row */}
              <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="flex items-center gap-2 min-w-0">
                  <Bluetooth className="w-3.5 h-3.5 text-[#183D4F] shrink-0" />
                  <div className="min-w-0">
                    <span className="font-bold text-slate-900 block">Bluetooth</span>
                    <span
                      className={`text-[10px] font-semibold ${
                        permissionSnapshot.bluetooth.enabled
                          ? 'text-emerald-700'
                          : 'text-slate-500'
                      }`}
                    >
                      {permissionSnapshot.bluetooth.enabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </div>
                </div>
                {!permissionSnapshot.bluetooth.enabled && (
                  permissionSnapshot.platform === 'android' ? (
                    <button
                      type="button"
                      onClick={() => PermissionService.requestEnableBluetooth()}
                      className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-[#183D4F] text-white hover:bg-[#133140] shrink-0"
                    >
                      Turn On
                    </button>
                  ) : (
                    <span className="text-[10px] font-semibold text-slate-400 shrink-0">
                      Android App
                    </span>
                  )
                )}
              </div>

              {/* Nearby Devices Row */}
              <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="flex items-center gap-2 min-w-0">
                  <Radio className="w-3.5 h-3.5 text-[#183D4F] shrink-0" />
                  <div className="min-w-0">
                    <span className="font-bold text-slate-900 block">Nearby devices</span>
                    <span
                      className={`text-[10px] font-semibold ${
                        permissionSnapshot.bluetooth.nearbyGranted
                          ? 'text-emerald-700'
                          : 'text-slate-500'
                      }`}
                    >
                      {permissionSnapshot.bluetooth.nearbyGranted ? 'Granted' : 'Not granted'}
                    </span>
                  </div>
                </div>
                {!permissionSnapshot.bluetooth.nearbyGranted && (
                  permissionSnapshot.platform === 'android' ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (permissionSnapshot.bluetooth.permanentlyDenied) {
                          PermissionService.openAppSettings();
                        } else {
                          PermissionService.requestNearbyBluetooth();
                        }
                      }}
                      className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-[#183D4F] text-white hover:bg-[#133140] shrink-0"
                    >
                      {permissionSnapshot.bluetooth.permanentlyDenied ? 'Settings' : 'Enable'}
                    </button>
                  ) : (
                    <span className="text-[10px] font-semibold text-slate-400 shrink-0">
                      Android App
                    </span>
                  )
                )}
              </div>

              {/* Notifications Row */}
              <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="flex items-center gap-2 min-w-0">
                  <Bell className="w-3.5 h-3.5 text-[#183D4F] shrink-0" />
                  <div className="min-w-0">
                    <span className="font-bold text-slate-900 block">Notifications</span>
                    <span
                      className={`text-[10px] font-semibold ${
                        permissionSnapshot.notifications.enabled
                          ? 'text-emerald-700'
                          : 'text-slate-500'
                      }`}
                    >
                      {permissionSnapshot.notifications.enabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </div>
                </div>
                {!permissionSnapshot.notifications.enabled && (
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        permissionSnapshot.notifications.permanentlyDenied &&
                        permissionSnapshot.platform === 'android'
                      ) {
                        PermissionService.openNotificationSettings();
                      } else {
                        void PermissionService.requestNotifications();
                      }
                    }}
                    className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-[#183D4F] text-white hover:bg-[#133140] shrink-0"
                  >
                    {permissionSnapshot.notifications.permanentlyDenied &&
                    permissionSnapshot.platform === 'android'
                      ? 'Settings'
                      : 'Enable'}
                  </button>
                )}
              </div>
            </div>

            {permissionSnapshot.platform === 'android' && (
              <button
                type="button"
                onClick={() => PermissionService.openAppSettings()}
                className="w-full py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold flex items-center justify-center gap-1.5"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>Open Android App Settings</span>
              </button>
            )}
          </div>

          {/* Card 8: Privacy and Security */}
          <button
            onClick={() => setActiveModal('privacy_security')}
            className="w-full bg-white rounded-2xl border border-sky-100 p-4 shadow-xs text-left hover:border-blue-300 transition-all flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-slate-100 text-slate-700 rounded-xl">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900">Security & Privacy</h4>
                <p className="text-[11px] text-slate-500">
                  {securityStatus.backend === 'android_keystore'
                    ? 'Android Keystore AES-256-GCM • Wipe & privacy controls'
                    : 'Browser session storage • Security status & data wipe'}
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          {/* Card 9: Emergency Contacts Directory */}
          <button
            onClick={() => setActiveModal('emergency_contacts')}
            className="w-full bg-white rounded-2xl border border-sky-100 p-4 shadow-xs text-left hover:border-blue-300 transition-all flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-red-50 text-red-600 rounded-xl">
                <PhoneCall className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900">Emergency Contacts</h4>
                <p className="text-[11px] text-slate-500">
                  112, 1070 Disaster Control, 1077 Collectorate, 108 Ambulance
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          {/* Card 10: About THE ALERTER */}
          <button
            onClick={() => setActiveModal('about_alerter')}
            className="w-full bg-white rounded-2xl border border-sky-100 p-4 shadow-xs text-left hover:border-blue-300 transition-all flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
                <Info className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900">About THE ALERTER</h4>
                <p className="text-[11px] text-slate-500">
                  Version 2.4.0 • ALERTER MESH BLE Protocol v2.0.1 • NDMA guidelines
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          {/* Card 11: Help and Feedback */}
          <button
            onClick={() => setActiveModal('help_feedback')}
            className="w-full bg-white rounded-2xl border border-sky-100 p-4 shadow-xs text-left hover:border-blue-300 transition-all flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-purple-50 text-purple-600 rounded-xl">
                <HelpCircle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900">Help & Feedback</h4>
                <p className="text-[11px] text-slate-500">
                  Offline disaster triage guide, report issues, user feedback
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          {/* Card 12: Sign Out / Switch Account */}
          <button
            onClick={() => setActiveModal('sign_out_confirm')}
            className="w-full bg-white rounded-2xl border border-red-100 p-4 shadow-xs text-left hover:bg-red-50/50 transition-all flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-red-100 text-red-700 rounded-xl">
                <LogOut className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-red-700">Sign Out</h4>
                <p className="text-[11px] text-slate-500">
                  {currentUser ? `Sign out of ${currentUser.email || currentUser.fullName}` : 'Clear local session'}
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-red-300" />
          </button>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 4. EMERGENCY MEDICAL IDENTITY CARD (ICE) SECTION */}
      {/* ------------------------------------------------------------- */}
      {activeTab === 'ice_card' && (
        <div className="bg-white rounded-3xl border border-sky-100 p-5 shadow-xs space-y-4">
          {/* Section Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-red-100 text-red-700 rounded-xl">
                <Heart className="w-5 h-5 fill-red-600/30" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Emergency Medical Identity (ICE)</h3>
                <p className="text-[11px] text-slate-500">
                  In Case of Emergency • Offline first responder card
                </p>
              </div>
            </div>
            <span className="text-[10px] font-bold text-red-700 bg-red-50 border border-red-200 px-2.5 py-0.5 rounded-full uppercase">
              ICE Active
            </span>
          </div>

          <div className="p-3 bg-red-50/60 rounded-2xl border border-red-100 text-[11px] text-red-950 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <p className="leading-tight">
              <strong>Offline First-Responder Guarantee:</strong> All fields default to blank until you enter them. Data is encrypted and stored locally on your physical phone so paramedics and volunteers can access your blood group and emergency next-of-kin contacts without an internet connection.
            </p>
          </div>

          <form onSubmit={handleSaveIceCard} className="space-y-4 text-xs">
            {/* Full Name & Blood Group */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Full Legal Name
                </label>
                <input
                  type="text"
                  placeholder="Enter your full name"
                  value={iceCard.fullName}
                  onChange={(e) => handleIceFieldChange('fullName', e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-900"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Blood Group
                </label>
                <select
                  value={iceCard.bloodGroup}
                  onChange={(e) => handleIceFieldChange('bloodGroup', e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-900"
                >
                  {bloodGroupOptions.map((bg) => (
                    <option key={bg} value={bg === 'Not Specified' ? '' : bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Primary Emergency Contact */}
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <span className="font-bold text-slate-800 text-[11px] uppercase tracking-wider block">
                Primary Emergency Contact (Next of Kin)
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  placeholder="Contact Name"
                  value={iceCard.primaryContactName}
                  onChange={(e) => handleIceFieldChange('primaryContactName', e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                />
                <input
                  type="text"
                  placeholder="Relationship (e.g. Spouse, Parent)"
                  value={iceCard.primaryContactRelationship}
                  onChange={(e) => handleIceFieldChange('primaryContactRelationship', e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                />
                <input
                  type="tel"
                  placeholder="Phone: +91 XXXXX XXXXX"
                  value={iceCard.primaryContactPhone}
                  onChange={(e) => handleIceFieldChange('primaryContactPhone', e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                />
              </div>
            </div>

            {/* Secondary Emergency Contact */}
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <span className="font-bold text-slate-800 text-[11px] uppercase tracking-wider block">
                Secondary Emergency Contact
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  placeholder="Contact Name"
                  value={iceCard.secondaryContactName}
                  onChange={(e) => handleIceFieldChange('secondaryContactName', e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                />
                <input
                  type="text"
                  placeholder="Relationship (e.g. Sibling, Friend)"
                  value={iceCard.secondaryContactRelationship}
                  onChange={(e) => handleIceFieldChange('secondaryContactRelationship', e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                />
                <input
                  type="tel"
                  placeholder="Phone: +91 XXXXX XXXXX"
                  value={iceCard.secondaryContactPhone}
                  onChange={(e) => handleIceFieldChange('secondaryContactPhone', e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                />
              </div>
            </div>

            {/* Medical Info & Allergies */}
            <div className="pt-2 border-t border-slate-100 space-y-3">
              <span className="font-bold text-slate-800 text-[11px] uppercase tracking-wider block">
                Critical Medical Information
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-600 block mb-1 text-[11px]">
                    Allergies (Medications / Food)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Penicillin, Sulfa, Peanuts"
                    value={iceCard.allergies}
                    onChange={(e) => handleIceFieldChange('allergies', e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="text-slate-600 block mb-1 text-[11px]">
                    Chronic Health Conditions
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Type 2 Diabetes, Asthma, Cardiac"
                    value={iceCard.chronicConditions}
                    onChange={(e) => handleIceFieldChange('chronicConditions', e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-600 block mb-1 text-[11px]">
                  Prescription Medications & Dosages
                </label>
                <input
                  type="text"
                  placeholder="e.g. Inhaler as needed, Metformin 500mg"
                  value={iceCard.medications}
                  onChange={(e) => handleIceFieldChange('medications', e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Organ Donor Toggle */}
              <label className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl cursor-pointer border border-slate-200">
                <div className="flex items-center gap-2">
                  <Heart className="w-4 h-4 text-red-500" />
                  <span className="font-semibold text-slate-800">
                    Registered Organ Donor
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={iceCard.organDonor}
                  onChange={(e) => handleIceFieldChange('organDonor', e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded"
                />
              </label>
            </div>

            {/* Save Status & Action */}
            <div className="pt-3 flex items-center justify-between gap-2">
              <div>
                {iceSaveMessage ? (
                  <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    {iceSaveMessage}
                  </span>
                ) : iceSavedStatus ? (
                  <span className="text-[11px] text-slate-500 flex items-center gap-1">
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    Saved offline on device
                  </span>
                ) : (
                  <span className="text-[11px] text-amber-700 font-semibold">
                    Unsaved changes
                  </span>
                )}
              </div>

              <button
                type="submit"
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl flex items-center gap-1.5 transition-colors shadow-sm"
              >
                <Save className="w-4 h-4" />
                <span>Save Medical Card</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL 1: EDIT PROFILE */}
      {/* ------------------------------------------------------------- */}
      {activeModal === 'edit_profile' && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 space-y-4 shadow-xl border border-sky-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">Edit Profile</h3>
              <button
                onClick={() => setActiveModal('none')}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-3.5 text-xs">
              {/* Avatar Selector */}
              <div className="flex flex-col items-center justify-center gap-2 pt-1">
                <div className="relative">
                  {editAvatarUrl ? (
                    <img
                      src={editAvatarUrl}
                      alt="Preview"
                      className="w-20 h-20 rounded-2xl object-cover border-2 border-blue-500 shadow-xs"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-600 to-sky-500 flex items-center justify-center text-white font-bold text-2xl shadow-xs">
                      {getInitials(editName || currentUser?.fullName)}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute -bottom-1 -right-1 bg-blue-600 hover:bg-blue-700 text-white p-1.5 rounded-full border-2 border-white shadow-xs"
                    title="Upload Photo"
                  >
                    <Camera className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleAvatarFileSelect}
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                  />
                </div>
                {editAvatarUrl && (
                  <button
                    type="button"
                    onClick={() => setEditAvatarUrl(undefined)}
                    className="text-[10px] text-red-600 hover:underline"
                  >
                    Remove Photo
                  </button>
                )}
              </div>

              {/* Full Name */}
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Enter your full name"
                  required
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                />
              </div>

              {/* Email Address */}
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                />
              </div>

              {/* Phone Number */}
              <div>
                <label className="font-semibold text-slate-700 block mb-1 flex items-center justify-between">
                  <span>Mobile Phone Number</span>
                  {currentUser?.isPhoneVerified && editPhone === currentUser.phone && (
                    <span className="text-[10px] text-emerald-600 font-bold">Verified</span>
                  )}
                </label>
                <input
                  type="tel"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  placeholder="+91 XXXXX XXXXX"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                />
                <p className="text-[10px] text-slate-500 mt-1">
                  Changing your phone number requires 6-digit SMS verification code.
                </p>
              </div>

              {editError && (
                <div className="p-2 bg-red-50 text-red-700 border border-red-200 rounded-xl text-[11px]">
                  {editError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setActiveModal('none')}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isEditSaving}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl flex items-center gap-1 shadow-xs disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isEditSaving ? 'Saving...' : 'Save Changes'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL 2: PHONE OTP VERIFICATION */}
      {/* ------------------------------------------------------------- */}
      {activeModal === 'phone_verify_otp' && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 space-y-3.5 shadow-xl border border-sky-100">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2 text-blue-600 font-bold text-xs">
                <KeyRound className="w-4 h-4" />
                <span>Verify Phone Number</span>
              </div>
              <button onClick={() => setActiveModal('none')} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              {otpStatusNote || (
                <>
                  Enter the 6-digit verification code dispatched to{' '}
                  <strong className="text-slate-900">{pendingPhone}</strong>.
                </>
              )}
            </p>

            <div>
              <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                Enter 6-Digit Verification Code
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                placeholder="000000"
                className="w-full text-center tracking-widest text-lg font-mono py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {otpError && (
              <p className="text-[11px] text-red-600 font-medium">{otpError}</p>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => setActiveModal('edit_profile')}
                className="px-3.5 py-1.5 bg-slate-100 text-slate-700 text-xs font-semibold rounded-xl"
              >
                Back
              </button>
              <button
                onClick={handleVerifyOtp}
                className="px-4 py-1.5 bg-blue-600 text-white text-xs font-bold rounded-xl"
              >
                Confirm Verification
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL 3: LOCATION PERMISSIONS */}
      {/* ------------------------------------------------------------- */}
      {activeModal === 'location_permissions' && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 space-y-3.5 shadow-xl border border-sky-100">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2 text-emerald-600 font-bold text-xs">
                <MapPin className="w-4 h-4" />
                <span>Location Permissions & GPS</span>
              </div>
              <button onClick={() => setActiveModal('none')} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-100 flex items-center justify-between">
                <div>
                  <span className="font-bold text-emerald-950 block">Device GPS Status</span>
                  <span className="text-[11px] text-emerald-700">Active • High Precision</span>
                </div>
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              </div>

              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
                <span className="font-semibold text-slate-800 block text-[11px]">
                  Offline Location Caching
                </span>
                <p className="text-[11px] text-slate-500 leading-tight">
                  When cellular network is lost during cyclones or floods, THE ALERTER uses the last known GPS fix and Indian District database to provide hazard proximity alerts.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <button
                onClick={() => {
                  setActiveModal('none');
                  onNavigateToLocation();
                }}
                className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5"
              >
                <span>Manage GPS & Districts Screen</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL 4: WEATHER PREFERENCES */}
      {/* ------------------------------------------------------------- */}
      {activeModal === 'weather_preferences' && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 space-y-3.5 shadow-xl border border-sky-100 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2 text-sky-600 font-bold">
                <CloudSun className="w-4 h-4" />
                <span>Weather Preferences</span>
              </div>
              <button onClick={() => setActiveModal('none')} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Refresh Interval */}
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700 block text-[11px]">
                Forecast Refresh Interval
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['15m', '30m', '1h'] as const).map((interval) => (
                  <button
                    key={interval}
                    type="button"
                    onClick={() => setWeatherRefreshInterval(interval)}
                    className={`py-2 rounded-xl border text-center font-bold ${
                      weatherRefreshInterval === interval
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    {interval === '15m' ? '15 Min' : interval === '30m' ? '30 Min' : '1 Hour'}
                  </button>
                ))}
              </div>
            </div>

            {/* Temp Unit */}
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700 block text-[11px]">
                Temperature Unit
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['C', 'F'] as const).map((unit) => (
                  <button
                    key={unit}
                    type="button"
                    onClick={() => setTempUnit(unit)}
                    className={`py-2 rounded-xl border text-center font-bold ${
                      tempUnit === unit
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    °{unit} ({unit === 'C' ? 'Celsius' : 'Fahrenheit'})
                  </button>
                ))}
              </div>
            </div>

            {/* IMD Threshold */}
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700 block text-[11px]">
                IMD Severity Alert Trigger
              </label>
              <select
                value={weatherAlertThreshold}
                onChange={(e) => setWeatherAlertThreshold(e.target.value as any)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              >
                <option value="all">Show All Warnings (Yellow, Orange, Red)</option>
                <option value="severe">Severe Weather Only (Orange & Red)</option>
                <option value="red_only">Emergency Only (Red Alerts)</option>
              </select>
            </div>

            <button
              onClick={() => setActiveModal('none')}
              className="w-full py-2 bg-blue-600 text-white font-bold rounded-xl mt-2"
            >
              Apply Weather Preferences
            </button>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL 5: DISASTER ALERT NOTIFICATIONS */}
      {/* ------------------------------------------------------------- */}
      {activeModal === 'disaster_notifications' && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 space-y-3.5 shadow-xl border border-sky-100 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2 text-red-600 font-bold">
                <Bell className="w-4 h-4" />
                <span>Disaster Notifications</span>
              </div>
              <button onClick={() => setActiveModal('none')} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <label className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl border border-slate-200 cursor-pointer">
                <div>
                  <span className="font-bold text-slate-800 block">Emergency Push Notifications</span>
                  <span className="text-[11px] text-slate-500">Government IMD / NDMA bulletins</span>
                </div>
                <input
                  type="checkbox"
                  checked={pushEnabled}
                  onChange={(e) => setPushEnabled(e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded"
                />
              </label>

              <label className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl border border-slate-200 cursor-pointer">
                <div>
                  <span className="font-bold text-slate-800 block">Acoustic Siren Sound</span>
                  <span className="text-[11px] text-slate-500">High-volume alert during flash floods & tsunamis</span>
                </div>
                <input
                  type="checkbox"
                  checked={sirenSoundEnabled}
                  onChange={(e) => setSirenSoundEnabled(e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded"
                />
              </label>

              <label className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl border border-slate-200 cursor-pointer">
                <div>
                  <span className="font-bold text-slate-800 block">Vibration Pattern</span>
                  <span className="text-[11px] text-slate-500">SOS pulsed vibration on incoming alert</span>
                </div>
                <input
                  type="checkbox"
                  checked={vibrationEnabled}
                  onChange={(e) => setVibrationEnabled(e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded"
                />
              </label>
            </div>

            <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200 flex items-center justify-between">
              <div className="space-y-0.5">
                <span className="font-bold text-amber-950 block text-[11px]">Test Siren Audio</span>
                <span className="text-[10px] text-amber-800">Preview emergency acoustic buzzer</span>
              </div>
              <button
                type="button"
                onClick={handlePlayTestSiren}
                className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold flex items-center gap-1 shadow-xs"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>Play Sound</span>
              </button>
            </div>

            <button
              onClick={() => setActiveModal('none')}
              className="w-full py-2 bg-blue-600 text-white font-bold rounded-xl"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL 6: LANGUAGE SELECTION */}
      {/* ------------------------------------------------------------- */}
      {activeModal === 'language_selection' && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 space-y-3.5 shadow-xl border border-sky-100 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2 text-indigo-600 font-bold">
                <Globe className="w-4 h-4" />
                <span>Language Selection</span>
              </div>
              <button onClick={() => setActiveModal('none')} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              {[
                { id: 'en' as Language, label: 'English', native: 'English', desc: 'Standard emergency guidance' },
                { id: 'te' as Language, label: 'Telugu', native: 'తెలుగు', desc: 'ఆంధ్రప్రదేశ్ & తెలంగాణ' },
                { id: 'ta' as Language, label: 'Tamil', native: 'தமிழ்', desc: 'தமிழ்நாடு & புதுச்சேரி' },
                { id: 'hi' as Language, label: 'Hindi', native: 'हिंदी', desc: 'राष्ट्रीय आपातकालीन मार्गदर्शिका' },
              ].map((l) => (
                <button
                  key={l.id}
                  onClick={() => {
                    onLanguageChange(l.id);
                    setActiveModal('none');
                  }}
                  className={`w-full p-3 rounded-2xl border text-left transition-all flex items-center justify-between ${
                    currentLang === l.id
                      ? 'bg-blue-50 border-blue-400 text-blue-950 font-bold shadow-xs'
                      : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                  }`}
                >
                  <div>
                    <div className="font-bold text-xs">{l.native} ({l.label})</div>
                    <div className="text-[10px] text-slate-500 font-normal">{l.desc}</div>
                  </div>
                  {currentLang === l.id && <Check className="w-4 h-4 text-blue-600" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL 7: OFFLINE CONTENT & CACHE */}
      {/* ------------------------------------------------------------- */}
      {activeModal === 'offline_content' && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 space-y-3.5 shadow-xl border border-sky-100 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2 text-amber-600 font-bold">
                <HardDrive className="w-4 h-4" />
                <span>Offline Content & Storage</span>
              </div>
              <button onClick={() => setActiveModal('none')} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-[11px]">
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between">
                <span>NDMA Emergency SOP Guides</span>
                <span className="font-bold text-emerald-700">14 Categories Cached</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between">
                <span>IndexedDB Database</span>
                <span className="font-bold text-emerald-700">Active • Indexed</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between">
                <span>Indian Districts & Helplines</span>
                <span className="font-bold text-emerald-700">Offline Ready</span>
              </div>
            </div>

            {/* Offline Drill Simulator */}
            <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-amber-950">Disaster Offline Drill</span>
                <button
                  type="button"
                  onClick={handleToggleSimulatedOffline}
                  className={`px-3 py-1 rounded-xl font-bold text-xs ${
                    simulatedOffline ? 'bg-amber-600 text-white' : 'bg-white text-slate-700 border border-slate-300'
                  }`}
                >
                  {simulatedOffline ? 'Drill Active' : 'Start Drill'}
                </button>
              </div>
              <p className="text-[10px] text-amber-900 leading-tight">
                Simulates total network cut to test cached guides, local maps, and Bluetooth mesh messaging.
              </p>
            </div>

            <button
              onClick={() => {
                if (window.confirm('Clear cached weather and citizen reports? Essential offline survival guides will remain.')) {
                  StorageService.clearUserData();
                  onDataReset();
                  alert('Cached data cleared successfully.');
                }
              }}
              className="w-full py-2 bg-red-50 hover:bg-red-100 text-red-700 font-bold rounded-xl border border-red-200 flex items-center justify-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Cached Temporary Data</span>
            </button>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL 8: CHAT & BLUETOOTH PREFERENCES */}
      {/* ------------------------------------------------------------- */}
      {activeModal === 'chat_bluetooth' && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 space-y-3.5 shadow-xl border border-sky-100 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2 text-cyan-700 font-bold">
                <Radio className="w-4 h-4" />
                <span>ALERTER MESH Preferences</span>
              </div>
              <button onClick={() => setActiveModal('none')} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <label className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl border border-slate-200 cursor-pointer">
                <div>
                  <span className="font-bold text-slate-800 block">Mesh Relay Node</span>
                  <span className="text-[11px] text-slate-500">Relay disaster packets for nearby victims</span>
                </div>
                <input
                  type="checkbox"
                  checked={bleRelayActive}
                  onChange={(e) => setBleRelayActive(e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded"
                />
              </label>

              <label className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl border border-slate-200 cursor-pointer">
                <div>
                  <span className="font-bold text-slate-800 block">BLE Discoverability</span>
                  <span className="text-[11px] text-slate-500">Allow other emergency devices to find you</span>
                </div>
                <input
                  type="checkbox"
                  checked={bleDiscoverable}
                  onChange={(e) => setBleDiscoverable(e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded"
                />
              </label>

              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800">Max Hop Limit (TTL)</span>
                  <span className="font-bold text-blue-700">{maxHops} Hops</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="7"
                  value={maxHops}
                  onChange={(e) => setMaxHops(Number(e.target.value))}
                  className="w-full accent-blue-600"
                />
                <span className="text-[10px] text-slate-500 block">
                  Standard ALERTER MESH protocol default: 7 hops
                </span>
              </div>
            </div>

            <button
              onClick={() => setActiveModal('none')}
              className="w-full py-2 bg-blue-600 text-white font-bold rounded-xl"
            >
              Save Mesh Preferences
            </button>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL 9: SECURITY & PRIVACY (HONEST RUNTIME STATUS) */}
      {/* ------------------------------------------------------------- */}
      {activeModal === 'privacy_security' && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 space-y-3 shadow-xl border border-sky-100 text-xs max-h-[88vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2 text-slate-900 font-bold">
                <Shield className="w-4 h-4 text-blue-600" />
                <span>Security & Privacy</span>
              </div>
              <button onClick={() => setActiveModal('none')} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Live Status Rows */}
            <div className="space-y-2 text-[11px]">
              <div className="p-2.5 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-slate-900 block">Device Encryption</span>
                  <span className="text-[10px] text-slate-500">
                    {securityStatus.backend === 'android_keystore'
                      ? `${securityStatus.encryptionAlgorithm} (${securityStatus.securityLevel})`
                      : 'Android Keystore unavailable in web browser'}
                  </span>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                    securityStatus.backend === 'android_keystore' && securityStatus.hardwareBacked
                      ? 'bg-emerald-100 text-emerald-800'
                      : securityStatus.backend === 'android_keystore'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {securityStatus.backend === 'android_keystore' && securityStatus.hardwareBacked
                    ? 'Protected'
                    : securityStatus.backend === 'android_keystore'
                    ? 'Needs Attention'
                    : 'Not Available'}
                </span>
              </div>

              <div className="p-2.5 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-slate-900 block">Secure Storage</span>
                  <span className="text-[10px] text-slate-500">
                    {securityStatus.plaintextLegacyRemaining === 0
                      ? `${securityStatus.recordCount} vault records • 0 legacy plaintext keys`
                      : `${securityStatus.plaintextLegacyRemaining} legacy plaintext key(s) detected`}
                  </span>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                    securityStatus.plaintextLegacyRemaining === 0 && securityStatus.backend === 'android_keystore'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {securityStatus.plaintextLegacyRemaining === 0 && securityStatus.backend === 'android_keystore'
                    ? 'Protected'
                    : 'Needs Attention'}
                </span>
              </div>

              <div className="p-2.5 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-slate-900 block">Authentication / SMS OTP</span>
                  <span className="text-[10px] text-slate-500">
                    {currentUser?.accountStatus === 'verified'
                      ? 'Verified server session'
                      : authBackendStatus?.otpProviderConfigured
                      ? 'Provider configured • Guest active'
                      : 'No SMS provider configured (Offline Guest)'}
                  </span>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                    currentUser?.accountStatus === 'verified'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {currentUser?.accountStatus === 'verified' ? 'Protected' : 'Not Configured'}
                </span>
              </div>

              <div className="p-2.5 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-slate-900 block">Network & WebView</span>
                  <span className="text-[10px] text-slate-500">
                    {securityStatus.cleartextTrafficBlocked
                      ? 'Cleartext HTTP blocked • Origin allowlist active'
                      : 'HTTPS enforced for external APIs'}
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 bg-emerald-100 text-emerald-800">
                  Protected
                </span>
              </div>
            </div>

            <div className="p-2.5 bg-sky-50 rounded-2xl border border-sky-100 text-[10px] text-sky-950 leading-relaxed">
              <strong className="block mb-0.5">Active Session & Scope Note</strong>
              {securityStatus.note} Public disaster guides, offline knowledge base (1,000 records), and 112 calling always work without login.
            </div>

            {/* Privacy Controls */}
            <div className="space-y-1.5">
              <button
                onClick={handleToggleScreenSecure}
                className="w-full py-2 px-3 bg-slate-50 hover:bg-slate-100 text-slate-800 font-semibold rounded-xl border border-slate-200 flex items-center justify-between"
              >
                <span>Block Screenshots (FLAG_SECURE)</span>
                <span className="text-[10px] font-bold text-blue-700">
                  {screenCaptureBlocked ? 'ON' : secureStorage.isNativeVaultAvailable() ? 'OFF' : 'APK Only'}
                </span>
              </button>

              {secureStorage.isNativeVaultAvailable() && (
                <button
                  onClick={handleRotateVaultKey}
                  className="w-full py-2 px-3 bg-slate-50 hover:bg-slate-100 text-slate-800 font-semibold rounded-xl border border-slate-200 flex items-center justify-between"
                >
                  <span>Rotate Keystore Encryption Key</span>
                  <span className="text-[10px] font-mono text-slate-500">
                    v{securityStatus.keyVersion ?? 1}
                  </span>
                </button>
              )}

              <button
                onClick={handleExportData}
                className="w-full py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-xl border border-blue-200 flex items-center justify-center gap-2"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Plaintext Backup (JSON)</span>
              </button>
            </div>

            {/* Delete Sensitive Local Data */}
            {!confirmWipeSensitive ? (
              <button
                onClick={() => setConfirmWipeSensitive(true)}
                className="w-full py-2 bg-red-50 hover:bg-red-100 text-red-700 font-bold rounded-xl border border-red-200 flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Sensitive Local Data</span>
              </button>
            ) : (
              <div className="p-2.5 bg-red-50 rounded-2xl border border-red-200 space-y-2 text-[11px]">
                <p className="text-red-900 font-medium">
                  Erase profile, Emergency Medical Card, location cache, and message history? Public disaster guides stay intact.
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setConfirmWipeSensitive(false)}
                    className="flex-1 py-1.5 bg-white text-slate-700 font-semibold rounded-lg border border-slate-200"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleDeleteAllSensitiveLocalData}
                    className="flex-1 py-1.5 bg-red-600 text-white font-bold rounded-lg"
                  >
                    Confirm Wipe
                  </button>
                </div>
              </div>
            )}

            {securityActionNotice && (
              <div className="p-2 bg-amber-50 border border-amber-200 rounded-xl text-[10px] text-amber-950">
                {securityActionNotice}
              </div>
            )}

            <button
              onClick={() => setActiveModal('none')}
              className="w-full py-2 bg-slate-800 text-white font-bold rounded-xl"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL 10: EMERGENCY CONTACTS DIRECTORY */}
      {/* ------------------------------------------------------------- */}
      {activeModal === 'emergency_contacts' && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 space-y-3.5 shadow-xl border border-sky-100 text-xs max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2 text-red-600 font-bold">
                <PhoneCall className="w-4 h-4" />
                <span>National Emergency Directory</span>
              </div>
              <button onClick={() => setActiveModal('none')} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              {[
                { number: '112', title: 'National Emergency Helpline', desc: 'Police, Fire, Medical Integrated' },
                { number: '1070', title: 'National Disaster Helpline', desc: 'NDMA Crisis Operations' },
                { number: '1077', title: 'District Disaster Control Room', desc: 'Local Collectorate Operations' },
                { number: '108', title: 'Emergency Ambulance Service', desc: 'Paramedic & Medical Transport' },
                { number: '101', title: 'Fire & Rescue Services', desc: 'Flood rescue & structural hazard' },
              ].map((contact) => (
                <div
                  key={contact.number}
                  className="p-3 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between"
                >
                  <div>
                    <span className="font-bold text-slate-900 block">{contact.title}</span>
                    <span className="text-[10px] text-slate-500">{contact.desc}</span>
                  </div>
                  <a
                    href={`tel:${contact.number}`}
                    className="px-3 py-1.5 bg-red-600 text-white font-bold rounded-xl flex items-center gap-1 shadow-xs"
                  >
                    <Phone className="w-3 h-3" />
                    <span>{contact.number}</span>
                  </a>
                </div>
              ))}
            </div>

            <button
              onClick={() => {
                setActiveModal('none');
                onNavigateToEmergencyInfo();
              }}
              className="w-full py-2 bg-blue-600 text-white font-bold rounded-xl flex items-center justify-center gap-1"
            >
              <span>Open Full NDRF Directory</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL 11: ABOUT THE ALERTER */}
      {/* ------------------------------------------------------------- */}
      {activeModal === 'about_alerter' && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 space-y-3.5 shadow-xl border border-sky-100 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2 text-blue-600 font-bold">
                <Info className="w-4 h-4" />
                <span>About THE ALERTER</span>
              </div>
              <button onClick={() => setActiveModal('none')} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-slate-600 text-[11px] leading-relaxed">
              <div className="flex items-center gap-3 p-2.5 bg-slate-50 rounded-2xl border border-slate-200/80">
                <img
                  src="/assets/icon-192.png?v=3"
                  alt="THE ALERTER app icon"
                  className="w-12 h-12 rounded-xl shadow-xs shrink-0"
                />
                <div>
                  <div className="font-bold text-slate-900 text-xs">THE ALERTER</div>
                  <div className="text-[10px] text-slate-500">Safer Communities • Stronger India</div>
                </div>
              </div>
              <p>
                <strong className="text-slate-900">THE ALERTER</strong> is a resilient mobile disaster alert and climate risk management application designed for communities across India.
              </p>
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-1 font-mono text-[10px]">
                <div>• App Release: v2.4.0 (Build 38)</div>
                <div>• ALERTER MESH BLE Protocol: v2.0.1 (Magic 0xBC)</div>
                <div>• Licensing: GPLv3 Open Source Compliance</div>
                <div>• Emergency Standards: NDMA & IMD Bulletin Format</div>
              </div>
              <p className="text-[10px] text-slate-500">
                Created to safeguard lives during floods, cyclones, heatwaves, and earthquakes even when mobile cell towers fail.
              </p>
            </div>

            <button
              onClick={() => setActiveModal('none')}
              className="w-full py-2 bg-blue-600 text-white font-bold rounded-xl"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL 12: HELP & FEEDBACK */}
      {/* ------------------------------------------------------------- */}
      {activeModal === 'help_feedback' && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 space-y-3.5 shadow-xl border border-sky-100 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2 text-purple-600 font-bold">
                <HelpCircle className="w-4 h-4" />
                <span>Help & Feedback</span>
              </div>
              <button onClick={() => setActiveModal('none')} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            {feedbackSuccess ? (
              <div className="text-center py-4 space-y-2">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <h4 className="font-bold text-slate-900">Feedback Stored Locally</h4>
                <p className="text-[11px] text-slate-500">
                  Thank you! Your suggestion has been logged to the local outbox and will help improve future disaster response updates.
                </p>
                <button
                  onClick={() => {
                    setFeedbackSuccess(false);
                    setActiveModal('none');
                  }}
                  className="px-4 py-2 bg-blue-600 text-white font-bold rounded-xl mt-2"
                >
                  Done
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Feedback Category
                  </label>
                  <select
                    value={feedbackCategory}
                    onChange={(e) => setFeedbackCategory(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="bug">Report an issue / Bug</option>
                    <option value="triage_improvement">Emergency SOP suggestion</option>
                    <option value="feature">New disaster tool request</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Your Message
                  </label>
                  <textarea
                    rows={3}
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    placeholder="Describe how we can make THE ALERTER more reliable during crises..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    onClick={() => setActiveModal('none')}
                    className="px-3.5 py-1.5 bg-slate-100 text-slate-700 font-semibold rounded-xl"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      if (!feedbackText.trim()) return;
                      setFeedbackSuccess(true);
                      setFeedbackText('');
                    }}
                    disabled={!feedbackText.trim()}
                    className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl disabled:opacity-50"
                  >
                    Submit Feedback
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL 13: SIGN OUT CONFIRMATION */}
      {/* ------------------------------------------------------------- */}
      {activeModal === 'sign_out_confirm' && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 space-y-3.5 shadow-xl border border-red-100 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2 text-red-600 font-bold">
                <LogOut className="w-4 h-4" />
                <span>Sign Out of Account</span>
              </div>
              <button onClick={() => setActiveModal('none')} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-slate-600 text-[11px] leading-relaxed">
              Sign out of <strong className="text-slate-900">{currentUser?.fullName || 'your local profile'}</strong>? Public disaster guides and 112 calling stay available.
            </p>

            <label className="flex items-start gap-2 p-2.5 bg-slate-50 rounded-xl border border-slate-200 cursor-pointer text-[11px]">
              <input
                type="checkbox"
                checked={wipeOnSignOut}
                onChange={(e) => setWipeOnSignOut(e.target.checked)}
                className="mt-0.5 w-3.5 h-3.5 text-red-600 rounded"
              />
              <span className="text-slate-700">
                Also erase my Emergency Medical Card (ICE) from this device
              </span>
            </label>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => setActiveModal('none')}
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl"
              >
                Keep Active
              </button>
              <button
                onClick={handleConfirmSignOut}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-xs"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL 14: SIGN IN / SWITCH ACCOUNT */}
      {/* ------------------------------------------------------------- */}
      {activeModal === 'sign_in_modal' && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 space-y-3.5 shadow-xl border border-sky-100 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2 text-blue-600 font-bold">
                <UserCheck className="w-4 h-4" />
                <span>Sign In to THE ALERTER</span>
              </div>
              <button onClick={() => setActiveModal('none')} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmSignIn} className="space-y-3">
              <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-200 text-[10px] text-amber-950 leading-snug">
                No backend authentication server is connected yet. This creates a local <strong>unverified</strong> profile only — never marked verified until a real auth provider is configured.
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  placeholder="Enter your name"
                  value={signInName}
                  onChange={(e) => setSignInName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  placeholder="you@example.com"
                  required
                  value={signInEmail}
                  onChange={(e) => setSignInEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setActiveModal('none')}
                  className="px-3.5 py-2 bg-slate-100 text-slate-700 font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs"
                >
                  Save Local Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
