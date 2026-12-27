/**
 * Persistent Offline IndexedDB Engine for THE ALERTER
 * Provides genuine persistent client-side database storage across browser reloads,
 * airplane mode, and device restarts — including the 1,000-record offline disaster
 * knowledge base and chatbot helpfulness feedback.
 */

import { DisasterAlert } from '../types/disaster';
import { ChatbotFeedbackRecord, KnowledgeBaseRecord } from '../types/chatbot';

const DB_NAME = 'alerter_offline_db';
const DB_VERSION = 3;

export interface ReadStatusRecord {
  id: string;
  readAt: string;
}

export interface AppStateRecord {
  key: string;
  value: any;
  updatedAt: string;
}

class IndexedDbService {
  private dbPromise: Promise<IDBDatabase | null> | null = null;
  private isSupported: boolean = typeof window !== 'undefined' && 'indexedDB' in window;

  private openDB(): Promise<IDBDatabase | null> {
    if (!this.isSupported) {
      return Promise.resolve(null);
    }

    if (this.dbPromise) {
      return this.dbPromise;
    }

    this.dbPromise = new Promise((resolve) => {
      try {
        const request = window.indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (event) => {
          const db = (event.target as IDBOpenDBRequest).result;

          // Store 1: Alerts store
          if (!db.objectStoreNames.contains('alerts')) {
            const alertStore = db.createObjectStore('alerts', { keyPath: 'id' });
            alertStore.createIndex('by_hazard', 'hazard', { unique: false });
            alertStore.createIndex('by_severity', 'severity', { unique: false });
            alertStore.createIndex('by_district', 'district', { unique: false });
          }

          // Store 2: Community Reports store
          if (!db.objectStoreNames.contains('community_reports')) {
            const communityStore = db.createObjectStore('community_reports', { keyPath: 'id' });
            communityStore.createIndex('by_hazard', 'hazard', { unique: false });
            communityStore.createIndex('by_district', 'district', { unique: false });
          }

          // Store 3: Read status store
          if (!db.objectStoreNames.contains('read_status')) {
            db.createObjectStore('read_status', { keyPath: 'id' });
          }

          // Store 4: App metadata & state store (location, weather cache, kit items, preferences)
          if (!db.objectStoreNames.contains('app_state')) {
            db.createObjectStore('app_state', { keyPath: 'key' });
          }

          // Store 5: Bundled 1,000-record offline multilingual Disaster Knowledge Base
          if (!db.objectStoreNames.contains('knowledge_base')) {
            const kbStore = db.createObjectStore('knowledge_base', { keyPath: 'recordId' });
            kbStore.createIndex('by_language', 'language', { unique: false });
            kbStore.createIndex('by_category', 'category', { unique: false });
            kbStore.createIndex('by_topic', 'topicId', { unique: false });
          }

          // Store 6: Chatbot Helpful / Not Helpful Feedback
          if (!db.objectStoreNames.contains('chatbot_feedback')) {
            const fbStore = db.createObjectStore('chatbot_feedback', { keyPath: 'messageId' });
            fbStore.createIndex('by_record', 'recordId', { unique: false });
          }
        };

        request.onsuccess = (event) => {
          const db = (event.target as IDBOpenDBRequest).result;
          resolve(db);
        };

        request.onerror = () => {
          console.warn('[IndexedDbService] Failed to open IndexedDB; falling back to localStorage.');
          resolve(null);
        };

        request.onblocked = () => {
          console.warn('[IndexedDbService] Database upgrade blocked by another open tab.');
          resolve(null);
        };
      } catch (err) {
        console.warn('[IndexedDbService] Exception during openDB:', err);
        resolve(null);
      }
    });

    return this.dbPromise;
  }

  // -------------------------------------------------------------
  // Offline Disaster Knowledge Base (1,000 Multilingual Records)
  // -------------------------------------------------------------
  async getKnowledgeRecordCount(): Promise<number> {
    const db = await this.openDB();
    if (!db) return 0;

    return new Promise((resolve) => {
      try {
        const tx = db.transaction('knowledge_base', 'readonly');
        const req = tx.objectStore('knowledge_base').count();
        req.onsuccess = () => resolve(typeof req.result === 'number' ? req.result : 0);
        req.onerror = () => resolve(0);
      } catch {
        resolve(0);
      }
    });
  }

  async importKnowledgeRecords(records: KnowledgeBaseRecord[]): Promise<number> {
    const db = await this.openDB();
    if (!db || records.length === 0) return 0;

    const existingCount = await this.getKnowledgeRecordCount();
    if (existingCount === records.length) {
      return existingCount;
    }

    const seenIds = new Set<string>();
    const seenLangQuestions = new Set<string>();
    const uniqueRecords: KnowledgeBaseRecord[] = [];

    for (const r of records) {
      if (!r.recordId || !r.question?.trim() || !r.answer?.trim()) continue;
      const key = `${r.language}::${r.question.trim().toLowerCase()}`;
      if (seenIds.has(r.recordId) || seenLangQuestions.has(key)) continue;
      seenIds.add(r.recordId);
      seenLangQuestions.add(key);
      uniqueRecords.push(r);
    }

    return new Promise((resolve) => {
      try {
        const tx = db.transaction('knowledge_base', 'readwrite');
        const store = tx.objectStore('knowledge_base');
        if (existingCount > 0 && existingCount !== uniqueRecords.length) {
          store.clear();
        }
        for (const rec of uniqueRecords) {
          store.put(rec);
        }
        tx.oncomplete = () => resolve(uniqueRecords.length);
        tx.onerror = () => resolve(existingCount);
      } catch {
        resolve(existingCount);
      }
    });
  }

  async getAllKnowledgeRecords(): Promise<KnowledgeBaseRecord[]> {
    const db = await this.openDB();
    if (!db) return [];

    return new Promise((resolve) => {
      try {
        const tx = db.transaction('knowledge_base', 'readonly');
        const req = tx.objectStore('knowledge_base').getAll();
        req.onsuccess = () => resolve((req.result as KnowledgeBaseRecord[]) || []);
        req.onerror = () => resolve([]);
      } catch {
        resolve([]);
      }
    });
  }

  // -------------------------------------------------------------
  // Chatbot Feedback Persistence
  // -------------------------------------------------------------
  async saveChatbotFeedback(feedback: ChatbotFeedbackRecord): Promise<void> {
    const db = await this.openDB();
    if (!db) return;

    return new Promise((resolve) => {
      try {
        const tx = db.transaction('chatbot_feedback', 'readwrite');
        tx.objectStore('chatbot_feedback').put(feedback);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  async getAllChatbotFeedback(): Promise<ChatbotFeedbackRecord[]> {
    const db = await this.openDB();
    if (!db) return [];

    return new Promise((resolve) => {
      try {
        const tx = db.transaction('chatbot_feedback', 'readonly');
        const req = tx.objectStore('chatbot_feedback').getAll();
        req.onsuccess = () => resolve((req.result as ChatbotFeedbackRecord[]) || []);
        req.onerror = () => resolve([]);
      } catch {
        resolve([]);
      }
    });
  }

  // -------------------------------------------------------------
  // Community Reports Storage
  // -------------------------------------------------------------
  async saveCommunityReport(report: DisasterAlert): Promise<void> {
    const db = await this.openDB();
    if (!db) return;

    return new Promise((resolve) => {
      try {
        const tx = db.transaction('community_reports', 'readwrite');
        const store = tx.objectStore('community_reports');
        store.put(report);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  async getCommunityReports(): Promise<DisasterAlert[]> {
    const db = await this.openDB();
    if (!db) return [];

    return new Promise((resolve) => {
      try {
        const tx = db.transaction('community_reports', 'readonly');
        const store = tx.objectStore('community_reports');
        const req = store.getAll();

        req.onsuccess = () => {
          resolve((req.result as DisasterAlert[]) || []);
        };
        req.onerror = () => resolve([]);
      } catch {
        resolve([]);
      }
    });
  }

  // -------------------------------------------------------------
  // Official & Saved Alerts Storage
  // -------------------------------------------------------------
  async saveAlerts(alerts: DisasterAlert[]): Promise<void> {
    const db = await this.openDB();
    if (!db) return;

    return new Promise((resolve) => {
      try {
        const tx = db.transaction('alerts', 'readwrite');
        const store = tx.objectStore('alerts');
        alerts.forEach((alert) => store.put(alert));
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  async getAllStoredAlerts(): Promise<DisasterAlert[]> {
    const db = await this.openDB();
    if (!db) return [];

    return new Promise((resolve) => {
      try {
        const tx = db.transaction('alerts', 'readonly');
        const store = tx.objectStore('alerts');
        const req = store.getAll();

        req.onsuccess = () => {
          resolve((req.result as DisasterAlert[]) || []);
        };
        req.onerror = () => resolve([]);
      } catch {
        resolve([]);
      }
    });
  }

  // -------------------------------------------------------------
  // Alert Read / Unread Status Tracking
  // -------------------------------------------------------------
  async markAlertAsRead(alertId: string): Promise<void> {
    const db = await this.openDB();
    if (!db) return;

    return new Promise((resolve) => {
      try {
        const tx = db.transaction('read_status', 'readwrite');
        const store = tx.objectStore('read_status');
        store.put({ id: alertId, readAt: new Date().toISOString() });
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  async getReadAlertIds(): Promise<string[]> {
    const db = await this.openDB();
    if (!db) return [];

    return new Promise((resolve) => {
      try {
        const tx = db.transaction('read_status', 'readonly');
        const store = tx.objectStore('read_status');
        const req = store.getAll();

        req.onsuccess = () => {
          const records = (req.result as ReadStatusRecord[]) || [];
          resolve(records.map((r) => r.id));
        };
        req.onerror = () => resolve([]);
      } catch {
        resolve([]);
      }
    });
  }

  // -------------------------------------------------------------
  // Key-Value App State (Location, Weather, Kit, Language)
  // -------------------------------------------------------------
  async setAppStateItem<T>(key: string, value: T): Promise<void> {
    const db = await this.openDB();
    if (!db) return;

    return new Promise((resolve) => {
      try {
        const tx = db.transaction('app_state', 'readwrite');
        const store = tx.objectStore('app_state');
        store.put({ key, value, updatedAt: new Date().toISOString() });
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  async getAppStateItem<T>(key: string): Promise<T | null> {
    const db = await this.openDB();
    if (!db) return null;

    return new Promise((resolve) => {
      try {
        const tx = db.transaction('app_state', 'readonly');
        const store = tx.objectStore('app_state');
        const req = store.get(key);

        req.onsuccess = () => {
          if (req.result && req.result.value !== undefined) {
            resolve(req.result.value as T);
          } else {
            resolve(null);
          }
        };
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }

  // -------------------------------------------------------------
  // Clean Data Wipe (Settings -> Clear User Data)
  // Preserves bundled knowledge_base, clears user-created reports, feedback & read history
  // -------------------------------------------------------------
  async clearUserData(): Promise<void> {
    const db = await this.openDB();
    if (!db) return;

    return new Promise((resolve) => {
      try {
        const tx = db.transaction(
          ['community_reports', 'read_status', 'app_state', 'chatbot_feedback'],
          'readwrite'
        );
        tx.objectStore('community_reports').clear();
        tx.objectStore('read_status').clear();
        tx.objectStore('app_state').clear();
        tx.objectStore('chatbot_feedback').clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }
}

export const indexedDbService = new IndexedDbService();
