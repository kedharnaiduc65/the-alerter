import {
  Language,
  LocationData,
  LocationFixType,
  UserEmergencyProfile,
  SurvivalKitItem,
  PeerMessage,
  ChatMessage,
  DisasterAlert,
  AppNotification,
  WeatherData,
} from '../types/disaster';
import {
  SURVIVAL_KIT_ITEMS,
  INDIAN_DISTRICTS,
  SAMPLE_PEER_MESSAGES,
  INITIAL_NOTIFICATIONS,
  INITIAL_ALERTS,
} from '../data/disasterData';
import { indexedDbService } from './indexedDbService';
import { secureStorage } from './secureStorage';
import { conversationDb } from './conversationDb';

const KEYS = {
  LANGUAGE: 'alerter_lang',
  LOCATION: 'alerter_location',
  SAVED_ALERTS: 'alerter_saved_alerts',
  COMMUNITY_REPORTS: 'alerter_community_reports',
  KIT_ITEMS: 'alerter_kit_items',
  PROFILE: 'alerter_profile',
  OFFLINE_SIM: 'alerter_simulated_offline',
  PEER_MESSAGES: 'alerter_peer_messages',
  CHAT_MESSAGES: 'alerter_chat_messages',
  NOTIFICATIONS: 'alerter_notifications',
  WEATHER_CACHE: 'alerter_weather_cache',
  READ_ALERTS: 'alerter_read_alerts',
};

const DEFAULT_PROFILE: UserEmergencyProfile = {
  fullName: '',
  bloodGroup: '',
  primaryEmergencyContact: {
    name: '',
    relationship: '',
    phone: '',
  },
  secondaryEmergencyContact: {
    name: '',
    relationship: '',
    phone: '',
  },
  allergies: '',
  chronicConditions: '',
  organDonor: false,
  notificationsEnabled: true,
  criticalAlertSound: true,
  locationSharingOffline: true,
};

const DEFAULT_LOCATION: LocationData = {
  mode: 'cached',
  fixType: 'CACHED',
  district: INDIAN_DISTRICTS[0].name,
  state: INDIAN_DISTRICTS[0].state,
  coordinates: INDIAN_DISTRICTS[0].coordinates,
  accuracyMeters: null, // Default Indian district centroid has no sensor accuracy
  altitudeMeters: null,
  lastUpdated: new Date(Date.now() - 3600000).toISOString(), // Saved 1h ago
  vulnerabilityRating: 'High',
  zoneClassification: INDIAN_DISTRICTS[0].zoneClassification,
};

export const StorageService = {
  getLanguage(): Language {
    try {
      const saved = localStorage.getItem(KEYS.LANGUAGE);
      if (saved && ['en', 'te', 'ta', 'hi'].includes(saved)) {
        return saved as Language;
      }
    } catch {
      // Storage unavailable
    }
    return 'en';
  },

  setLanguage(lang: Language): void {
    try {
      localStorage.setItem(KEYS.LANGUAGE, lang);
      indexedDbService.setAppStateItem(KEYS.LANGUAGE, lang).catch(() => {});
    } catch {
      // Fallback
    }
  },

  getLocation(): LocationData {
    try {
      const data = localStorage.getItem(KEYS.LOCATION);
      if (data) {
        const parsed = JSON.parse(data);
        // A restored location from a previous session is never LIVE until freshly acquired in the current session
        const fixType: LocationFixType =
          parsed.mode === 'manual' || parsed.fixType === 'MANUALLY_SELECTED'
            ? 'MANUALLY_SELECTED'
            : 'CACHED';

        return {
          ...DEFAULT_LOCATION,
          ...parsed,
          fixType,
          coordinates: parsed.coordinates || DEFAULT_LOCATION.coordinates,
          district: parsed.district || DEFAULT_LOCATION.district,
          state: parsed.state || DEFAULT_LOCATION.state,
          lastUpdated: parsed.lastUpdated || DEFAULT_LOCATION.lastUpdated,
        };
      }
      return DEFAULT_LOCATION;
    } catch {
      return DEFAULT_LOCATION;
    }
  },

  setLocation(location: LocationData): void {
    try {
      localStorage.setItem(KEYS.LOCATION, JSON.stringify(location));
      indexedDbService.setAppStateItem(KEYS.LOCATION, location).catch(() => {});
    } catch {
      // Storage full
    }
  },

  // -------------------------------------------------------------
  // Weather Offline Persistence
  // -------------------------------------------------------------
  getCachedWeather(lat?: number, lng?: number): WeatherData | null {
    try {
      const raw = localStorage.getItem(KEYS.WEATHER_CACHE);
      if (!raw) return null;
      const parsed: WeatherData = JSON.parse(raw);

      // Validate required weather properties
      if (!parsed || typeof parsed !== 'object') return null;

      // If coordinates are provided, verify hyper-local proximity (within 10 km)
      if (lat !== undefined && lng !== undefined && parsed.coordinates) {
        const toRad = (deg: number) => (deg * Math.PI) / 180;
        const dLat = toRad(parsed.coordinates.latitude - lat);
        const dLng = toRad(parsed.coordinates.longitude - lng);
        const a =
          Math.sin(dLat / 2) * Math.sin(dLat / 2) +
          Math.cos(toRad(lat)) *
            Math.cos(toRad(parsed.coordinates.latitude)) *
            Math.sin(dLng / 2) *
            Math.sin(dLng / 2);
        const distanceKm = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        if (distanceKm > 10) {
          return null; // Cached weather belongs to a different locality (>10 km away)
        }
      }

      return parsed;
    } catch {
      return null;
    }
  },

  setCachedWeather(weather: WeatherData): void {
    try {
      localStorage.setItem(KEYS.WEATHER_CACHE, JSON.stringify(weather));
      indexedDbService.setAppStateItem(KEYS.WEATHER_CACHE, weather).catch(() => {});
    } catch {
      // Storage full or private mode
    }
  },

  // -------------------------------------------------------------
  // Saved / Bookmarked Alert IDs
  // -------------------------------------------------------------
  getSavedAlertIds(): string[] {
    try {
      const data = localStorage.getItem(KEYS.SAVED_ALERTS);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) return parsed;
      }
      return ['alert-cyc-01'];
    } catch {
      return ['alert-cyc-01'];
    }
  },

  toggleSaveAlert(alertId: string): string[] {
    const current = this.getSavedAlertIds();
    const exists = current.includes(alertId);
    const updated = exists ? current.filter((id) => id !== alertId) : [...current, alertId];
    try {
      localStorage.setItem(KEYS.SAVED_ALERTS, JSON.stringify(updated));
      indexedDbService.setAppStateItem(KEYS.SAVED_ALERTS, updated).catch(() => {});
    } catch {}
    return updated;
  },

  // -------------------------------------------------------------
  // Read / Unread Status Tracking
  // -------------------------------------------------------------
  getReadAlertIds(): string[] {
    try {
      const data = localStorage.getItem(KEYS.READ_ALERTS);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) return parsed;
      }
      return [];
    } catch {
      return [];
    }
  },

  markAlertAsRead(alertId: string): string[] {
    const current = this.getReadAlertIds();
    if (!current.includes(alertId)) {
      const updated = [...current, alertId];
      try {
        localStorage.setItem(KEYS.READ_ALERTS, JSON.stringify(updated));
        indexedDbService.markAlertAsRead(alertId).catch(() => {});
      } catch {}
      return updated;
    }
    return current;
  },

  // -------------------------------------------------------------
  // Community Reports (User Created)
  // -------------------------------------------------------------
  getCommunityReports(): DisasterAlert[] {
    try {
      const data = localStorage.getItem(KEYS.COMMUNITY_REPORTS);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) {
          // Validate and ensure verificationStatus is always unverified_community
          return parsed.map((item) => ({
            ...item,
            verificationStatus: 'unverified_community',
          }));
        }
      }
      return [];
    } catch {
      return [];
    }
  },

  saveCommunityReport(report: DisasterAlert): DisasterAlert[] {
    const current = this.getCommunityReports();
    // Prepend report
    const updated = [report, ...current.filter((r) => r.id !== report.id)];
    try {
      localStorage.setItem(KEYS.COMMUNITY_REPORTS, JSON.stringify(updated));
      indexedDbService.saveCommunityReport(report).catch(() => {});
    } catch {}
    return updated;
  },

  // -------------------------------------------------------------
  // Notifications
  // -------------------------------------------------------------
  getNotifications(): AppNotification[] {
    try {
      const data = localStorage.getItem(KEYS.NOTIFICATIONS);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) return parsed;
      }
      return INITIAL_NOTIFICATIONS;
    } catch {
      return INITIAL_NOTIFICATIONS;
    }
  },

  markNotificationAsRead(id: string): AppNotification[] {
    const list = this.getNotifications();
    const updated = list.map((n) => (n.id === id ? { ...n, read: true } : n));
    try {
      localStorage.setItem(KEYS.NOTIFICATIONS, JSON.stringify(updated));
    } catch {}
    return updated;
  },

  // -------------------------------------------------------------
  // 72-Hour Survival Kit
  // -------------------------------------------------------------
  getKitItems(): SurvivalKitItem[] {
    try {
      const data = localStorage.getItem(KEYS.KIT_ITEMS);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      return SURVIVAL_KIT_ITEMS;
    } catch {
      return SURVIVAL_KIT_ITEMS;
    }
  },

  setKitItems(items: SurvivalKitItem[]): void {
    try {
      localStorage.setItem(KEYS.KIT_ITEMS, JSON.stringify(items));
      indexedDbService.setAppStateItem(KEYS.KIT_ITEMS, items).catch(() => {});
    } catch {}
  },

  toggleKitItem(itemId: string): SurvivalKitItem[] {
    const items = this.getKitItems();
    const updated = items.map((item) =>
      item.id === itemId ? { ...item, checked: !item.checked } : item
    );
    this.setKitItems(updated);
    return updated;
  },

  // -------------------------------------------------------------
  // User Profile (Stored via secureStorage — never plaintext localStorage)
  // -------------------------------------------------------------
  getUserProfile(): UserEmergencyProfile {
    try {
      secureStorage.migrateLegacyPlaintext();
      const data = secureStorage.getJson<UserEmergencyProfile>(KEYS.PROFILE);
      return data ? { ...DEFAULT_PROFILE, ...data } : DEFAULT_PROFILE;
    } catch {
      return DEFAULT_PROFILE;
    }
  },

  setUserProfile(profile: UserEmergencyProfile): void {
    try {
      secureStorage.setJson(KEYS.PROFILE, profile);
      // Ensure no legacy plaintext copy remains
      localStorage.removeItem(KEYS.PROFILE);
    } catch {}
  },

  isSimulatedOffline(): boolean {
    try {
      return localStorage.getItem(KEYS.OFFLINE_SIM) === 'true';
    } catch {
      return false;
    }
  },

  setSimulatedOffline(status: boolean): void {
    try {
      localStorage.setItem(KEYS.OFFLINE_SIM, status ? 'true' : 'false');
    } catch {}
  },

  getPeerMessages(): Record<string, PeerMessage[]> {
    try {
      const data = localStorage.getItem(KEYS.PEER_MESSAGES);
      return data ? JSON.parse(data) : SAMPLE_PEER_MESSAGES;
    } catch {
      return SAMPLE_PEER_MESSAGES;
    }
  },

  savePeerMessage(convId: string, message: PeerMessage): Record<string, PeerMessage[]> {
    const current = this.getPeerMessages();
    const updated = {
      ...current,
      [convId]: [...(current[convId] || []), message],
    };
    try {
      localStorage.setItem(KEYS.PEER_MESSAGES, JSON.stringify(updated));
    } catch {}
    return updated;
  },

  getChatHistory(): ChatMessage[] {
    try {
      const data = localStorage.getItem(KEYS.CHAT_MESSAGES);
      if (data) return JSON.parse(data);
    } catch {}
    return [
      {
        id: 'msg-welcome',
        sender: 'assistant',
        text: 'THE ALERTER Emergency Assistant is standby. All survival playbooks are stored on your local device and available 100% offline. Select a safety question or type your emergency situation below.',
        timestamp: 'Just now',
        category: 'general',
      },
    ];
  },

  saveChatHistory(history: ChatMessage[]): void {
    try {
      localStorage.setItem(KEYS.CHAT_MESSAGES, JSON.stringify(history));
    } catch {}
  },

  // -------------------------------------------------------------
  // Privacy & Data Reset
  // Safely resets user-generated content while preserving bundled guides & KB
  // -------------------------------------------------------------
  clearUserData(): void {
    try {
      localStorage.removeItem(KEYS.COMMUNITY_REPORTS);
      localStorage.removeItem(KEYS.READ_ALERTS);
      localStorage.removeItem(KEYS.WEATHER_CACHE);
      localStorage.removeItem(KEYS.KIT_ITEMS);
      localStorage.removeItem(KEYS.CHAT_MESSAGES);
      localStorage.removeItem(KEYS.PEER_MESSAGES);
      localStorage.removeItem(KEYS.LOCATION);
      localStorage.removeItem(KEYS.PROFILE);
      indexedDbService.clearUserData().catch(() => {});
    } catch {
      // Ignore
    }
  },

  clearAllSensitiveData(): void {
    try {
      secureStorage.clearAll();
      this.clearUserData();
      localStorage.removeItem(KEYS.SAVED_ALERTS);
      localStorage.removeItem(KEYS.NOTIFICATIONS);
      localStorage.removeItem('alerter_auth_user');
      localStorage.removeItem('alerter_ice_card');
      sessionStorage.clear();
      conversationDb.clearAllData().catch(() => {});
    } catch {}
  },

  clearAllData(): void {
    try {
      secureStorage.clearAll();
      localStorage.clear();
      sessionStorage.clear();
      indexedDbService.clearUserData().catch(() => {});
      conversationDb.clearAllData().catch(() => {});
    } catch {}
  },
};
