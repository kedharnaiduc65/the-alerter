/**
 * THE ALERTER — Native-First Encrypted Storage Vault
 *
 * Security model:
 * - Inside THE ALERTER Android APK: delegates all sensitive records (user profile,
 *   Emergency Medical Identity / ICE card, sensitive preferences) to Android Keystore
 *   AES-256-GCM (`SecureVaultManager.kt` via `window.AlerterNative.vault*`).
 *   Keys never leave the Android Keystore hardware/TEE.
 * - Inside standard web browsers: keeps sensitive records in memory and avoids writing
 *   plaintext personal/medical data to `localStorage`. Honestly reports that hardware-
 *   backed encryption is NOT AVAILABLE in a browser runtime.
 * - Performs one-way, non-destructive migration of legacy plaintext `localStorage`
 *   records into the active vault, deleting the legacy plaintext copy only after
 *   verified write.
 */

import { safeLog } from '../utils/security';

export type VaultBackend = 'android_keystore' | 'browser_session_memory' | 'unavailable';

export interface StorageSecurityStatus {
  backend: VaultBackend;
  encryptionAlgorithm: string;
  hardwareBacked: boolean;
  securityLevel: string;
  keyVersion?: number;
  recordCount: number;
  plaintextLegacyRemaining: number;
  cleartextTrafficBlocked?: boolean;
  webViewHardened?: boolean;
  meshServiceConnected?: boolean;
  note: string;
}

const LEGACY_PLAINTEXT_KEYS = [
  'alerter_auth_user',
  'alerter_ice_card',
  'alerter_profile',
  'alerter_pending_otp',
];

interface NativeVaultBridge {
  vaultPut?: (key: string, value: string) => string;
  vaultGet?: (key: string) => string;
  vaultDelete?: (key: string) => boolean;
  vaultRotateKey?: () => string;
  vaultClearAll?: () => boolean;
  getSecurityStatus?: () => string;
  setScreenSecure?: (enabled: boolean) => boolean;
}

function getNativeBridge(): NativeVaultBridge | null {
  if (typeof window === 'undefined') return null;
  const bridge = (window as any).AlerterNative as NativeVaultBridge | undefined;
  if (
    bridge &&
    typeof bridge.vaultPut === 'function' &&
    typeof bridge.vaultGet === 'function' &&
    typeof bridge.vaultDelete === 'function'
  ) {
    return bridge;
  }
  return null;
}

// In-memory cache & browser-only session fallback (never persists plaintext PII to localStorage)
const memoryVault = new Map<string, string>();
let migrationCompleted = false;

export const secureStorage = {
  isNativeVaultAvailable(): boolean {
    return getNativeBridge() !== null;
  },

  getBackend(): VaultBackend {
    if (getNativeBridge()) return 'android_keystore';
    if (typeof window !== 'undefined') return 'browser_session_memory';
    return 'unavailable';
  },

  /**
   * Non-destructively migrates any legacy plaintext records out of localStorage
   * into the secure vault, removing the plaintext copy only after a verified write.
   */
  migrateLegacyPlaintext(): { migratedCount: number; removedOtpCache: boolean } {
    if (migrationCompleted || typeof window === 'undefined') {
      return { migratedCount: 0, removedOtpCache: false };
    }
    migrationCompleted = true;

    let migratedCount = 0;
    let removedOtpCache = false;

    try {
      // Remove any legacy demo OTP cache immediately from sessionStorage/localStorage
      if (window.sessionStorage?.getItem('alerter_pending_otp')) {
        window.sessionStorage.removeItem('alerter_pending_otp');
        removedOtpCache = true;
      }
      if (window.localStorage?.getItem('alerter_pending_otp')) {
        window.localStorage.removeItem('alerter_pending_otp');
        removedOtpCache = true;
      }

      const keysToMigrate = ['alerter_auth_user', 'alerter_ice_card', 'alerter_profile'];
      for (const key of keysToMigrate) {
        const legacyVal = window.localStorage?.getItem(key);
        if (!legacyVal) continue;

        const existing = this.getString(key);
        if (!existing) {
          const ok = this.setString(key, legacyVal);
          if (ok) {
            migratedCount++;
            // Remove plaintext copy only after verified write
            const verify = this.getString(key);
            if (verify === legacyVal) {
              window.localStorage.removeItem(key);
            }
          }
        } else {
          // Already migrated — safely erase leftover plaintext copy
          window.localStorage.removeItem(key);
        }
      }
    } catch {
      safeLog('warn', 'SecureStorage', 'Legacy plaintext migration skipped due to storage restriction');
    }

    return { migratedCount, removedOtpCache };
  },

  setString(key: string, value: string): boolean {
    const bridge = getNativeBridge();
    if (bridge?.vaultPut) {
      try {
        const res = JSON.parse(bridge.vaultPut(key, value));
        if (res?.ok) {
          memoryVault.set(key, value);
          return true;
        }
        safeLog('warn', 'SecureStorage', `Native vault write rejected (${res?.error || 'unknown'})`);
        return false;
      } catch {
        safeLog('error', 'SecureStorage', 'Native vault write threw an error');
        return false;
      }
    }

    // Browser fallback: memory only (no plaintext persistence to localStorage)
    memoryVault.set(key, value);
    return true;
  },

  getString(key: string): string | null {
    const bridge = getNativeBridge();
    if (bridge?.vaultGet) {
      try {
        const res = JSON.parse(bridge.vaultGet(key));
        if (res?.ok) {
          if (res.found && typeof res.value === 'string') {
            memoryVault.set(key, res.value);
            return res.value;
          }
          return null;
        }
        // Fail closed on tampered ciphertext / missing key — do NOT silently return stale data
        safeLog('warn', 'SecureStorage', `Native vault read failed (${res?.error || 'integrity_error'})`);
        return null;
      } catch {
        safeLog('error', 'SecureStorage', 'Native vault read threw an error');
        return null;
      }
    }

    return memoryVault.get(key) ?? null;
  },

  setJson<T>(key: string, value: T): boolean {
    try {
      return this.setString(key, JSON.stringify(value));
    } catch {
      return false;
    }
  },

  getJson<T>(key: string): T | null {
    const raw = this.getString(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  },

  delete(key: string): boolean {
    memoryVault.delete(key);
    const bridge = getNativeBridge();
    if (bridge?.vaultDelete) {
      try {
        return !!bridge.vaultDelete(key);
      } catch {
        return false;
      }
    }
    return true;
  },

  clearAll(): boolean {
    memoryVault.clear();
    if (typeof window !== 'undefined') {
      try {
        for (const k of LEGACY_PLAINTEXT_KEYS) {
          window.localStorage?.removeItem(k);
          window.sessionStorage?.removeItem(k);
        }
      } catch {}
    }
    const bridge = getNativeBridge();
    if (bridge?.vaultClearAll) {
      try {
        return !!bridge.vaultClearAll();
      } catch {
        return false;
      }
    }
    return true;
  },

  rotateKey(): { ok: boolean; keyVersion?: number; reencryptedCount?: number; error?: string } {
    const bridge = getNativeBridge();
    if (!bridge?.vaultRotateKey) {
      return { ok: false, error: 'key_rotation_requires_android_keystore' };
    }
    try {
      return JSON.parse(bridge.vaultRotateKey());
    } catch {
      return { ok: false, error: 'rotation_failed' };
    }
  },

  setScreenSecure(enabled: boolean): boolean {
    const bridge = getNativeBridge();
    if (bridge?.setScreenSecure) {
      try {
        return !!bridge.setScreenSecure(enabled);
      } catch {
        return false;
      }
    }
    return false;
  },

  countLegacyPlaintextKeys(): number {
    if (typeof window === 'undefined') return 0;
    let count = 0;
    try {
      for (const k of LEGACY_PLAINTEXT_KEYS) {
        if (window.localStorage?.getItem(k) || window.sessionStorage?.getItem(k)) {
          count++;
        }
      }
    } catch {}
    return count;
  },

  getSecurityStatus(): StorageSecurityStatus {
    const legacyCount = this.countLegacyPlaintextKeys();
    const bridge = getNativeBridge();

    if (bridge?.getSecurityStatus) {
      try {
        const native = JSON.parse(bridge.getSecurityStatus());
        if (native?.vaultAvailable) {
          return {
            backend: 'android_keystore',
            encryptionAlgorithm: native.algorithm || 'AES-256-GCM',
            hardwareBacked: !!native.hardwareBacked,
            securityLevel: native.securityLevel || 'unknown',
            keyVersion: native.keyVersion,
            recordCount: typeof native.recordCount === 'number' ? native.recordCount : memoryVault.size,
            plaintextLegacyRemaining: legacyCount,
            cleartextTrafficBlocked: !!native.cleartextTrafficBlocked,
            webViewHardened: !!native.webViewHardened,
            meshServiceConnected: !!native.meshServiceConnected,
            note: native.hardwareBacked
              ? 'Protected by Android Keystore hardware-backed AES-256-GCM with unique IV and AAD binding per record.'
              : 'Encrypted with Android Keystore AES-256-GCM (software-backed on this device/emulator).',
          };
        }
      } catch {
        // Fall through to honest unavailable report
      }
    }

    return {
      backend: 'browser_session_memory',
      encryptionAlgorithm: 'None (in-memory session only)',
      hardwareBacked: false,
      securityLevel: 'browser',
      recordCount: memoryVault.size,
      plaintextLegacyRemaining: legacyCount,
      note: 'Running in a web browser without Android Keystore. Personal/medical records are kept in memory for this session only (not saved in plaintext localStorage). Install the Android APK for hardware-backed AES-256-GCM persistence.',
    };
  },
};
