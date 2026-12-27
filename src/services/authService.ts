/**
 * THE ALERTER — Authentication & Session Management Service
 *
 * Security hardening:
 * - No hardcoded personal accounts or automatic login.
 * - No demo OTPs, no Math.random() OTP generation, no hardcoded backdoor codes.
 * - Phone OTP verification delegates exclusively to the server boundary (`/api/auth/*`)
 *   and fails closed with an honest `not_configured` error when no SMS provider is enabled.
 * - Profile updates use an explicit allowlist of user-editable fields so clients cannot
 *   self-escalate `role`, `isPhoneVerified`, or `accountStatus`.
 * - Sensitive session & Emergency Medical Identity (ICE) records are stored through
 *   `secureStorage` (Android Keystore AES-256-GCM on APK, memory-only on web).
 * - Public disaster alerts, offline knowledge base, and 112 calling always remain
 *   accessible in Offline Guest mode without requiring authentication.
 */

import { secureStorage } from './secureStorage';
import {
  generateSecureId,
  isSafeImageSource,
  isValidEmail,
  isValidPhoneNumber,
  normalizePhoneNumber,
  sanitizePlainText,
} from '../utils/security';

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  isPhoneVerified: boolean;
  avatarUrl?: string;
  accountStatus: 'verified' | 'unverified' | 'offline_guest';
  role: 'Citizen' | 'Emergency Responder' | 'Volunteer';
  createdAt: string;
  lastLoginAt: string;
}

export interface EmergencyMedicalCard {
  fullName: string;
  bloodGroup: string;
  primaryContactName: string;
  primaryContactPhone: string;
  primaryContactRelationship: string;
  secondaryContactName: string;
  secondaryContactPhone: string;
  secondaryContactRelationship: string;
  allergies: string;
  chronicConditions: string;
  medications: string;
  organDonor: boolean;
  lastSavedAt?: string;
}

export interface AuthBackendStatus {
  otpProviderConfigured: boolean;
  serverAuthConfigured: boolean;
  providerName?: string;
  message: string;
}

export interface OtpRequestResult {
  success: boolean;
  status: 'sent' | 'not_configured' | 'rate_limited' | 'invalid_phone' | 'network_error';
  message: string;
  retryAfterSeconds?: number;
}

export interface OtpVerifyResult {
  success: boolean;
  status: 'verified' | 'not_configured' | 'invalid_code' | 'expired' | 'rate_limited' | 'network_error';
  message: string;
}

const VAULT_KEYS = {
  AUTH_USER: 'alerter_auth_user',
  ICE_CARD: 'alerter_ice_card',
};

// Editable fields allowlist — prevents client-side self-escalation of role/verification/status
const ALLOWED_PROFILE_FIELDS: ReadonlyArray<keyof AuthUser> = ['fullName', 'email', 'avatarUrl'];

// Blank default for Emergency Medical Identity Card (never pre-populated with hardcoded PII)
export const BLANK_ICE_CARD: EmergencyMedicalCard = {
  fullName: '',
  bloodGroup: '',
  primaryContactName: '',
  primaryContactPhone: '',
  primaryContactRelationship: '',
  secondaryContactName: '',
  secondaryContactPhone: '',
  secondaryContactRelationship: '',
  allergies: '',
  chronicConditions: '',
  medications: '',
  organDonor: false,
};

type AuthListener = (user: AuthUser | null) => void;

class AuthService {
  private currentUser: AuthUser | null = null;
  private listeners: Set<AuthListener> = new Set();
  private isInitialized = false;

  constructor() {
    this.init();
  }

  private init() {
    if (this.isInitialized) return;
    // Migrate & erase any legacy plaintext records first
    secureStorage.migrateLegacyPlaintext();

    const stored = secureStorage.getJson<AuthUser>(VAULT_KEYS.AUTH_USER);
    if (stored && typeof stored.id === 'string') {
      this.currentUser = stored;
    } else {
      // Fail safe: default to unauthenticated offline guest (no hardcoded personal account)
      this.currentUser = null;
    }
    this.isInitialized = true;
  }

  getCurrentUser(): AuthUser | null {
    if (!this.isInitialized) this.init();
    return this.currentUser;
  }

  isAuthenticated(): boolean {
    return this.currentUser !== null && this.currentUser.accountStatus === 'verified';
  }

  subscribe(listener: AuthListener): () => void {
    this.listeners.add(listener);
    listener(this.currentUser);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.listeners.forEach((listener) => {
      try {
        listener(this.currentUser);
      } catch {
        // Isolate subscriber errors
      }
    });
  }

  /**
   * Queries the backend for whether real server-side authentication / SMS OTP is configured.
   */
  async getBackendStatus(): Promise<AuthBackendStatus> {
    try {
      const res = await fetch('/api/auth/status', {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(4000),
      });
      if (!res.ok) {
        return {
          otpProviderConfigured: false,
          serverAuthConfigured: false,
          message: 'Authentication backend unavailable. Offline guest mode remains active.',
        };
      }
      const data = await res.json();
      return {
        otpProviderConfigured: !!data.otpProviderConfigured,
        serverAuthConfigured: !!data.serverAuthConfigured,
        providerName: typeof data.providerName === 'string' ? data.providerName : undefined,
        message:
          typeof data.message === 'string'
            ? data.message
            : 'No SMS/OTP provider configured on backend.',
      };
    } catch {
      return {
        otpProviderConfigured: false,
        serverAuthConfigured: false,
        message: 'Offline or backend unreachable. Emergency guides and 112 calling remain available.',
      };
    }
  }

  /**
   * Updates ONLY explicitly allowlisted user-editable profile fields.
   * Rejects attempts to escalate `role`, `isPhoneVerified`, `accountStatus`, or `id`.
   */
  async updateProfile(updates: Partial<Pick<AuthUser, 'fullName' | 'email' | 'avatarUrl'>>): Promise<AuthUser> {
    if (!this.currentUser) {
      throw new Error('No active profile session.');
    }

    const sanitizedUpdates: Partial<AuthUser> = {};

    for (const field of ALLOWED_PROFILE_FIELDS) {
      if (!(field in updates)) continue;
      const val = (updates as Record<string, unknown>)[field];
      if (field === 'fullName' && typeof val === 'string') {
        const clean = sanitizePlainText(val, 100);
        if (!clean) throw new Error('Full name cannot be empty.');
        sanitizedUpdates.fullName = clean;
      } else if (field === 'email' && typeof val === 'string') {
        const clean = val.trim().slice(0, 254);
        if (clean && !isValidEmail(clean)) {
          throw new Error('Please enter a valid email address.');
        }
        sanitizedUpdates.email = clean;
      } else if (field === 'avatarUrl') {
        if (val === undefined || val === '') {
          sanitizedUpdates.avatarUrl = undefined;
        } else if (typeof val === 'string' && isSafeImageSource(val)) {
          sanitizedUpdates.avatarUrl = val;
        } else {
          throw new Error('Invalid avatar image format. Only JPEG, PNG, or WebP are allowed.');
        }
      }
    }

    const updatedUser: AuthUser = {
      ...this.currentUser,
      ...sanitizedUpdates,
      // Explicitly preserve server-controlled / non-editable security fields
      id: this.currentUser.id,
      role: this.currentUser.role,
      isPhoneVerified: this.currentUser.isPhoneVerified,
      accountStatus: this.currentUser.accountStatus,
      phone: this.currentUser.phone,
      lastLoginAt: new Date().toISOString(),
    };

    this.currentUser = updatedUser;
    secureStorage.setJson(VAULT_KEYS.AUTH_USER, updatedUser);
    this.notify();
    return updatedUser;
  }

  /**
   * Requests a real server-side phone OTP.
   * NEVER generates fake/demo OTPs locally and fails closed when no SMS provider is configured.
   */
  async requestPhoneOtp(phone: string): Promise<OtpRequestResult> {
    const cleanPhone = normalizePhoneNumber(phone);
    if (!isValidPhoneNumber(cleanPhone)) {
      return {
        success: false,
        status: 'invalid_phone',
        message: 'Enter a valid mobile number (10–15 digits, optional + country code).',
      };
    }

    try {
      const res = await fetch('/api/auth/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: cleanPhone }),
        signal: AbortSignal.timeout(8000),
      });
      const data = await res.json().catch(() => ({}));

      if (res.status === 503) {
        return {
          success: false,
          status: 'not_configured',
          message:
            data.error ||
            'SMS OTP verification is not configured on this server yet. You can continue using Offline Guest Mode with full emergency access.',
        };
      }
      if (res.status === 429) {
        return {
          success: false,
          status: 'rate_limited',
          retryAfterSeconds: typeof data.retryAfterSeconds === 'number' ? data.retryAfterSeconds : 60,
          message: data.error || 'Too many OTP requests. Please wait before trying again.',
        };
      }
      if (!res.ok) {
        return {
          success: false,
          status: 'invalid_phone',
          message: data.error || 'Could not dispatch verification code.',
        };
      }

      return {
        success: true,
        status: 'sent',
        message: 'Verification code dispatched via configured SMS provider.',
      };
    } catch {
      return {
        success: false,
        status: 'network_error',
        message: 'Cannot reach verification server right now. Offline mode remains fully usable.',
      };
    }
  }

  /**
   * Verifies a phone OTP strictly on the server.
   * NEVER accepts hardcoded test codes like '123456'.
   */
  async verifyPhoneOtp(phone: string, inputOtp: string): Promise<OtpVerifyResult> {
    const cleanPhone = normalizePhoneNumber(phone);
    const cleanOtp = inputOtp.replace(/\D/g, '').slice(0, 6);

    if (!isValidPhoneNumber(cleanPhone) || cleanOtp.length !== 6) {
      return {
        success: false,
        status: 'invalid_code',
        message: 'Enter a valid phone number and 6-digit verification code.',
      };
    }

    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: cleanPhone, otp: cleanOtp }),
        signal: AbortSignal.timeout(8000),
      });
      const data = await res.json().catch(() => ({}));

      if (res.status === 503) {
        return {
          success: false,
          status: 'not_configured',
          message:
            data.error ||
            'Phone OTP verification backend is not configured. No phone number was marked verified.',
        };
      }
      if (res.status === 429) {
        return {
          success: false,
          status: 'rate_limited',
          message: data.error || 'Too many verification attempts. Request a new code later.',
        };
      }
      if (!res.ok || !data.verified) {
        return {
          success: false,
          status: 'invalid_code',
          message: data.error || 'Invalid or expired verification code.',
        };
      }

      if (this.currentUser) {
        this.currentUser = {
          ...this.currentUser,
          phone: cleanPhone,
          isPhoneVerified: true,
          accountStatus: 'verified',
          lastLoginAt: new Date().toISOString(),
        };
        secureStorage.setJson(VAULT_KEYS.AUTH_USER, this.currentUser);
        this.notify();
      }

      return {
        success: true,
        status: 'verified',
        message: 'Phone number verified.',
      };
    } catch {
      return {
        success: false,
        status: 'network_error',
        message: 'Verification server unreachable. Phone was not marked verified.',
      };
    }
  }

  /**
   * Starts a local unverified profile session (explicitly labeled `unverified`,
   * never falsely claiming email/account verification without a backend auth provider).
   */
  async createLocalUnverifiedProfile(email: string, fullName?: string): Promise<AuthUser> {
    const cleanEmail = email.trim().slice(0, 254);
    if (!isValidEmail(cleanEmail)) {
      throw new Error('Please enter a valid email address.');
    }
    const cleanName = sanitizePlainText(
      fullName || cleanEmail.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      100
    );
    const localUser: AuthUser = {
      id: generateSecureId('local'),
      fullName: cleanName || 'Local Citizen Profile',
      email: cleanEmail,
      phone: '',
      isPhoneVerified: false,
      accountStatus: 'unverified',
      role: 'Citizen',
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString(),
    };
    this.currentUser = localUser;
    secureStorage.setJson(VAULT_KEYS.AUTH_USER, localUser);
    this.notify();
    return localUser;
  }

  /**
   * Continue as Offline Emergency Guest (full access to guides, alerts, KB, and 112 calling).
   */
  async continueAsGuest(): Promise<AuthUser> {
    const guestUser: AuthUser = {
      id: generateSecureId('guest'),
      fullName: 'Offline Citizen',
      email: '',
      phone: '',
      isPhoneVerified: false,
      accountStatus: 'offline_guest',
      role: 'Citizen',
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString(),
    };
    this.currentUser = guestUser;
    secureStorage.setJson(VAULT_KEYS.AUTH_USER, guestUser);
    this.notify();
    return guestUser;
  }

  /**
   * Signs out active session and clears auth token/session state.
   * When `wipeSensitiveLocalData` is true, also deletes ICE medical card from the vault.
   */
  async signOut(wipeSensitiveLocalData: boolean = false): Promise<void> {
    this.currentUser = null;
    secureStorage.delete(VAULT_KEYS.AUTH_USER);
    if (wipeSensitiveLocalData) {
      secureStorage.delete(VAULT_KEYS.ICE_CARD);
    }
    try {
      await fetch('/api/auth/logout', { method: 'POST', signal: AbortSignal.timeout(3000) });
    } catch {
      // Offline sign-out still clears local session state safely
    }
    this.notify();
  }

  /**
   * Emergency Medical Identity Card (ICE) stored inside `secureStorage`
   * (Android Keystore AES-256-GCM on APK, memory-only on web).
   */
  getEmergencyMedicalCard(): EmergencyMedicalCard {
    const stored = secureStorage.getJson<EmergencyMedicalCard>(VAULT_KEYS.ICE_CARD);
    if (stored && typeof stored === 'object') {
      return {
        ...BLANK_ICE_CARD,
        ...stored,
      };
    }
    return { ...BLANK_ICE_CARD };
  }

  saveEmergencyMedicalCard(card: EmergencyMedicalCard): boolean {
    const toSave: EmergencyMedicalCard = {
      fullName: sanitizePlainText(card.fullName, 100),
      bloodGroup: sanitizePlainText(card.bloodGroup, 24),
      primaryContactName: sanitizePlainText(card.primaryContactName, 100),
      primaryContactPhone: normalizePhoneNumber(card.primaryContactPhone || ''),
      primaryContactRelationship: sanitizePlainText(card.primaryContactRelationship, 60),
      secondaryContactName: sanitizePlainText(card.secondaryContactName, 100),
      secondaryContactPhone: normalizePhoneNumber(card.secondaryContactPhone || ''),
      secondaryContactRelationship: sanitizePlainText(card.secondaryContactRelationship, 60),
      allergies: sanitizePlainText(card.allergies, 300),
      chronicConditions: sanitizePlainText(card.chronicConditions, 300),
      medications: sanitizePlainText(card.medications, 300),
      organDonor: Boolean(card.organDonor),
      lastSavedAt: new Date().toISOString(),
    };
    return secureStorage.setJson(VAULT_KEYS.ICE_CARD, toSave);
  }

  deleteEmergencyMedicalCard(): boolean {
    return secureStorage.delete(VAULT_KEYS.ICE_CARD);
  }
}

export const authService = new AuthService();
