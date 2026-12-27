/**
 * THE ALERTER — Real Offline Bluetooth Messaging Engine
 *
 * Orchestrates genuine device-to-device offline messaging via native Android BLE
 * (dedicated THE ALERTER service UUID + Noise X25519/ChaCha20-Poly1305 encryption).
 *
 * Zero simulated devices, zero mock replies, zero fake acknowledgements,
 * zero fabricated delivery statuses.
 */

import {
  StoredMessage,
  PeerDeviceRecord,
  NativeBluetoothStatus,
  BleMessageAck,
} from '../types/messaging';
import { conversationDb } from './conversationDb';
import { NativeBluetoothBridgeAdapter, BLE_CONFIG } from './bluetoothTransport';

export type OnEngineEventCallback = () => void;

const AUTO_CONNECT_PREF_KEY = 'alerter_bt_auto_connect';
const MAX_SEEN_IDS = 5000;

class OfflineMessagingEngine {
  private nativeBridge = new NativeBluetoothBridgeAdapter();
  private status: NativeBluetoothStatus = {
    supported: false,
    enabled: false,
    permissionsGranted: false,
    missingPermissions: [],
    scanning: false,
    serviceActive: false,
    connectedPeerCount: 0,
    state: 'unsupported',
    error: 'Real offline Bluetooth communication requires the installed Android application.',
  };
  private statusNote: string =
    'Real offline Bluetooth communication requires the installed Android application.';
  private livePeers: PeerDeviceRecord[] = [];
  private previouslyConnectedPeerIds = new Set<string>();
  private seenMessageIds = new Set<string>();
  private seenOrder: string[] = [];
  private pendingAckTimers = new Map<string, number>();
  private isDrainingOutbox = false;
  private initialized = false;
  private listeners = new Set<OnEngineEventCallback>();

  private autoConnectEnabled: boolean = (() => {
    try {
      if (typeof window === 'undefined') return true;
      const saved = window.localStorage.getItem(AUTO_CONNECT_PREF_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  })();

  public subscribe(cb: OnEngineEventCallback): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  private notifyListeners(): void {
    for (const cb of this.listeners) {
      try {
        cb();
      } catch (err) {
        console.error('Messaging listener error:', err);
      }
    }
  }

  public isNativeAndroidAvailable(): boolean {
    return this.nativeBridge.isAvailable();
  }

  public getAutoConnect(): boolean {
    return this.autoConnectEnabled;
  }

  public setAutoConnect(enabled: boolean): void {
    this.autoConnectEnabled = enabled;
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(AUTO_CONNECT_PREF_KEY, String(enabled));
      }
    } catch {
      // ignore storage errors
    }
    this.notifyListeners();
  }

  public getBluetoothStatus(): NativeBluetoothStatus {
    return this.status;
  }

  public getStatusNote(): string {
    return this.statusNote;
  }

  public getLivePeers(): PeerDeviceRecord[] {
    return this.livePeers;
  }

  public getDisplayStatusLabel(): string {
    if (!this.nativeBridge.isAvailable()) {
      return 'Android App Required';
    }
    switch (this.status.state) {
      case 'unsupported':
        return 'Bluetooth Not Supported';
      case 'permission_required':
        return 'Permission Required';
      case 'bluetooth_disabled':
        return 'Bluetooth Disabled';
      case 'searching':
        return 'Searching for Nearby Devices';
      case 'connecting':
        return 'Connecting';
      case 'connected':
        return 'Connected';
      case 'connection_lost':
        return 'Connection Lost';
      case 'reconnecting':
        return 'Reconnecting';
      case 'ready':
        return 'Ready';
      case 'error':
        return 'Bluetooth Error';
      default:
        return 'Idle';
    }
  }

  public async init(): Promise<void> {
    await conversationDb.init();

    if (!this.initialized) {
      this.initialized = true;
      this.nativeBridge.registerCallbacks({
        onStatusChanged: (nextStatus) => this.handleNativeStatusChanged(nextStatus),
        onPermissionResult: (granted, missing) => {
          if (!granted && missing.length > 0) {
            this.statusNote = 'Bluetooth permissions are required to discover nearby THE ALERTER devices.';
          }
          this.refreshFromNative();
        },
        onPeersUpdated: (peers) => this.handlePeersUpdated(peers),
        onIncomingMessage: (msg) => this.handleIncomingNativeMessage(msg),
        onDeliveryAck: (ack) => this.handleDeliveryAck(ack),
      });
    }

    if (!this.nativeBridge.isAvailable()) {
      this.livePeers = [];
      this.status = this.nativeBridge.getStatus();
      this.statusNote = 'Real offline Bluetooth communication requires the installed Android application.';
      await conversationDb.clearPeers();
      this.notifyListeners();
      return;
    }

    // Read real hardware Bluetooth state and start safe discovery automatically if ready
    this.refreshFromNative();
    if (this.status.supported && this.status.permissionsGranted && this.status.enabled) {
      this.startDiscovery();
    } else if (this.status.supported && !this.status.permissionsGranted) {
      this.statusNote = 'Grant Bluetooth permissions to discover nearby THE ALERTER devices.';
      this.notifyListeners();
    } else if (this.status.supported && !this.status.enabled) {
      this.statusNote = 'Turn on Bluetooth to discover nearby THE ALERTER devices.';
      this.notifyListeners();
    }
  }

  public refreshFromNative(): void {
    if (!this.nativeBridge.isAvailable()) return;
    const next = this.nativeBridge.getStatus();
    this.handleNativeStatusChanged(next);
    const peers = this.nativeBridge.getDiscoveredPeers();
    void this.handlePeersUpdated(peers);
  }

  private handleNativeStatusChanged(next: NativeBluetoothStatus): void {
    const wasConnected = this.status.connectedPeerCount > 0;
    this.status = next;

    if (!next.supported) {
      this.statusNote = 'Bluetooth Low Energy is not supported on this device.';
      this.livePeers = [];
    } else if (!next.permissionsGranted) {
      this.statusNote = 'Bluetooth and Nearby Devices permissions are required.';
    } else if (!next.enabled) {
      this.statusNote = 'Bluetooth is disabled. Enable Bluetooth to search for nearby THE ALERTER devices.';
      if (wasConnected) {
        this.status = { ...next, state: 'bluetooth_disabled' };
      }
      this.livePeers = [];
    } else if (next.connectedPeerCount > 0) {
      this.statusNote = `${next.connectedPeerCount} verified THE ALERTER ${
        next.connectedPeerCount === 1 ? 'device' : 'devices'
      } connected.`;
    } else if (wasConnected && next.connectedPeerCount === 0) {
      this.status = { ...next, state: 'connection_lost' };
      this.statusNote = 'Connection lost. Waiting for peer to come back into range.';
    } else if (next.scanning) {
      this.statusNote = 'Scanning for nearby THE ALERTER devices…';
    } else {
      this.statusNote = next.error || 'Tap Scan to search for nearby THE ALERTER devices.';
    }

    this.notifyListeners();
  }

  private async handlePeersUpdated(peers: PeerDeviceRecord[]): Promise<void> {
    const prevIds = new Set(this.livePeers.map((p) => p.id));
    const prevConnectedIds = new Set(
      this.livePeers.filter((p) => p.connectionState === 'connected').map((p) => p.id)
    );

    this.livePeers = peers;

    // Persist ONLY real discovered native peers in local store for thread display
    await conversationDb.clearPeers();
    for (const peer of peers) {
      await conversationDb.savePeer(peer);
      await conversationDb.ensureConversationForPeer(peer);

      if (peer.connectionState === 'connected' && peer.encryptedSessionReady) {
        this.previouslyConnectedPeerIds.add(peer.id);
        if (!prevConnectedIds.has(peer.id)) {
          // Real encrypted session established — drain any queued messages for this peer
          void this.drainOutboxForPeer(peer.id);
        }
      } else if (
        this.autoConnectEnabled &&
        peer.connectionState === 'found' &&
        (this.previouslyConnectedPeerIds.has(peer.id) || !prevIds.has(peer.id))
      ) {
        // Auto-initiate Noise handshake with verified eligible nearby peer
        this.nativeBridge.connectToPeer(peer.id);
      }
    }

    // Track if a previously connected peer disappeared
    const nowConnectedIds = new Set(
      peers.filter((p) => p.connectionState === 'connected').map((p) => p.id)
    );
    if (prevConnectedIds.size > 0 && nowConnectedIds.size === 0 && this.status.enabled) {
      this.status = { ...this.status, state: 'connection_lost', connectedPeerCount: 0 };
      this.statusNote = 'Connection lost. Will reconnect when device is back in range.';
    } else if (nowConnectedIds.size > 0) {
      this.status = {
        ...this.status,
        state: 'connected',
        connectedPeerCount: nowConnectedIds.size,
      };
      this.statusNote = `${nowConnectedIds.size} THE ALERTER ${
        nowConnectedIds.size === 1 ? 'device' : 'devices'
      } connected.`;
    }

    this.notifyListeners();
  }

  public requestPermissions(): boolean {
    if (!this.nativeBridge.isAvailable()) return false;
    return this.nativeBridge.requestPermissions();
  }

  public requestEnableBluetooth(): boolean {
    if (!this.nativeBridge.isAvailable()) return false;
    return this.nativeBridge.requestEnableBluetooth();
  }

  public startDiscovery(): { ok: boolean; error?: string } {
    if (!this.nativeBridge.isAvailable()) {
      this.statusNote = 'Real offline Bluetooth communication requires the installed Android application.';
      this.notifyListeners();
      return { ok: false, error: this.statusNote };
    }

    const res = this.nativeBridge.startDiscovery();
    if (!res.ok) {
      if (res.state === 'permission_required') {
        this.status = { ...this.status, state: 'permission_required', permissionsGranted: false };
      } else if (res.state === 'bluetooth_disabled') {
        this.status = { ...this.status, state: 'bluetooth_disabled', enabled: false };
      } else if (res.state === 'unsupported') {
        this.status = { ...this.status, state: 'unsupported', supported: false };
      }
      this.statusNote = res.error || 'Unable to start Bluetooth discovery.';
      this.notifyListeners();
      return { ok: false, error: this.statusNote };
    }

    if (res.status) {
      this.status = res.status;
    } else {
      this.status = { ...this.status, scanning: true, serviceActive: true, state: 'searching' };
    }
    this.statusNote = 'Scanning for nearby THE ALERTER devices…';
    this.notifyListeners();
    return { ok: true };
  }

  public stopDiscovery(): void {
    if (!this.nativeBridge.isAvailable()) return;
    this.nativeBridge.stopDiscovery();
    this.status = { ...this.status, scanning: false, serviceActive: false, state: 'idle' };
    this.statusNote = 'Discovery stopped.';
    this.notifyListeners();
  }

  public connectToPeer(peerId: string): { ok: boolean; error?: string } {
    if (!this.nativeBridge.isAvailable()) {
      return {
        ok: false,
        error: 'Real offline Bluetooth communication requires the installed Android application.',
      };
    }
    const res = this.nativeBridge.connectToPeer(peerId);
    if (res.ok && res.state === 'connecting') {
      this.livePeers = this.livePeers.map((p) =>
        p.id === peerId ? { ...p, connectionState: 'connecting' } : p
      );
      this.statusNote = 'Establishing encrypted session…';
      this.notifyListeners();
    } else if (!res.ok) {
      this.statusNote = res.error || 'Unable to connect to peer.';
      this.notifyListeners();
    }
    return res;
  }

  public openNativeAppScreen(): boolean {
    return this.nativeBridge.openNativeMeshScreen();
  }

  // --------------------------------------------------------------------------
  // Real Encrypted Two-Way Messaging (Zero Mock Replies / Zero Fake ACKs)
  // --------------------------------------------------------------------------

  private markSeen(id: string): boolean {
    if (this.seenMessageIds.has(id)) return false;
    this.seenMessageIds.add(id);
    this.seenOrder.push(id);
    if (this.seenOrder.length > MAX_SEEN_IDS) {
      const oldest = this.seenOrder.shift();
      if (oldest) this.seenMessageIds.delete(oldest);
    }
    return true;
  }

  public async sendMessage(
    conversationId: string,
    recipientPeerId: string,
    recipientName: string,
    text: string
  ): Promise<StoredMessage> {
    const trimmed = text.trim();
    if (!trimmed) {
      throw new Error('Cannot send an empty message.');
    }
    if (trimmed.length > BLE_CONFIG.MAX_MESSAGE_LENGTH) {
      throw new Error(`Message exceeds ${BLE_CONFIG.MAX_MESSAGE_LENGTH} character limit.`);
    }

    const msgId = `m_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    const nowIso = new Date().toISOString();

    const message: StoredMessage = {
      id: msgId,
      conversationId,
      senderId: this.status.myPeerId || 'local',
      senderName: 'You',
      recipientId: recipientPeerId,
      recipientName,
      text: trimmed,
      timestamp: nowIso,
      isOutgoing: true,
      deliveryStatus: 'queued',
      retryCount: 0,
      sequenceNumber: Date.now(),
      encrypted: true,
    };

    // Always persist locally first so offline messages are never lost
    await conversationDb.saveMessage(message);
    await conversationDb.enqueueOutbox(message);
    this.notifyListeners();

    await this.dispatchNativeMessage(message);
    return message;
  }

  private async dispatchNativeMessage(message: StoredMessage): Promise<void> {
    if (!this.nativeBridge.isAvailable() || !this.status.enabled || !this.status.permissionsGranted) {
      await conversationDb.updateMessageStatus(message.id, 'queued');
      this.notifyListeners();
      return;
    }

    const result = this.nativeBridge.sendEncryptedMessage(
      message.recipientId,
      message.text,
      message.id
    );

    if (result.ok && result.status === 'sending') {
      await conversationDb.updateMessageStatus(message.id, 'sending');
      this.notifyListeners();

      // Wait for real native BLE ACK from the recipient phone — never fake delivery
      const existingTimer = this.pendingAckTimers.get(message.id);
      if (existingTimer) clearTimeout(existingTimer);
      const timer = window.setTimeout(() => {
        void this.handleAckTimeout(message.id);
      }, BLE_CONFIG.ACK_TIMEOUT_MS);
      this.pendingAckTimers.set(message.id, timer);
    } else if (result.status === 'handshake_pending') {
      await conversationDb.updateMessageStatus(message.id, 'queued');
      this.statusNote = 'Establishing encrypted session. Message queued until connected.';
      this.notifyListeners();
    } else {
      await conversationDb.updateMessageStatus(message.id, 'failed');
      this.notifyListeners();
    }
  }

  private async handleAckTimeout(messageId: string): Promise<void> {
    this.pendingAckTimers.delete(messageId);
    const msg = await conversationDb.getMessageById(messageId);
    if (!msg || msg.deliveryStatus === 'delivered') return;

    await conversationDb.updateMessageStatus(messageId, 'failed');
    this.notifyListeners();
  }

  private async handleDeliveryAck(ack: BleMessageAck): Promise<void> {
    const timer = this.pendingAckTimers.get(ack.msgId);
    if (timer) {
      clearTimeout(timer);
      this.pendingAckTimers.delete(ack.msgId);
    }
    await conversationDb.updateMessageStatus(
      ack.msgId,
      'delivered',
      ack.receivedAt || new Date().toISOString()
    );
    await conversationDb.removeFromOutbox(ack.msgId);
    this.notifyListeners();
  }

  private async handleIncomingNativeMessage(inMsg: {
    senderId: string;
    senderName: string;
    text: string;
    timestampMs: number;
    messageId: string;
    isEncrypted: boolean;
  }): Promise<void> {
    // Replay & duplicate suppression
    if (!this.markSeen(inMsg.messageId)) return;

    const convId = `peer:${inMsg.senderId}`;
    const existingPeer = this.livePeers.find((p) => p.id === inMsg.senderId);
    await conversationDb.ensureConversationForPeer(
      existingPeer || {
        id: inMsg.senderId,
        name: inMsg.senderName,
        lastSeen: new Date(inMsg.timestampMs).toISOString(),
        connectionState: 'connected',
        encryptedSessionReady: inMsg.isEncrypted,
        trusted: inMsg.isEncrypted,
      }
    );

    const stored: StoredMessage = {
      id: inMsg.messageId,
      conversationId: convId,
      senderId: inMsg.senderId,
      senderName: inMsg.senderName,
      recipientId: this.status.myPeerId || 'local',
      recipientName: 'You',
      text: inMsg.text,
      timestamp: new Date(inMsg.timestampMs).toISOString(),
      isOutgoing: false,
      deliveryStatus: 'delivered',
      retryCount: 0,
      sequenceNumber: inMsg.timestampMs,
      encrypted: inMsg.isEncrypted,
    };

    await conversationDb.saveMessage(stored);
    this.notifyListeners();
  }

  public async retryMessage(messageId: string): Promise<void> {
    const msg = await conversationDb.getMessageById(messageId);
    if (!msg) return;
    await conversationDb.enqueueOutbox(msg);
    await this.dispatchNativeMessage(msg);
  }

  public async drainOutboxForPeer(peerId: string): Promise<void> {
    if (this.isDrainingOutbox || !this.nativeBridge.isAvailable()) return;
    this.isDrainingOutbox = true;
    try {
      const queue = await conversationDb.getOutboxQueue();
      const forPeer = queue
        .filter((m) => m.recipientId === peerId && m.deliveryStatus !== 'delivered')
        .sort((a, b) => a.sequenceNumber - b.sequenceNumber);
      for (const msg of forPeer) {
        await this.dispatchNativeMessage(msg);
        await new Promise((r) => setTimeout(r, 120));
      }
    } finally {
      this.isDrainingOutbox = false;
    }
  }
}

export const offlineMessagingEngine = new OfflineMessagingEngine();
