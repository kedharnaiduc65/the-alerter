/**
 * THE ALERTER — Offline Two-Way Bluetooth Messaging Types
 */

export type MessageDeliveryStatus =
  | 'composed'     // Saved locally, not yet queued
  | 'queued'       // Waiting for active encrypted peer session
  | 'sending'      // Handed off to native BLE GATT transport; awaiting recipient ACK
  | 'delivered'    // Explicitly acknowledged by recipient via native BLE ACK
  | 'failed';      // Transmission failed or timed out; user may retry

export type PeerConnectionState =
  | 'found'
  | 'connecting'
  | 'connected'
  | 'disconnected'
  | 'connection_lost'
  | 'reconnecting'
  | 'error';

export type NativeBluetoothState =
  | 'unsupported'          // Browser preview or hardware lacks BLE
  | 'permission_required'  // Runtime Bluetooth/Nearby permissions not granted
  | 'bluetooth_disabled'   // Bluetooth radio turned off
  | 'idle'                 // Supported & enabled, discovery not started
  | 'searching'            // Active BLE scanning for THE ALERTER service UUID
  | 'ready'                // Service active, no peers connected
  | 'connecting'           // Noise handshake in progress with a peer
  | 'connected'            // At least one verified peer session established
  | 'connection_lost'      // Previously connected peer dropped out of range
  | 'reconnecting'         // Attempting to re-establish session with a known peer
  | 'error';

export interface NativeBluetoothStatus {
  supported: boolean;
  enabled: boolean;
  permissionsGranted: boolean;
  missingPermissions: string[];
  scanning: boolean;
  serviceActive: boolean;
  connectedPeerCount: number;
  state: NativeBluetoothState;
  serviceUuid?: string;
  myPeerId?: string;
  identityFingerprint?: string;
  sdkInt?: number;
  error?: string;
}

export interface PeerDeviceRecord {
  id: string;                    // Verified native peer ID (hex derived from Noise key)
  name: string;                  // Display name announced by peer
  role?: 'Resident' | 'First Responder' | 'Volunteer' | 'Peer';
  rssi?: number | null;          // Real native RSSI in dBm if reported, otherwise null
  batteryPercent?: number | null;// Only populated if actually reported by peer protocol
  lastSeen: string;              // ISO timestamp of last real native discovery/packet
  connectionState: PeerConnectionState;
  isConnected?: boolean;
  isDirectConnection?: boolean;
  isPaired?: boolean;
  trusted: boolean;
  isVerifiedAnnouncement?: boolean;
  encryptedSessionReady?: boolean;
  sessionState?: string;
  fingerprint?: string;          // Real Noise static public key fingerprint from native layer
}

export interface PhotoAttachment {
  id: string;
  filename: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  sizeBytes: number;
  dataUrl: string;
  width?: number;
  height?: number;
  transferProgress?: number;
  chunksTotal?: number;
  chunksTransferred?: number;
  status: 'pending' | 'transferring' | 'completed' | 'failed' | 'cancelled';
  checksum?: number;
}

export interface StoredMessage {
  id: string;                    // Unique ID for deduplication & ACK correlation
  conversationId: string;
  senderId: string;
  senderName: string;
  recipientId: string;
  recipientName: string;
  text: string;
  timestamp: string;             // ISO creation timestamp
  isOutgoing: boolean;
  deliveryStatus: MessageDeliveryStatus;
  retryCount: number;
  ackReceivedAt?: string | null;
  sequenceNumber: number;
  totalChunks?: number;
  encrypted?: boolean;
  isEmergencyBroadcast?: boolean;
  attachment?: PhotoAttachment;
}

export interface StoredConversation {
  id: string;                    // Format: 'peer:<peerId>'
  peerDeviceId: string;
  peerName: string;
  peerRole?: string;
  lastMessageText: string;
  lastTimestamp: string;
  unreadCount: number;
  connectionState: PeerConnectionState;
  lastSyncTimestamp: string;
  isBroadcastChannel?: boolean;
  channelTopic?: string;
  peerFingerprint?: string;
  encryptedSessionReady?: boolean;
}

/**
 * Frame Protocol definitions for BLE packet validation
 */
export interface BlePacketHeader {
  type: 'MSG_CHUNK' | 'MSG_ACK' | 'PING' | 'PONG' | 'SYNC_REQ' | 'IMG_CHUNK' | 'IMG_ACK';
  msgId: string;
  seq: number;
  total: number;
  checksum: number;
  attachmentId?: string;
}

export interface BleMessageAck {
  type: 'MSG_ACK' | 'IMG_ACK';
  msgId: string;
  attachmentId?: string;
  receivedAt: string;
  status: 'ACCEPTED' | 'DUPLICATE_IGNORED' | 'CHECKSUM_FAILED';
}
