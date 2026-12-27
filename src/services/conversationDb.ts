/**
 * THE ALERTER — Local Conversation Database
 * Persistent IndexedDB storage for real offline Bluetooth peer conversations.
 * Zero seeded fake devices, zero sample conversations, zero mock messages.
 */

import {
  StoredConversation,
  StoredMessage,
  PeerDeviceRecord,
  MessageDeliveryStatus,
} from '../types/messaging';

const DB_NAME = 'the_alerter_offline_messaging_db';
const DB_VERSION = 1;

const STORES = {
  CONVERSATIONS: 'conversations',
  MESSAGES: 'messages',
  OUTBOX: 'outbox_queue',
  PEERS: 'peer_devices',
};

// Legacy demonstration record IDs to purge once from any existing browser/device storage
const LEGACY_FAKE_PEER_IDS = new Set([
  'peer-phone-b',
  'peer-sdrf-04',
  'peer-community-relay',
]);
const LEGACY_FAKE_CONV_IDS = new Set([
  'conv-phone-b',
  'conv-sdrf-04',
  'conv-broadcast',
]);
const LEGACY_FAKE_MSG_PREFIXES = ['pmsg-init-', 'bench-', 'reply-'];

class ConversationDb {
  private dbPromise: Promise<IDBDatabase> | null = null;

  private getDb(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;

    this.dbPromise = new Promise((resolve, reject) => {
      if (typeof window === 'undefined' || !window.indexedDB) {
        reject(new Error('IndexedDB not supported in this runtime.'));
        return;
      }

      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        if (!db.objectStoreNames.contains(STORES.CONVERSATIONS)) {
          db.createObjectStore(STORES.CONVERSATIONS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORES.MESSAGES)) {
          const msgStore = db.createObjectStore(STORES.MESSAGES, { keyPath: 'id' });
          msgStore.createIndex('conversationId', 'conversationId', { unique: false });
          msgStore.createIndex('timestamp', 'timestamp', { unique: false });
          msgStore.createIndex('deliveryStatus', 'deliveryStatus', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORES.OUTBOX)) {
          const outboxStore = db.createObjectStore(STORES.OUTBOX, { keyPath: 'id' });
          outboxStore.createIndex('conversationId', 'conversationId', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORES.PEERS)) {
          db.createObjectStore(STORES.PEERS, { keyPath: 'id' });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });

    return this.dbPromise;
  }

  /**
   * Initializes the database and purges any leftover legacy fake/demo records.
   * Never seeds simulated peers, conversations, or welcome messages.
   */
  public async init(): Promise<void> {
    try {
      const db = await this.getDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(
          [STORES.CONVERSATIONS, STORES.MESSAGES, STORES.OUTBOX, STORES.PEERS],
          'readwrite'
        );

        const peerStore = tx.objectStore(STORES.PEERS);
        for (const fakePeerId of LEGACY_FAKE_PEER_IDS) {
          peerStore.delete(fakePeerId);
        }

        const convStore = tx.objectStore(STORES.CONVERSATIONS);
        for (const fakeConvId of LEGACY_FAKE_CONV_IDS) {
          convStore.delete(fakeConvId);
        }

        const msgStore = tx.objectStore(STORES.MESSAGES);
        const msgCursorReq = msgStore.openCursor();
        msgCursorReq.onsuccess = (ev) => {
          const cursor = (ev.target as IDBRequest<IDBCursorWithValue>).result;
          if (cursor) {
            const msg = cursor.value as StoredMessage;
            const isLegacyFake =
              LEGACY_FAKE_CONV_IDS.has(msg.conversationId) ||
              LEGACY_FAKE_PEER_IDS.has(msg.senderId) ||
              LEGACY_FAKE_PEER_IDS.has(msg.recipientId) ||
              LEGACY_FAKE_MSG_PREFIXES.some((prefix) => msg.id.startsWith(prefix));
            if (isLegacyFake) {
              cursor.delete();
            }
            cursor.continue();
          }
        };

        const outboxStore = tx.objectStore(STORES.OUTBOX);
        const outboxCursorReq = outboxStore.openCursor();
        outboxCursorReq.onsuccess = (ev) => {
          const cursor = (ev.target as IDBRequest<IDBCursorWithValue>).result;
          if (cursor) {
            const msg = cursor.value as StoredMessage;
            if (
              LEGACY_FAKE_CONV_IDS.has(msg.conversationId) ||
              LEGACY_FAKE_PEER_IDS.has(msg.recipientId)
            ) {
              cursor.delete();
            }
            cursor.continue();
          }
        };

        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (err) {
      console.warn('ConversationDb init warning:', err);
    }
  }

  // --------------------------------------------------------------------------
  // Message Operations
  // --------------------------------------------------------------------------

  public async saveMessage(message: StoredMessage): Promise<void> {
    const db = await this.getDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction([STORES.MESSAGES, STORES.CONVERSATIONS], 'readwrite');
      const msgStore = tx.objectStore(STORES.MESSAGES);
      const convStore = tx.objectStore(STORES.CONVERSATIONS);

      msgStore.put(message);

      const convReq = convStore.get(message.conversationId);
      convReq.onsuccess = () => {
        const conv = convReq.result as StoredConversation | undefined;
        if (conv) {
          conv.lastMessageText = message.attachment
            ? `Photo: ${message.text || message.attachment.filename}`
            : message.text;
          conv.lastTimestamp = message.timestamp;
          if (!message.isOutgoing) {
            conv.unreadCount = (conv.unreadCount || 0) + 1;
          }
          convStore.put(conv);
        }
      };

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  public async getMessageById(messageId: string): Promise<StoredMessage | undefined> {
    const db = await this.getDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.MESSAGES, 'readonly');
      const req = tx.objectStore(STORES.MESSAGES).get(messageId);
      req.onsuccess = () => resolve(req.result as StoredMessage | undefined);
      req.onerror = () => reject(req.error);
    });
  }

  public async getMessages(conversationId: string): Promise<StoredMessage[]> {
    const db = await this.getDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.MESSAGES, 'readonly');
      const store = tx.objectStore(STORES.MESSAGES);
      const index = store.index('conversationId');
      const request = index.getAll(IDBKeyRange.only(conversationId));

      request.onsuccess = () => {
        const list = (request.result as StoredMessage[]) || [];
        list.sort((a, b) => a.sequenceNumber - b.sequenceNumber || a.id.localeCompare(b.id));
        resolve(list);
      };

      request.onerror = () => reject(request.error);
    });
  }

  public async updateMessageStatus(
    messageId: string,
    status: MessageDeliveryStatus,
    ackTimestamp?: string
  ): Promise<void> {
    const db = await this.getDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction([STORES.MESSAGES, STORES.OUTBOX], 'readwrite');
      const msgStore = tx.objectStore(STORES.MESSAGES);
      const outboxStore = tx.objectStore(STORES.OUTBOX);

      const getReq = msgStore.get(messageId);
      getReq.onsuccess = () => {
        const msg = getReq.result as StoredMessage | undefined;
        if (msg) {
          msg.deliveryStatus = status;
          if (ackTimestamp) {
            msg.ackReceivedAt = ackTimestamp;
          }
          if (status === 'failed') {
            msg.retryCount = (msg.retryCount || 0) + 1;
          }
          msgStore.put(msg);

          if (status === 'delivered') {
            outboxStore.delete(messageId);
          }
        }
      };

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  // --------------------------------------------------------------------------
  // Outbox Queue (Offline Resilience)
  // --------------------------------------------------------------------------

  public async enqueueOutbox(message: StoredMessage): Promise<void> {
    const db = await this.getDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.OUTBOX, 'readwrite');
      tx.objectStore(STORES.OUTBOX).put(message);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  public async getOutboxQueue(): Promise<StoredMessage[]> {
    const db = await this.getDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.OUTBOX, 'readonly');
      const request = tx.objectStore(STORES.OUTBOX).getAll();
      request.onsuccess = () => resolve((request.result as StoredMessage[]) || []);
      request.onerror = () => reject(request.error);
    });
  }

  public async removeFromOutbox(messageId: string): Promise<void> {
    const db = await this.getDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.OUTBOX, 'readwrite');
      tx.objectStore(STORES.OUTBOX).delete(messageId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  // --------------------------------------------------------------------------
  // Conversation Operations
  // --------------------------------------------------------------------------

  public async getConversations(): Promise<StoredConversation[]> {
    const db = await this.getDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.CONVERSATIONS, 'readonly');
      const request = tx.objectStore(STORES.CONVERSATIONS).getAll();
      request.onsuccess = () => {
        const list = (request.result as StoredConversation[]) || [];
        list.sort((a, b) => (b.lastSyncTimestamp || '').localeCompare(a.lastSyncTimestamp || ''));
        resolve(list);
      };
      request.onerror = () => reject(request.error);
    });
  }

  public async saveConversation(conversation: StoredConversation): Promise<void> {
    const db = await this.getDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.CONVERSATIONS, 'readwrite');
      tx.objectStore(STORES.CONVERSATIONS).put(conversation);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  public async ensureConversationForPeer(peer: PeerDeviceRecord): Promise<StoredConversation> {
    const convId = `peer:${peer.id}`;
    const existing = await this.getConversations();
    const match = existing.find((c) => c.id === convId);
    const updated: StoredConversation = match
      ? {
          ...match,
          peerName: peer.name,
          connectionState: peer.connectionState,
          peerFingerprint: peer.fingerprint ?? match.peerFingerprint,
          encryptedSessionReady: peer.encryptedSessionReady,
          lastSyncTimestamp: new Date().toISOString(),
        }
      : {
          id: convId,
          peerDeviceId: peer.id,
          peerName: peer.name,
          peerRole: peer.isVerifiedAnnouncement ? 'Verified Peer' : 'Discovered Peer',
          lastMessageText: '',
          lastTimestamp: '',
          unreadCount: 0,
          connectionState: peer.connectionState,
          lastSyncTimestamp: new Date().toISOString(),
          peerFingerprint: peer.fingerprint,
          encryptedSessionReady: peer.encryptedSessionReady,
        };
    await this.saveConversation(updated);
    return updated;
  }

  public async markConversationRead(conversationId: string): Promise<void> {
    const db = await this.getDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.CONVERSATIONS, 'readwrite');
      const store = tx.objectStore(STORES.CONVERSATIONS);
      const req = store.get(conversationId);
      req.onsuccess = () => {
        const conv = req.result as StoredConversation | undefined;
        if (conv) {
          conv.unreadCount = 0;
          store.put(conv);
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  public async clearConversationMessages(conversationId: string): Promise<void> {
    const db = await this.getDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction([STORES.MESSAGES, STORES.OUTBOX, STORES.CONVERSATIONS], 'readwrite');
      const msgStore = tx.objectStore(STORES.MESSAGES);
      const outboxStore = tx.objectStore(STORES.OUTBOX);
      const convStore = tx.objectStore(STORES.CONVERSATIONS);

      const index = msgStore.index('conversationId');
      const req = index.openCursor(IDBKeyRange.only(conversationId));

      req.onsuccess = (event) => {
        const cursor = (event.target as IDBRequest<IDBCursorWithValue>).result;
        if (cursor) {
          const msg = cursor.value as StoredMessage;
          outboxStore.delete(msg.id);
          cursor.delete();
          cursor.continue();
        }
      };

      const convReq = convStore.get(conversationId);
      convReq.onsuccess = () => {
        const conv = convReq.result as StoredConversation | undefined;
        if (conv) {
          conv.lastMessageText = '';
          conv.unreadCount = 0;
          convStore.put(conv);
        }
      };

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  // --------------------------------------------------------------------------
  // Peer Devices (Only real discovered native peers)
  // --------------------------------------------------------------------------

  public async getPeers(): Promise<PeerDeviceRecord[]> {
    const db = await this.getDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.PEERS, 'readonly');
      const request = tx.objectStore(STORES.PEERS).getAll();
      request.onsuccess = () => resolve((request.result as PeerDeviceRecord[]) || []);
      request.onerror = () => reject(request.error);
    });
  }

  public async savePeer(peer: PeerDeviceRecord): Promise<void> {
    const db = await this.getDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.PEERS, 'readwrite');
      tx.objectStore(STORES.PEERS).put(peer);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  public async clearPeers(): Promise<void> {
    const db = await this.getDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.PEERS, 'readwrite');
      tx.objectStore(STORES.PEERS).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  public async clearAllData(): Promise<void> {
    const db = await this.getDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(
        [STORES.MESSAGES, STORES.OUTBOX, STORES.CONVERSATIONS, STORES.PEERS],
        'readwrite'
      );
      tx.objectStore(STORES.MESSAGES).clear();
      tx.objectStore(STORES.OUTBOX).clear();
      tx.objectStore(STORES.CONVERSATIONS).clear();
      tx.objectStore(STORES.PEERS).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }
}

export const conversationDb = new ConversationDb();
