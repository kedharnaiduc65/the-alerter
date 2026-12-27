/**
 * THE ALERTER — Bluetooth Transport & Native Bridge Protocol Validation
 *
 * Dedicated BLE Service UUID (matches Android AppConstants.Mesh.Gatt.SERVICE_UUID):
 * - Service UUID:        f47b5e2d-4a9e-4c5a-9b3f-8e1d2c3a4b5c
 * - Characteristic UUID: a1b2c3d4-e5f6-4a5b-8c9d-0e1f2a3b4c5d
 *
 * Real offline Bluetooth communication runs through the native Android Kotlin
 * BluetoothMeshService (GATT client/server + Noise X25519/ChaCha20-Poly1305)
 * exposed on `window.AlerterNative`. No simulated devices or browser loopbacks.
 */

import {
  BlePacketHeader,
  BleMessageAck,
  NativeBluetoothStatus,
  PeerDeviceRecord,
  PhotoAttachment,
} from '../types/messaging';

export const BLE_CONFIG = {
  SERVICE_UUID: 'f47b5e2d-4a9e-4c5a-9b3f-8e1d2c3a4b5c',
  CHAR_UUID: 'a1b2c3d4-e5f6-4a5b-8c9d-0e1f2a3b4c5d',
  PROTOCOL_MAGIC: 0xBC,
  DEFAULT_CHUNK_SIZE: 64,
  IMAGE_CHUNK_SIZE: 384,
  MAX_TTL_HOPS: 7,
  MAX_RETRIES: 3,
  ACK_TIMEOUT_MS: 8000,
  DISCOVERY_TIMEOUT_MS: 60000,
  MAX_MESSAGE_LENGTH: 2000,
};

export interface TransportPacket {
  header: BlePacketHeader;
  dataBase64: string;
}

const MAX_TEXT_CHUNKS = 256;
const MAX_IMAGE_CHUNKS = 1024;
const MAX_ACTIVE_BUFFERS = 64;
const MAX_CHUNK_BASE64_CHARS = 2048;
const MAX_SEEN_REPLAY_IDS = 1024;
const VALID_PACKET_TYPES = new Set(['MSG_CHUNK', 'IMG_CHUNK']);
const BASE64_REGEX = /^[A-Za-z0-9+/=]*$/;
const PEER_ID_REGEX = /^[a-fA-F0-9]{4,64}$/;
const MESSAGE_ID_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;

/**
 * Adler-32 Checksum for payload integrity validation
 */
export function computeAdler32(data: Uint8Array): number {
  const MOD_ADLER = 65521;
  let a = 1;
  let b = 0;
  for (let i = 0; i < data.length; i++) {
    a = (a + data[i]) % MOD_ADLER;
    b = (b + a) % MOD_ADLER;
  }
  return (b << 16) | a;
}

/**
 * Fragments a UTF-8 text string into binary chunks adhering to BLE ATT MTU constraints
 */
export function fragmentMessage(
  msgId: string,
  text: string,
  chunkSize: number = BLE_CONFIG.DEFAULT_CHUNK_SIZE
): TransportPacket[] {
  const encoder = new TextEncoder();
  const fullBytes = encoder.encode(text);
  const totalLength = fullBytes.length;
  const checksum = computeAdler32(fullBytes);

  const totalChunks = Math.max(1, Math.ceil(totalLength / chunkSize));
  const packets: TransportPacket[] = [];

  for (let seq = 0; seq < totalChunks; seq++) {
    const start = seq * chunkSize;
    const end = Math.min(start + chunkSize, totalLength);
    const slice = fullBytes.slice(start, end);

    let binary = '';
    for (let i = 0; i < slice.byteLength; i++) {
      binary += String.fromCharCode(slice[i]);
    }
    const dataBase64 = btoa(binary);

    packets.push({
      header: {
        type: 'MSG_CHUNK',
        msgId: msgId.slice(0, 8),
        seq,
        total: totalChunks,
        checksum,
      },
      dataBase64,
    });
  }

  return packets;
}

/**
 * Fragments a PhotoAttachment into binary base64 chunks
 */
export function fragmentAttachment(
  msgId: string,
  attachment: PhotoAttachment,
  chunkSize: number = BLE_CONFIG.IMAGE_CHUNK_SIZE
): TransportPacket[] {
  const base64Data = attachment.dataUrl.includes(',')
    ? attachment.dataUrl.split(',')[1]
    : attachment.dataUrl;

  const totalLength = base64Data.length;
  const totalChunks = Math.max(1, Math.ceil(totalLength / chunkSize));
  const packets: TransportPacket[] = [];

  for (let seq = 0; seq < totalChunks; seq++) {
    const start = seq * chunkSize;
    const end = Math.min(start + chunkSize, totalLength);
    const slice = base64Data.slice(start, end);

    packets.push({
      header: {
        type: 'IMG_CHUNK',
        msgId: msgId.slice(0, 8),
        attachmentId: attachment.id,
        seq,
        total: totalChunks,
        checksum: attachment.checksum || 0,
      },
      dataBase64: slice,
    });
  }

  return packets;
}

interface ReassemblyBuffer {
  msgId: string;
  totalChunks: number;
  expectedChecksum: number;
  chunks: Map<number, Uint8Array>;
  firstChunkReceivedAt: number;
  senderId: string;
  senderName: string;
  recipientId: string;
}

interface ImageReassemblyBuffer {
  msgId: string;
  attachmentId: string;
  totalChunks: number;
  expectedChecksum: number;
  chunks: Map<number, string>;
  firstChunkReceivedAt: number;
  senderId: string;
  senderName: string;
  recipientId: string;
}

/**
 * Validates untrusted incoming mesh packets before reassembly or allocation.
 * Protects against malformed headers, oversized payloads, and non-base64 data.
 */
export function validateTransportPacket(raw: unknown): raw is TransportPacket {
  if (!raw || typeof raw !== 'object') return false;
  const pkt = raw as Record<string, any>;
  if (!pkt.header || typeof pkt.header !== 'object') return false;
  if (typeof pkt.dataBase64 !== 'string' || pkt.dataBase64.length > MAX_CHUNK_BASE64_CHARS) return false;
  if (!BASE64_REGEX.test(pkt.dataBase64)) return false;

  const h = pkt.header as Record<string, any>;
  if (!VALID_PACKET_TYPES.has(h.type)) return false;
  if (typeof h.msgId !== 'string' || h.msgId.length === 0 || h.msgId.length > 64) return false;
  if (!Number.isInteger(h.seq) || !Number.isInteger(h.total)) return false;
  const maxChunks = h.type === 'IMG_CHUNK' ? MAX_IMAGE_CHUNKS : MAX_TEXT_CHUNKS;
  if (h.total < 1 || h.total > maxChunks) return false;
  if (h.seq < 0 || h.seq >= h.total) return false;
  if (typeof h.checksum !== 'number' || !Number.isFinite(h.checksum) || h.checksum === 0) return false;
  if (h.attachmentId !== undefined && (typeof h.attachmentId !== 'string' || h.attachmentId.length > 96)) {
    return false;
  }
  return true;
}

/**
 * Validates a peer record arriving from the native Android Bluetooth bridge
 */
export function validateNativePeer(raw: unknown): PeerDeviceRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Record<string, any>;
  if (typeof p.id !== 'string' || !PEER_ID_REGEX.test(p.id)) return null;
  const name = typeof p.name === 'string' && p.name.trim().length > 0
    ? p.name.trim().slice(0, 64)
    : `Peer ${p.id.slice(0, 6)}`;
  const validStates = new Set([
    'found',
    'connecting',
    'connected',
    'disconnected',
    'connection_lost',
    'reconnecting',
    'error',
  ]);
  const connectionState = validStates.has(p.connectionState)
    ? (p.connectionState as PeerDeviceRecord['connectionState'])
    : 'found';
  const rssi = typeof p.rssi === 'number' && Number.isFinite(p.rssi) && p.rssi >= -127 && p.rssi <= 20
    ? Math.round(p.rssi)
    : null;
  const lastSeenMs = typeof p.lastSeen === 'number' && Number.isFinite(p.lastSeen)
    ? p.lastSeen
    : Date.now();
  return {
    id: p.id,
    name,
    role: p.isVerifiedAnnouncement ? 'Peer' : 'Peer',
    rssi,
    batteryPercent: null,
    lastSeen: new Date(lastSeenMs).toISOString(),
    connectionState,
    isConnected: Boolean(p.isConnected),
    isDirectConnection: Boolean(p.isDirectConnection),
    isVerifiedAnnouncement: Boolean(p.isVerifiedAnnouncement),
    encryptedSessionReady: Boolean(p.encryptedSessionReady),
    sessionState: typeof p.sessionState === 'string' ? p.sessionState.slice(0, 40) : undefined,
    trusted: Boolean(p.isVerifiedAnnouncement && p.encryptedSessionReady),
    fingerprint: typeof p.fingerprint === 'string' && p.fingerprint.length <= 128 ? p.fingerprint : undefined,
  };
}

/**
 * Validates an incoming message event from the native Android Bluetooth bridge
 */
export function validateNativeIncomingMessage(
  senderId: unknown,
  text: unknown,
  timestamp: unknown,
  senderName?: unknown,
  messageId?: unknown,
  isEncrypted?: unknown
): {
  senderId: string;
  senderName: string;
  text: string;
  timestampMs: number;
  messageId: string;
  isEncrypted: boolean;
} | null {
  if (typeof senderId !== 'string' || !PEER_ID_REGEX.test(senderId)) return null;
  if (typeof text !== 'string') return null;
  const trimmed = text.trim();
  if (trimmed.length === 0 || trimmed.length > BLE_CONFIG.MAX_MESSAGE_LENGTH) return null;
  const timestampMs =
    typeof timestamp === 'number' && Number.isFinite(timestamp) && timestamp > 0
      ? timestamp
      : Date.now();
  const cleanName =
    typeof senderName === 'string' && senderName.trim().length > 0
      ? senderName.trim().slice(0, 64)
      : `Peer ${senderId.slice(0, 6)}`;
  const cleanId =
    typeof messageId === 'string' && MESSAGE_ID_REGEX.test(messageId)
      ? messageId
      : `in-${senderId.slice(0, 8)}-${timestampMs}`;
  return {
    senderId,
    senderName: cleanName,
    text: trimmed,
    timestampMs,
    messageId: cleanId,
    isEncrypted: Boolean(isEncrypted),
  };
}

export class MessageReassembler {
  private buffers = new Map<string, ReassemblyBuffer>();
  private imageBuffers = new Map<string, ImageReassemblyBuffer>();
  private seenCompletedIds = new Set<string>();
  private seenOrder: string[] = [];
  private readonly TIMEOUT_MS = 60000;

  private markCompleted(id: string): boolean {
    if (this.seenCompletedIds.has(id)) return false;
    this.seenCompletedIds.add(id);
    this.seenOrder.push(id);
    if (this.seenOrder.length > MAX_SEEN_REPLAY_IDS) {
      const oldest = this.seenOrder.shift();
      if (oldest) this.seenCompletedIds.delete(oldest);
    }
    return true;
  }

  public addChunk(
    packet: TransportPacket,
    senderId: string = 'unknown',
    senderName: string = 'Peer',
    recipientId: string = 'local'
  ): {
    complete: boolean;
    text?: string;
    checksumValid?: boolean;
    attachment?: PhotoAttachment;
    rejectedReason?: string;
  } {
    if (!validateTransportPacket(packet)) {
      return { complete: false, rejectedReason: 'invalid_packet_schema' };
    }

    const { msgId, seq, total, checksum, type, attachmentId } = packet.header;
    const replayKey = `${type}:${attachmentId || msgId}`;
    if (this.seenCompletedIds.has(replayKey)) {
      return { complete: false, rejectedReason: 'replayed_packet' };
    }

    if (type === 'IMG_CHUNK') {
      const key = attachmentId || msgId;
      const now = Date.now();
      for (const [id, buf] of this.imageBuffers.entries()) {
        if (now - buf.firstChunkReceivedAt > this.TIMEOUT_MS) {
          this.imageBuffers.delete(id);
        }
      }

      let imgBuf = this.imageBuffers.get(key);
      if (!imgBuf) {
        if (this.imageBuffers.size >= MAX_ACTIVE_BUFFERS) {
          return { complete: false, rejectedReason: 'buffer_limit_exceeded' };
        }
        imgBuf = {
          msgId,
          attachmentId: attachmentId || `att-${msgId}`,
          totalChunks: total,
          expectedChecksum: checksum,
          chunks: new Map(),
          firstChunkReceivedAt: now,
          senderId,
          senderName,
          recipientId,
        };
        this.imageBuffers.set(key, imgBuf);
      } else if (imgBuf.totalChunks !== total || imgBuf.expectedChecksum !== checksum) {
        return { complete: false, rejectedReason: 'inconsistent_chunk_header' };
      }

      imgBuf.chunks.set(seq, packet.dataBase64);

      if (imgBuf.chunks.size === imgBuf.totalChunks) {
        const parts: string[] = [];
        for (let i = 0; i < imgBuf.totalChunks; i++) {
          const slice = imgBuf.chunks.get(i);
          if (slice === undefined) return { complete: false };
          parts.push(slice);
        }

        const combinedBase64 = parts.join('');
        this.imageBuffers.delete(key);

        try {
          const binary = atob(combinedBase64);
          const bytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
          }

          const isValidJpeg =
            bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
          if (!isValidJpeg) {
            return { complete: true, checksumValid: false, rejectedReason: 'invalid_image_signature' };
          }

          const actualChecksum = computeAdler32(bytes);
          if (actualChecksum !== imgBuf.expectedChecksum) {
            return { complete: true, checksumValid: false, rejectedReason: 'checksum_mismatch' };
          }

          this.markCompleted(replayKey);

          const dataUrl = `data:image/jpeg;base64,${combinedBase64}`;
          const attachment: PhotoAttachment = {
            id: imgBuf.attachmentId,
            filename: `received_photo_${Date.now()}.jpg`,
            mimeType: 'image/jpeg',
            sizeBytes: bytes.length,
            dataUrl,
            transferProgress: 100,
            status: 'completed',
            checksum: actualChecksum,
          };

          return {
            complete: true,
            text: 'Photo received',
            checksumValid: true,
            attachment,
          };
        } catch {
          return { complete: true, checksumValid: false, rejectedReason: 'decode_error' };
        }
      }
      return { complete: false };
    }

    const now = Date.now();
    for (const [id, buf] of this.buffers.entries()) {
      if (now - buf.firstChunkReceivedAt > this.TIMEOUT_MS) {
        this.buffers.delete(id);
      }
    }

    let buffer = this.buffers.get(msgId);
    if (!buffer) {
      if (this.buffers.size >= MAX_ACTIVE_BUFFERS) {
        return { complete: false, rejectedReason: 'buffer_limit_exceeded' };
      }
      buffer = {
        msgId,
        totalChunks: total,
        expectedChecksum: checksum,
        chunks: new Map(),
        firstChunkReceivedAt: now,
        senderId,
        senderName,
        recipientId,
      };
      this.buffers.set(msgId, buffer);
    } else if (buffer.totalChunks !== total || buffer.expectedChecksum !== checksum) {
      return { complete: false, rejectedReason: 'inconsistent_chunk_header' };
    }

    const binary = atob(packet.dataBase64);
    const slice = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      slice[i] = binary.charCodeAt(i);
    }
    buffer.chunks.set(seq, slice);

    if (buffer.chunks.size === buffer.totalChunks) {
      let totalBytes = 0;
      for (let i = 0; i < buffer.totalChunks; i++) {
        const c = buffer.chunks.get(i);
        if (!c) return { complete: false };
        totalBytes += c.length;
      }

      const combined = new Uint8Array(totalBytes);
      let offset = 0;
      for (let i = 0; i < buffer.totalChunks; i++) {
        const c = buffer.chunks.get(i)!;
        combined.set(c, offset);
        offset += c.length;
      }

      const actualChecksum = computeAdler32(combined);
      this.buffers.delete(msgId);

      if (actualChecksum !== buffer.expectedChecksum) {
        return { complete: true, checksumValid: false, rejectedReason: 'checksum_mismatch' };
      }

      this.markCompleted(replayKey);
      const decoder = new TextDecoder('utf-8');
      return {
        complete: true,
        text: decoder.decode(combined),
        checksumValid: true,
      };
    }

    return { complete: false };
  }
}

export interface NativeBridgeCallbacks {
  onStatusChanged: (status: NativeBluetoothStatus) => void;
  onPermissionResult: (granted: boolean, missingPermissions: string[]) => void;
  onPeersUpdated: (peers: PeerDeviceRecord[]) => void;
  onIncomingMessage: (msg: {
    senderId: string;
    senderName: string;
    text: string;
    timestampMs: number;
    messageId: string;
    isEncrypted: boolean;
  }) => void;
  onDeliveryAck: (ack: BleMessageAck & { recipientPeerId?: string }) => void;
}

/**
 * Real Native Android Bluetooth Bridge Adapter.
 * Directly delegates to Kotlin `window.AlerterNative`. Never fakes connections or peers.
 */
export class NativeBluetoothBridgeAdapter {
  private getBridge(): any | null {
    if (typeof window === 'undefined') return null;
    const bridge = (window as any).AlerterNative;
    if (!bridge || typeof bridge.getBluetoothStatus !== 'function') return null;
    return bridge;
  }

  public isAvailable(): boolean {
    return this.getBridge() !== null;
  }

  public registerCallbacks(callbacks: NativeBridgeCallbacks): void {
    if (typeof window === 'undefined') return;

    (window as any).onNativeBluetoothStateChanged = (raw: any) => {
      const parsed = this.parseStatus(raw);
      if (parsed) callbacks.onStatusChanged(parsed);
    };

    (window as any).onNativeBluetoothPermissionResult = (raw: any) => {
      const granted = Boolean(raw?.granted);
      const missing = Array.isArray(raw?.missingPermissions)
        ? raw.missingPermissions.filter((x: unknown) => typeof x === 'string')
        : [];
      callbacks.onPermissionResult(granted, missing);
    };

    (window as any).onNativePeersUpdated = (rawPeers: unknown) => {
      if (!Array.isArray(rawPeers)) return;
      const valid: PeerDeviceRecord[] = [];
      const seen = new Set<string>();
      for (const item of rawPeers) {
        const peer = validateNativePeer(item);
        if (peer && !seen.has(peer.id)) {
          seen.add(peer.id);
          valid.push(peer);
        }
      }
      callbacks.onPeersUpdated(valid);
    };

    (window as any).onNativeMeshMessage = (
      senderId: unknown,
      text: unknown,
      timestamp: unknown,
      senderName?: unknown,
      messageId?: unknown,
      isEncrypted?: unknown
    ) => {
      const validated = validateNativeIncomingMessage(
        senderId,
        text,
        timestamp,
        senderName,
        messageId,
        isEncrypted
      );
      if (validated) callbacks.onIncomingMessage(validated);
    };

    (window as any).onNativeDeliveryAck = (
      messageId: unknown,
      recipientPeerId: unknown,
      timestamp: unknown
    ) => {
      if (typeof messageId !== 'string' || !MESSAGE_ID_REGEX.test(messageId)) return;
      const ts =
        typeof timestamp === 'number' && Number.isFinite(timestamp)
          ? new Date(timestamp).toISOString()
          : new Date().toISOString();
      callbacks.onDeliveryAck({
        type: 'MSG_ACK',
        msgId: messageId,
        receivedAt: ts,
        status: 'ACCEPTED',
        recipientPeerId: typeof recipientPeerId === 'string' ? recipientPeerId : undefined,
      });
    };
  }

  public getStatus(): NativeBluetoothStatus {
    const bridge = this.getBridge();
    if (!bridge) {
      return {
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
    }

    try {
      const raw = JSON.parse(bridge.getBluetoothStatus());
      return (
        this.parseStatus(raw) || {
          supported: false,
          enabled: false,
          permissionsGranted: false,
          missingPermissions: [],
          scanning: false,
          serviceActive: false,
          connectedPeerCount: 0,
          state: 'error',
          error: 'Unable to read Bluetooth status from Android.',
        }
      );
    } catch {
      return {
        supported: false,
        enabled: false,
        permissionsGranted: false,
        missingPermissions: [],
        scanning: false,
        serviceActive: false,
        connectedPeerCount: 0,
        state: 'error',
        error: 'Bluetooth status check failed.',
      };
    }
  }

  public requestPermissions(): boolean {
    const bridge = this.getBridge();
    if (!bridge || typeof bridge.requestBluetoothPermissions !== 'function') return false;
    try {
      return Boolean(bridge.requestBluetoothPermissions());
    } catch {
      return false;
    }
  }

  public requestEnableBluetooth(): boolean {
    const bridge = this.getBridge();
    if (!bridge || typeof bridge.requestEnableBluetooth !== 'function') return false;
    try {
      return Boolean(bridge.requestEnableBluetooth());
    } catch {
      return false;
    }
  }

  public startDiscovery(): { ok: boolean; state?: string; error?: string; status?: NativeBluetoothStatus } {
    const bridge = this.getBridge();
    if (!bridge || typeof bridge.startBluetoothDiscovery !== 'function') {
      return {
        ok: false,
        state: 'unsupported',
        error: 'Real offline Bluetooth communication requires the installed Android application.',
      };
    }
    try {
      const res = JSON.parse(bridge.startBluetoothDiscovery());
      return {
        ok: Boolean(res?.ok),
        state: typeof res?.state === 'string' ? res.state : undefined,
        error: typeof res?.error === 'string' ? res.error : undefined,
        status: res?.status ? this.parseStatus(res.status) || undefined : undefined,
      };
    } catch {
      return { ok: false, state: 'error', error: 'Failed to start native Bluetooth discovery.' };
    }
  }

  public stopDiscovery(): boolean {
    const bridge = this.getBridge();
    if (!bridge || typeof bridge.stopBluetoothDiscovery !== 'function') return false;
    try {
      return Boolean(bridge.stopBluetoothDiscovery());
    } catch {
      return false;
    }
  }

  public getDiscoveredPeers(): PeerDeviceRecord[] {
    const bridge = this.getBridge();
    if (!bridge || typeof bridge.getDiscoveredPeers !== 'function') return [];
    try {
      const parsed = JSON.parse(bridge.getDiscoveredPeers());
      if (!Array.isArray(parsed)) return [];
      const seen = new Set<string>();
      const out: PeerDeviceRecord[] = [];
      for (const item of parsed) {
        const peer = validateNativePeer(item);
        if (peer && !seen.has(peer.id)) {
          seen.add(peer.id);
          out.push(peer);
        }
      }
      return out;
    } catch {
      return [];
    }
  }

  public connectToPeer(peerId: string): { ok: boolean; state?: string; error?: string } {
    if (!PEER_ID_REGEX.test(peerId)) {
      return { ok: false, error: 'Invalid peer identifier.' };
    }
    const bridge = this.getBridge();
    if (!bridge || typeof bridge.connectToPeer !== 'function') {
      return { ok: false, error: 'Native Bluetooth bridge unavailable.' };
    }
    try {
      const res = JSON.parse(bridge.connectToPeer(peerId));
      return {
        ok: Boolean(res?.ok),
        state: typeof res?.state === 'string' ? res.state : undefined,
        error: typeof res?.error === 'string' ? res.error : undefined,
      };
    } catch {
      return { ok: false, error: 'Failed to initiate encrypted peer handshake.' };
    }
  }

  public sendEncryptedMessage(
    recipientPeerId: string,
    text: string,
    clientMessageId: string
  ): { ok: boolean; status?: string; messageId?: string; encrypted?: boolean; error?: string } {
    if (!PEER_ID_REGEX.test(recipientPeerId)) {
      return { ok: false, status: 'failed', error: 'Invalid recipient peer ID.' };
    }
    const trimmed = text.trim();
    if (!trimmed || trimmed.length > BLE_CONFIG.MAX_MESSAGE_LENGTH) {
      return { ok: false, status: 'failed', error: 'Message must be 1 to 2,000 characters.' };
    }
    if (!MESSAGE_ID_REGEX.test(clientMessageId)) {
      return { ok: false, status: 'failed', error: 'Invalid message ID.' };
    }
    const bridge = this.getBridge();
    if (!bridge || typeof bridge.sendEncryptedMessage !== 'function') {
      return {
        ok: false,
        status: 'failed',
        error: 'Real offline Bluetooth communication requires the installed Android application.',
      };
    }
    try {
      const res = JSON.parse(bridge.sendEncryptedMessage(recipientPeerId, trimmed, clientMessageId));
      return {
        ok: Boolean(res?.ok),
        status: typeof res?.status === 'string' ? res.status : undefined,
        messageId: typeof res?.messageId === 'string' ? res.messageId : clientMessageId,
        encrypted: Boolean(res?.encrypted),
        error: typeof res?.error === 'string' ? res.error : undefined,
      };
    } catch {
      return { ok: false, status: 'failed', error: 'Failed to send message via native Bluetooth.' };
    }
  }

  public openNativeMeshScreen(): boolean {
    const bridge = this.getBridge();
    if (!bridge || typeof bridge.openNativeBitChat !== 'function') return false;
    try {
      bridge.openNativeBitChat();
      return true;
    } catch {
      return false;
    }
  }

  private parseStatus(raw: any): NativeBluetoothStatus | null {
    if (!raw || typeof raw !== 'object') return null;
    const validStates = new Set<NativeBluetoothStatus['state']>([
      'unsupported',
      'permission_required',
      'bluetooth_disabled',
      'idle',
      'searching',
      'ready',
      'connecting',
      'connected',
      'connection_lost',
      'reconnecting',
      'error',
    ]);
    const state = validStates.has(raw.state) ? raw.state : 'idle';
    return {
      supported: Boolean(raw.supported),
      enabled: Boolean(raw.enabled),
      permissionsGranted: Boolean(raw.permissionsGranted),
      missingPermissions: Array.isArray(raw.missingPermissions)
        ? raw.missingPermissions.filter((x: unknown) => typeof x === 'string')
        : [],
      scanning: Boolean(raw.scanning),
      serviceActive: Boolean(raw.serviceActive),
      connectedPeerCount:
        typeof raw.connectedPeerCount === 'number' && Number.isFinite(raw.connectedPeerCount)
          ? Math.max(0, Math.floor(raw.connectedPeerCount))
          : 0,
      state,
      serviceUuid: typeof raw.serviceUuid === 'string' ? raw.serviceUuid : BLE_CONFIG.SERVICE_UUID,
      myPeerId: typeof raw.myPeerId === 'string' ? raw.myPeerId : '',
      identityFingerprint: typeof raw.identityFingerprint === 'string' ? raw.identityFingerprint : '',
      sdkInt: typeof raw.sdkInt === 'number' ? raw.sdkInt : undefined,
      error: typeof raw.error === 'string' ? raw.error : undefined,
    };
  }
}
