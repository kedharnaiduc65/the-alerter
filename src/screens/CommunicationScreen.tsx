import React, { useState, useEffect, useRef } from 'react';
import {
  Bluetooth,
  BluetoothOff,
  Send,
  RefreshCw,
  ShieldCheck,
  Clock,
  CheckCheck,
  AlertCircle,
  Lock,
  Trash2,
  Wifi,
  WifiOff,
  Smartphone,
  MessageSquare,
  Search,
  Square,
  RotateCcw,
} from 'lucide-react';
import { Language } from '../types/disaster';
import {
  StoredMessage,
  StoredConversation,
  PeerDeviceRecord,
  NativeBluetoothStatus,
} from '../types/messaging';
import { conversationDb } from '../services/conversationDb';
import { offlineMessagingEngine } from '../services/offlineMessagingEngine';

interface CommunicationScreenProps {
  currentLang: Language;
}

const PEER_STATUS_LABELS: Record<PeerDeviceRecord['connectionState'], string> = {
  found: 'Device Found',
  connecting: 'Connecting',
  connected: 'Connected',
  disconnected: 'Disconnected',
  connection_lost: 'Connection Lost',
  reconnecting: 'Reconnecting',
  error: 'Error',
};

export const CommunicationScreen: React.FC<CommunicationScreenProps> = () => {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [btStatus, setBtStatus] = useState<NativeBluetoothStatus>(
    offlineMessagingEngine.getBluetoothStatus()
  );
  const [statusLabel, setStatusLabel] = useState<string>(
    offlineMessagingEngine.getDisplayStatusLabel()
  );
  const [statusNote, setStatusNote] = useState<string>(
    offlineMessagingEngine.getStatusNote()
  );
  const [autoConnect, setAutoConnect] = useState<boolean>(
    offlineMessagingEngine.getAutoConnect()
  );
  const [livePeers, setLivePeers] = useState<PeerDeviceRecord[]>(
    offlineMessagingEngine.getLivePeers()
  );
  const [conversations, setConversations] = useState<StoredConversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<StoredMessage[]>([]);
  const [inputMsg, setInputMsg] = useState('');
  const [sendError, setSendError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  const isNativeAvailable = offlineMessagingEngine.isNativeAndroidAvailable();

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const syncFromEngine = async () => {
    setBtStatus(offlineMessagingEngine.getBluetoothStatus());
    setStatusLabel(offlineMessagingEngine.getDisplayStatusLabel());
    setStatusNote(offlineMessagingEngine.getStatusNote());
    setAutoConnect(offlineMessagingEngine.getAutoConnect());
    setLivePeers(offlineMessagingEngine.getLivePeers());

    try {
      const convList = await conversationDb.getConversations();
      setConversations(convList);
      setActiveConvId((prev) => {
        if (prev && convList.some((c) => c.id === prev)) return prev;
        return convList.length > 0 ? convList[0].id : null;
      });
    } catch {
      // ignore read errors
    }
  };

  useEffect(() => {
    const unsubscribe = offlineMessagingEngine.subscribe(() => {
      void syncFromEngine();
    });

    const boot = async () => {
      await offlineMessagingEngine.init();
      await syncFromEngine();
    };
    void boot();

    return () => {
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!activeConvId) {
        setMessages([]);
        return;
      }
      try {
        await conversationDb.markConversationRead(activeConvId);
        const list = await conversationDb.getMessages(activeConvId);
        if (!cancelled) setMessages(list);
      } catch {
        if (!cancelled) setMessages([]);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [activeConvId, conversations]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const activeConv = conversations.find((c) => c.id === activeConvId) || null;
  const activePeer = activeConv
    ? livePeers.find((p) => p.id === activeConv.peerDeviceId) || null
    : null;

  const connectedPeers = livePeers.filter((p) => p.connectionState === 'connected');

  const handleSelectPeer = async (peer: PeerDeviceRecord) => {
    const conv = await conversationDb.ensureConversationForPeer(peer);
    await syncFromEngine();
    setActiveConvId(conv.id);
    if (peer.connectionState === 'found' || peer.connectionState === 'disconnected') {
      offlineMessagingEngine.connectToPeer(peer.id);
    }
  };

  const handleSendMessage = async () => {
    const text = inputMsg.trim();
    if (!text || !activeConv) return;
    setSendError(null);
    setIsSending(true);
    try {
      await offlineMessagingEngine.sendMessage(
        activeConv.id,
        activeConv.peerDeviceId,
        activeConv.peerName,
        text
      );
      setInputMsg('');
      const updated = await conversationDb.getMessages(activeConv.id);
      setMessages(updated);
    } catch (err: any) {
      setSendError(err?.message || 'Unable to send message.');
    } finally {
      setIsSending(false);
    }
  };

  const handleRetryMessage = async (msgId: string) => {
    setSendError(null);
    await offlineMessagingEngine.retryMessage(msgId);
    if (activeConvId) {
      const updated = await conversationDb.getMessages(activeConvId);
      setMessages(updated);
    }
  };

  const handleClearConversation = async () => {
    if (!activeConv) return;
    await conversationDb.clearConversationMessages(activeConv.id);
    setMessages([]);
    await syncFromEngine();
  };

  const renderStatusBadgeStyle = () => {
    switch (btStatus.state) {
      case 'connected':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'searching':
      case 'connecting':
      case 'reconnecting':
        return 'bg-sky-50 text-sky-800 border-sky-200';
      case 'bluetooth_disabled':
      case 'permission_required':
      case 'connection_lost':
      case 'error':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const formatMessageTime = (isoOrTime: string) => {
    const d = new Date(isoOrTime);
    if (Number.isNaN(d.getTime())) return isoOrTime;
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="space-y-3 pb-24 text-slate-900">
      {/* Header & Real Status Bar */}
      <div className="bg-white rounded-3xl border border-sky-200/90 p-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                btStatus.state === 'connected'
                  ? 'bg-emerald-600 text-white'
                  : btStatus.enabled
                  ? 'bg-[#183D4F] text-white'
                  : 'bg-slate-200 text-slate-600'
              }`}
            >
              {btStatus.enabled && btStatus.supported ? (
                <Bluetooth className="w-5 h-5" />
              ) : (
                <BluetoothOff className="w-5 h-5" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg font-black tracking-tight text-slate-900">CHAT</h1>
                <span className="text-[10px] font-bold text-[#183D4F] bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-md">
                  ALERTER MESH
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md border ${
                    isOnline
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border-amber-200'
                  }`}
                >
                  {isOnline ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
                  {isOnline ? 'Online' : 'Offline'}
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                Direct encrypted Bluetooth messaging between nearby THE ALERTER Android phones
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold ${renderStatusBadgeStyle()}`}
            >
              {btStatus.state === 'searching' && <RefreshCw className="w-3 h-3 animate-spin" />}
              {statusLabel}
            </span>

            {isNativeAvailable && !btStatus.permissionsGranted && (
              <button
                onClick={() => offlineMessagingEngine.requestPermissions()}
                className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors"
              >
                Grant Permissions
              </button>
            )}

            {isNativeAvailable && btStatus.permissionsGranted && !btStatus.enabled && (
              <button
                onClick={() => offlineMessagingEngine.requestEnableBluetooth()}
                className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors"
              >
                Enable Bluetooth
              </button>
            )}

            {isNativeAvailable && btStatus.permissionsGranted && btStatus.enabled && (
              <>
                {btStatus.scanning ? (
                  <button
                    onClick={() => offlineMessagingEngine.stopDiscovery()}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-xs font-semibold flex items-center gap-1"
                  >
                    <Square className="w-3 h-3" />
                    Stop Scan
                  </button>
                ) : (
                  <button
                    onClick={() => offlineMessagingEngine.startDiscovery()}
                    className="px-3 py-1.5 rounded-xl bg-[#183D4F] hover:bg-[#12303e] text-white text-xs font-semibold flex items-center gap-1"
                  >
                    <Search className="w-3.5 h-3.5" />
                    Scan Nearby
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Browser Preview Notice OR Real Native Status Note */}
        {!isNativeAvailable ? (
          <div className="mt-3 p-3 rounded-2xl bg-sky-50 border border-sky-200 flex items-start gap-2.5 text-xs text-slate-800">
            <Smartphone className="w-4 h-4 text-[#183D4F] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-slate-900">
                Real offline Bluetooth communication requires the installed Android application.
              </p>
              <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                This browser preview cannot access native Android BLE scanning, advertising, or peer-to-peer GATT connections. No simulated devices or sample messages are shown.
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>{statusNote}</span>
            </div>
            <label className="inline-flex items-center gap-1.5 cursor-pointer select-none text-slate-700">
              <input
                type="checkbox"
                checked={autoConnect}
                onChange={(e) => offlineMessagingEngine.setAutoConnect(e.target.checked)}
                className="rounded border-slate-300 text-[#183D4F] focus:ring-[#183D4F]"
              />
              <span>Auto-connect to nearby peers</span>
            </label>
          </div>
        )}
      </div>

      {/* Real Nearby & Connected Devices List */}
      <div className="bg-white rounded-3xl border border-sky-200/90 p-4 shadow-xs">
        <div className="flex items-center justify-between mb-2.5">
          <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
            Nearby THE ALERTER Devices ({livePeers.length})
          </h2>
          {isNativeAvailable && connectedPeers.length > 0 && (
            <span className="text-[11px] font-semibold text-emerald-700">
              {connectedPeers.length} Connected
            </span>
          )}
        </div>

        {livePeers.length === 0 ? (
          <div className="py-6 px-4 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-200">
            <Bluetooth className="w-7 h-7 text-slate-300 mx-auto mb-1.5" />
            <p className="text-xs font-semibold text-slate-700">
              No nearby THE ALERTER devices found.
            </p>
            <p className="text-[11px] text-slate-500 mt-1 max-w-sm mx-auto">
              {isNativeAvailable
                ? 'Ensure Bluetooth and required permissions are enabled on another Android phone running THE ALERTER within range.'
                : 'Install THE ALERTER on two Android phones to discover peers and exchange encrypted offline messages.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {livePeers.map((peer) => {
              const isSelected = activeConv?.peerDeviceId === peer.id;
              return (
                <button
                  key={peer.id}
                  type="button"
                  onClick={() => void handleSelectPeer(peer)}
                  className={`text-left p-3 rounded-2xl border transition-colors ${
                    isSelected
                      ? 'bg-sky-50 border-[#183D4F]'
                      : 'bg-slate-50/70 hover:bg-slate-100 border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 truncate">{peer.name}</span>
                    <span
                      className={`text-[10px] font-semibold shrink-0 ${
                        peer.connectionState === 'connected'
                          ? 'text-emerald-700'
                          : peer.connectionState === 'connecting'
                          ? 'text-sky-700'
                          : 'text-slate-600'
                      }`}
                    >
                      {PEER_STATUS_LABELS[peer.connectionState]}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[10px] text-slate-500 gap-2">
                    <span className="inline-flex items-center gap-1 font-mono truncate">
                      {peer.encryptedSessionReady && (
                        <Lock className="w-2.5 h-2.5 text-emerald-600 shrink-0" />
                      )}
                      {peer.fingerprint
                        ? `Key: ${peer.fingerprint.slice(0, 12)}`
                        : `ID: ${peer.id.slice(0, 8)}`}
                    </span>
                    {typeof peer.rssi === 'number' && (
                      <span className="font-mono shrink-0">{peer.rssi} dBm</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Conversations & Active Thread */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Left: Saved Conversations */}
        <div className="bg-white rounded-3xl border border-sky-200/90 p-3 shadow-xs flex flex-col">
          <div className="flex items-center justify-between px-2 py-1 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            <span>Conversations</span>
            <span className="font-mono text-[10px]">{conversations.length}</span>
          </div>

          {conversations.length === 0 ? (
            <div className="py-8 px-3 text-center text-[11px] text-slate-500">
              No active conversations yet. Conversations appear here once a real THE ALERTER peer is discovered.
            </div>
          ) : (
            <div className="space-y-1 mt-1">
              {conversations.map((conv) => {
                const livePeer = livePeers.find((p) => p.id === conv.peerDeviceId);
                const selected = conv.id === activeConvId;
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => setActiveConvId(conv.id)}
                    className={`w-full text-left p-2.5 rounded-2xl border transition-colors ${
                      selected
                        ? 'bg-sky-50 border-sky-300 text-slate-900'
                        : 'border-transparent hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold truncate">{conv.peerName}</span>
                      <span
                        className={`text-[10px] font-semibold shrink-0 ${
                          livePeer?.connectionState === 'connected'
                            ? 'text-emerald-700'
                            : 'text-slate-400'
                        }`}
                      >
                        {livePeer
                          ? PEER_STATUS_LABELS[livePeer.connectionState]
                          : 'Offline'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">
                      {conv.lastMessageText || 'No messages yet'}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Active Message Thread */}
        <div className="md:col-span-2 bg-white rounded-3xl border border-sky-200/90 shadow-xs flex flex-col h-[480px]">
          {activeConv ? (
            <>
              <div className="p-3 border-b border-slate-100 flex items-center justify-between gap-2 bg-slate-50/70 rounded-t-3xl">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs font-bold text-slate-900 truncate">
                      {activeConv.peerName}
                    </h3>
                    {activePeer?.encryptedSessionReady && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-700">
                        <Lock className="w-3 h-3" />
                        Encrypted
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-500">
                    {activePeer
                      ? PEER_STATUS_LABELS[activePeer.connectionState]
                      : 'Not currently in Bluetooth range — outgoing messages will queue locally.'}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  {activePeer && activePeer.connectionState !== 'connected' && isNativeAvailable && (
                    <button
                      type="button"
                      onClick={() => offlineMessagingEngine.connectToPeer(activePeer.id)}
                      className="px-2.5 py-1 rounded-lg bg-[#183D4F] text-white text-[11px] font-semibold"
                    >
                      Connect
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleClearConversation}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 transition-colors"
                    title="Clear conversation messages"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-2 bg-slate-50/40">
                {messages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 p-6">
                    <MessageSquare className="w-8 h-8 text-slate-300 mb-2" />
                    <p className="text-xs font-semibold text-slate-700">No messages yet</p>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Messages are encrypted end-to-end before leaving your Android device.
                    </p>
                  </div>
                ) : (
                  messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${msg.isOutgoing ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs shadow-2xs ${
                          msg.isOutgoing
                            ? 'bg-[#183D4F] text-white rounded-br-xs'
                            : 'bg-white text-slate-800 border border-slate-200 rounded-bl-xs'
                        }`}
                      >
                        {!msg.isOutgoing && (
                          <div className="text-[10px] font-bold text-[#183D4F] mb-0.5">
                            {msg.senderName}
                          </div>
                        )}
                        <p className="whitespace-pre-wrap break-words leading-relaxed">
                          {msg.text}
                        </p>
                        <div
                          className={`mt-1 flex items-center justify-end gap-1 text-[9px] ${
                            msg.isOutgoing ? 'text-slate-200' : 'text-slate-400'
                          }`}
                        >
                          <span>{formatMessageTime(msg.timestamp)}</span>
                          {msg.isOutgoing && (
                            <>
                              {msg.deliveryStatus === 'delivered' && (
                                <span className="inline-flex items-center gap-0.5 text-emerald-300">
                                  <CheckCheck className="w-3 h-3" />
                                  Delivered
                                </span>
                              )}
                              {msg.deliveryStatus === 'sending' && (
                                <span className="inline-flex items-center gap-0.5">
                                  <RefreshCw className="w-2.5 h-2.5 animate-spin" />
                                  Sending
                                </span>
                              )}
                              {msg.deliveryStatus === 'queued' && (
                                <span className="inline-flex items-center gap-0.5">
                                  <Clock className="w-2.5 h-2.5" />
                                  Queued
                                </span>
                              )}
                              {msg.deliveryStatus === 'failed' && (
                                <button
                                  type="button"
                                  onClick={() => void handleRetryMessage(msg.id)}
                                  className="inline-flex items-center gap-0.5 text-amber-300 underline font-semibold"
                                >
                                  <RotateCcw className="w-2.5 h-2.5" />
                                  Retry
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
                <div ref={messagesEndRef} />
              </div>

              <div className="p-2.5 border-t border-slate-100 bg-white rounded-b-3xl space-y-1.5">
                {sendError && (
                  <div className="flex items-center gap-1.5 text-[11px] text-red-700 px-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{sendError}</span>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={inputMsg}
                    onChange={(e) => setInputMsg(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        void handleSendMessage();
                      }
                    }}
                    placeholder={
                      activePeer?.encryptedSessionReady
                        ? 'Type encrypted message…'
                        : 'Type message (queued until peer connects)…'
                    }
                    className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#183D4F]"
                  />
                  <button
                    type="button"
                    onClick={() => void handleSendMessage()}
                    disabled={!inputMsg.trim() || isSending}
                    className="p-2.5 rounded-xl bg-[#183D4F] hover:bg-[#12303e] disabled:opacity-40 text-white transition-colors"
                    title="Send message"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-slate-500">
              <Bluetooth className="w-10 h-10 text-slate-300 mb-3" />
              <h3 className="text-sm font-bold text-slate-800">
                No nearby THE ALERTER devices found.
              </h3>
              <p className="text-xs text-slate-500 mt-1.5 max-w-sm leading-relaxed">
                {isNativeAvailable
                  ? 'Keep THE ALERTER open on both Android devices with Bluetooth enabled. Once a peer is discovered, tap it to start an encrypted conversation.'
                  : 'Real offline Bluetooth communication requires the installed Android application.'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Concise Security & Privacy Notice */}
      <div className="px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex items-start gap-2 leading-relaxed">
        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
        <span>
          Direct messages use the native Android Noise Protocol (X25519 + ChaCha20-Poly1305) session with replay and duplicate protection. No messages, passwords, or encryption keys are placed in Bluetooth advertisements. Background operation depends on Android battery optimization policies and foreground service permissions.
        </span>
      </div>
    </div>
  );
};
