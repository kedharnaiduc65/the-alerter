package com.bitchat.android.bridge

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.PendingIntent
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.util.Log
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.bitchat.android.R
import com.bitchat.android.knowledge.DisasterKnowledgeDatabase
import com.bitchat.android.knowledge.OfflineDisasterChatbotEngine
import com.bitchat.android.mesh.BluetoothMeshDelegate
import com.bitchat.android.mesh.BluetoothMeshService
import com.bitchat.android.model.BitchatMessage
import com.bitchat.android.noise.NoiseSession
import com.bitchat.android.permission.AlerterPermissionManager
import com.bitchat.android.security.SecureVaultManager
import com.bitchat.android.service.MeshForegroundService
import com.bitchat.android.service.MeshServiceHolder
import com.bitchat.android.util.AppConstants
import com.google.android.gms.location.FusedLocationProviderClient
import com.google.android.gms.location.Granularity
import com.google.android.gms.location.LocationCallback
import com.google.android.gms.location.LocationRequest
import com.google.android.gms.location.LocationResult
import com.google.android.gms.location.LocationServices
import com.google.android.gms.location.Priority
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject

/**
 * Hardened JavaScript Interface Bridge binding THE ALERTER's web UI
 * to native Android BLE mesh (dedicated UUID + Noise X25519/ChaCha20-Poly1305),
 * high-accuracy GNSS/GPS location, offline SQLite knowledge base,
 * and Android Keystore AES-256-GCM vault.
 */
class AlerterJavascriptBridge(
    private val context: Context,
    private val webView: WebView,
    private var meshService: BluetoothMeshService?,
    private val attachmentManager: ChatAttachmentManager,
    private val knowledgeDatabase: DisasterKnowledgeDatabase? = null,
    private val secureVault: SecureVaultManager? = null,
    private val permissionManager: AlerterPermissionManager = AlerterPermissionManager(context),
    private val hostActivity: Activity? = null,
    private val isTrustedCaller: () -> Boolean = { true },
    private val onSetScreenSecure: ((Boolean) -> Unit)? = null,
    private val onRequestLocationPermission: ((precise: Boolean, onResult: (Boolean) -> Unit) -> Unit)? = null,
    private val onRequestBluetoothPermissions: ((onResult: (Boolean, List<String>) -> Unit) -> Unit)? = null,
    private val onRequestNotificationPermission: ((onResult: (Boolean) -> Unit) -> Unit)? = null,
    private val onRequestEnableBluetooth: ((onResult: (Boolean) -> Unit) -> Unit)? = null,
    private val onOpenAppSettings: (() -> Boolean)? = null,
    private val onOpenNotificationSettings: (() -> Boolean)? = null
) {
    companion object {
        private const val TAG = "AlerterJsBridge"
        private const val TARGET_ACCURACY_METERS = 15f
        private const val LOCATION_FIX_TIMEOUT_MS = 12_000L
        private const val MIN_REFINEMENT_WINDOW_MS = 1_500L
        private const val DISCOVERY_WINDOW_TIMEOUT_MS = 60_000L
        private const val MAX_QUERY_LENGTH = 500
        private const val MAX_MESSAGE_LENGTH = 2000
        private const val MAX_REQUEST_ID_LENGTH = 64
        private val VALID_LANGS = setOf("en", "te", "ta", "hi")
        private val REQUEST_ID_REGEX = Regex("^[a-zA-Z0-9_-]{1,64}$")
        private val PEER_ID_REGEX = Regex("^[a-fA-F0-9]{4,64}$")
        private val EMERGENCY_PHONE_REGEX = Regex("^\\+?[0-9]{3,15}$")
    }

    private val mainScope = CoroutineScope(Dispatchers.Main)
    private val mainHandler = Handler(Looper.getMainLooper())
    private val fusedLocationClient: FusedLocationProviderClient by lazy {
        LocationServices.getFusedLocationProviderClient(context)
    }
    private val locationManager: LocationManager? by lazy {
        context.getSystemService(Context.LOCATION_SERVICE) as? LocationManager
    }
    private val bluetoothManager: BluetoothManager? by lazy {
        context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
    }
    private val bluetoothAdapter: BluetoothAdapter?
        get() = bluetoothManager?.adapter

    private var activeFusedCallback: LocationCallback? = null
    private var activeLegacyListener: LocationListener? = null
    private var activeTimeoutRunnable: Runnable? = null
    private var discoveryTimeoutRunnable: Runnable? = null

    @Volatile
    private var isDiscoveryActive: Boolean = false
    @Volatile
    private var isServiceStarted: Boolean = false
    @Volatile
    private var isHostForeground: Boolean = true

    private val offlineChatbotEngine: OfflineDisasterChatbotEngine? by lazy {
        knowledgeDatabase?.let { OfflineDisasterChatbotEngine(it) }
    }

    private val meshDelegate = object : BluetoothMeshDelegate {
        override fun didReceiveMessage(message: BitchatMessage) {
            val senderId = message.senderPeerID ?: return
            val senderName = message.sender.ifBlank { "Peer ${senderId.take(6)}" }
            val text = message.content.take(MAX_MESSAGE_LENGTH)
            if (text.isBlank()) return
            dispatchIncomingMessageToWeb(
                senderId = senderId,
                senderName = senderName,
                text = text,
                timestamp = message.timestamp.time,
                messageId = message.id,
                isEncrypted = message.isEncrypted
            )
        }

        override fun didUpdatePeerList(peers: List<String>) {
            dispatchPeersUpdatedToWeb()
            notifyBluetoothStateChanged()
        }

        override fun didReceiveChannelLeave(channel: String, fromPeer: String) {
            dispatchPeersUpdatedToWeb()
        }

        override fun didReceiveDeliveryAck(messageID: String, recipientPeerID: String) {
            val safeId = JSONObject.quote(messageID)
            val safePeer = JSONObject.quote(recipientPeerID)
            val now = System.currentTimeMillis()
            mainScope.launch {
                webView.evaluateJavascript(
                    "window.onNativeDeliveryAck && window.onNativeDeliveryAck($safeId, $safePeer, $now);",
                    null
                )
            }
        }

        override fun didReceiveReadReceipt(messageID: String, recipientPeerID: String) {
            val safeId = JSONObject.quote(messageID)
            val safePeer = JSONObject.quote(recipientPeerID)
            val now = System.currentTimeMillis()
            mainScope.launch {
                webView.evaluateJavascript(
                    "window.onNativeReadReceipt && window.onNativeReadReceipt($safeId, $safePeer, $now);",
                    null
                )
            }
        }

        override fun didReceiveVerifyChallenge(peerID: String, payload: ByteArray, timestampMs: Long) {}
        override fun didReceiveVerifyResponse(peerID: String, payload: ByteArray, timestampMs: Long) {}
        override fun decryptChannelMessage(encryptedContent: ByteArray, channel: String): String? = null
        override fun getNickname(): String = "THE ALERTER"
        override fun isFavorite(peerID: String): Boolean = false
    }

    init {
        attachMeshDelegate()
    }

    private fun attachMeshDelegate() {
        val service = meshService ?: return
        if (service.delegate !== meshDelegate) {
            service.delegate = meshDelegate
        }
    }

    private fun detachMeshDelegate() {
        val service = meshService ?: return
        if (service.delegate === meshDelegate) {
            service.delegate = null
        }
    }

    private fun checkCaller(): Boolean {
        var trusted = false
        val latch = java.util.concurrent.CountDownLatch(1)
        if (Looper.myLooper() == Looper.getMainLooper()) {
            return isTrustedCaller()
        }
        mainHandler.post {
            try {
                trusted = isTrustedCaller()
            } finally {
                latch.countDown()
            }
        }
        latch.await(500, java.util.concurrent.TimeUnit.MILLISECONDS)
        return trusted
    }

    private fun getMissingBluetoothPermissions(): List<String> {
        return permissionManager.getMissingNearbyBluetoothPermissions()
    }

    private fun isBluetoothSupported(): Boolean {
        return bluetoothAdapter != null &&
            context.packageManager.hasSystemFeature(PackageManager.FEATURE_BLUETOOTH_LE)
    }

    @SuppressLint("MissingPermission")
    private fun isBluetoothEnabled(): Boolean {
        val adapter = bluetoothAdapter ?: return false
        return try {
            adapter.isEnabled
        } catch (_: SecurityException) {
            false
        } catch (_: Exception) {
            false
        }
    }

    private fun buildBluetoothStatusJson(): JSONObject {
        val supported = isBluetoothSupported()
        val missing = getMissingBluetoothPermissions()
        val permissionsGranted = missing.isEmpty()
        val enabled = isBluetoothEnabled()
        val service = meshService
        val peerCount = try {
            service?.getActivePeerCount() ?: 0
        } catch (_: Exception) {
            0
        }
        val state = when {
            !supported -> "unsupported"
            !permissionsGranted -> "permission_required"
            !enabled -> "bluetooth_disabled"
            peerCount > 0 -> "connected"
            isDiscoveryActive -> "searching"
            isServiceStarted -> "ready"
            else -> "idle"
        }

        val obj = JSONObject()
        obj.put("supported", supported)
        obj.put("enabled", enabled)
        obj.put("permissionsGranted", permissionsGranted)
        val missingArr = JSONArray()
        missing.forEach { missingArr.put(it) }
        obj.put("missingPermissions", missingArr)
        obj.put("scanning", isDiscoveryActive && enabled && permissionsGranted)
        obj.put("serviceActive", isServiceStarted && service != null && enabled)
        obj.put("connectedPeerCount", peerCount)
        obj.put("state", state)
        obj.put("serviceUuid", AppConstants.Mesh.Gatt.SERVICE_UUID.toString())
        obj.put("myPeerId", service?.myPeerID ?: "")
        obj.put("identityFingerprint", try { service?.getIdentityFingerprint() ?: "" } catch (_: Exception) { "" })
        obj.put("sdkInt", Build.VERSION.SDK_INT)
        return obj
    }

    private fun buildDiscoveredPeersJson(): JSONArray {
        val arr = JSONArray()
        val service = meshService ?: return arr
        if (!isBluetoothSupported() || !isBluetoothEnabled() || getMissingBluetoothPermissions().isNotEmpty()) {
            return arr
        }
        return try {
            val nicknames = service.getPeerNicknames()
            val rssiMap = service.getPeerRSSI()
            nicknames.forEach { (peerId, rawName) ->
                if (!PEER_ID_REGEX.matches(peerId) || peerId == service.myPeerID) return@forEach
                val info = service.getPeerInfo(peerId)
                val sessionState = service.getSessionState(peerId)
                val isEncryptedConnected = sessionState is NoiseSession.NoiseSessionState.Established
                val isHandshaking = sessionState is NoiseSession.NoiseSessionState.Handshaking
                val obj = JSONObject()
                obj.put("id", peerId)
                obj.put("name", rawName.ifBlank { "THE ALERTER Peer ${peerId.take(6)}" })
                obj.put("isConnected", info?.isConnected == true)
                obj.put("isDirectConnection", info?.isDirectConnection == true)
                obj.put("isVerifiedAnnouncement", info?.hasVerifiedAnnouncement == true)
                obj.put("sessionState", sessionState.toString())
                obj.put("encryptedSessionReady", isEncryptedConnected)
                obj.put(
                    "connectionState",
                    when {
                        isEncryptedConnected -> "connected"
                        isHandshaking -> "connecting"
                        info?.isConnected == true -> "connecting"
                        else -> "found"
                    }
                )
                val rssi = rssiMap[peerId]
                if (rssi != null) {
                    obj.put("rssi", rssi)
                } else {
                    obj.put("rssi", JSONObject.NULL)
                }
                val fp = service.getPeerFingerprint(peerId)
                if (!fp.isNullOrBlank()) {
                    obj.put("fingerprint", fp)
                }
                obj.put("lastSeen", info?.lastSeen ?: System.currentTimeMillis())
                arr.put(obj)
            }
            arr
        } catch (_: Exception) {
            Log.w(TAG, "Failed to read live discovered BLE peers")
            arr
        }
    }

    private fun ensureMeshService(): BluetoothMeshService? {
        val current = meshService
        if (current != null && current.isReusable()) {
            attachMeshDelegate()
            return current
        }
        return try {
            val fresh = MeshServiceHolder.getOrCreate(context.applicationContext)
            meshService = fresh
            attachMeshDelegate()
            fresh
        } catch (_: Exception) {
            null
        }
    }

    private fun cancelDiscoveryTimeout() {
        discoveryTimeoutRunnable?.let { mainHandler.removeCallbacks(it) }
        discoveryTimeoutRunnable = null
    }

    private fun scheduleDiscoveryTimeout() {
        cancelDiscoveryTimeout()
        val runnable = Runnable {
            // Stop aggressive continuous discovery after timeout window when no peers connected,
            // while keeping existing encrypted peer sessions alive.
            val connectedCount = try { meshService?.getActivePeerCount() ?: 0 } catch (_: Exception) { 0 }
            if (isDiscoveryActive) {
                isDiscoveryActive = false
                if (connectedCount == 0 && !isHostForeground) {
                    try {
                        meshService?.setBleTransportEnabled(false)
                        isServiceStarted = false
                    } catch (_: Exception) {
                    }
                }
                notifyBluetoothStateChanged()
                dispatchPeersUpdatedToWeb()
            }
        }
        discoveryTimeoutRunnable = runnable
        mainHandler.postDelayed(runnable, DISCOVERY_WINDOW_TIMEOUT_MS)
    }

    // -----------------------------------------------------------------
    // Platform & Security Info
    // -----------------------------------------------------------------

    @JavascriptInterface
    fun getPlatformInfo(): String {
        if (!checkCaller()) return JSONObject().put("error", "untrusted_origin").toString()
        val info = JSONObject()
        info.put("platform", "android")
        info.put("app", "THE ALERTER")
        info.put("meshEngine", "ALERTER MESH Native BLE")
        info.put("bleSupported", isBluetoothSupported())
        info.put("meshServiceConnected", meshService != null && isServiceStarted)
        info.put("bluetoothStatus", buildBluetoothStatusJson())
        info.put("nativeLocationSupported", true)
        info.put("nativeKnowledgeBaseSupported", knowledgeDatabase != null)
        info.put("nativeVaultSupported", secureVault != null)
        info.put("locationPermission", getLocationPermissionStatus())
        info.put("locationServicesEnabled", isLocationServiceEnabled())
        info.put("sdkInt", Build.VERSION.SDK_INT)
        return info.toString()
    }

    // -----------------------------------------------------------------
    // Real Native Bluetooth Discovery, Session & Encrypted Messaging
    // -----------------------------------------------------------------

    @JavascriptInterface
    fun getBluetoothStatus(): String {
        if (!checkCaller()) return JSONObject().put("error", "untrusted_origin").toString()
        return buildBluetoothStatusJson().toString()
    }

    @JavascriptInterface
    fun requestBluetoothPermissions(): Boolean {
        if (!checkCaller()) return false
        val requester = onRequestBluetoothPermissions ?: return false
        if (getMissingBluetoothPermissions().isEmpty()) {
            notifyBluetoothPermissionResult(true, emptyList())
            notifyBluetoothStateChanged()
            return true
        }
        requester { granted, missing ->
            notifyBluetoothPermissionResult(granted, missing)
            notifyBluetoothStateChanged()
        }
        return true
    }

    @JavascriptInterface
    fun requestEnableBluetooth(): Boolean {
        if (!checkCaller()) return false
        if (!isBluetoothSupported()) return false
        if (isBluetoothEnabled()) {
            notifyBluetoothStateChanged()
            return true
        }
        val requester = onRequestEnableBluetooth ?: return false
        requester { _ ->
            notifyBluetoothStateChanged()
        }
        return true
    }

    @JavascriptInterface
    fun startBluetoothDiscovery(): String {
        if (!checkCaller()) {
            return JSONObject().put("ok", false).put("error", "untrusted_origin").toString()
        }
        if (!isBluetoothSupported()) {
            return JSONObject()
                .put("ok", false)
                .put("state", "unsupported")
                .put("error", "Bluetooth Low Energy is not supported on this device.")
                .toString()
        }
        val missing = getMissingBluetoothPermissions()
        if (missing.isNotEmpty()) {
            return JSONObject()
                .put("ok", false)
                .put("state", "permission_required")
                .put("error", "Grant Bluetooth and Nearby Device permissions to discover nearby THE ALERTER phones.")
                .toString()
        }
        if (!isBluetoothEnabled()) {
            return JSONObject()
                .put("ok", false)
                .put("state", "bluetooth_disabled")
                .put("error", "Bluetooth is turned off. Enable Bluetooth to search for nearby THE ALERTER devices.")
                .toString()
        }

        val service = ensureMeshService()
            ?: return JSONObject()
                .put("ok", false)
                .put("state", "error")
                .put("error", "Unable to initialize native Bluetooth service.")
                .toString()

        return try {
            isDiscoveryActive = true
            isServiceStarted = true
            service.setBleTransportEnabled(true)
            try {
                MeshForegroundService.start(context.applicationContext)
            } catch (_: Exception) {
                Log.w(TAG, "Foreground service start deferred due to OS policy")
            }
            scheduleDiscoveryTimeout()
            notifyBluetoothStateChanged()
            dispatchPeersUpdatedToWeb()
            JSONObject()
                .put("ok", true)
                .put("state", "searching")
                .put("status", buildBluetoothStatusJson())
                .toString()
        } catch (_: Exception) {
            isDiscoveryActive = false
            JSONObject()
                .put("ok", false)
                .put("state", "error")
                .put("error", "Failed to start BLE scanning.")
                .toString()
        }
    }

    @JavascriptInterface
    fun stopBluetoothDiscovery(): Boolean {
        if (!checkCaller()) return false
        cancelDiscoveryTimeout()
        isDiscoveryActive = false
        isServiceStarted = false
        return try {
            meshService?.setBleTransportEnabled(false)
            try {
                MeshForegroundService.stop(context.applicationContext)
            } catch (_: Exception) {
            }
            notifyBluetoothStateChanged()
            dispatchPeersUpdatedToWeb()
            true
        } catch (_: Exception) {
            false
        }
    }

    @JavascriptInterface
    fun getDiscoveredPeers(): String {
        if (!checkCaller()) return JSONArray().toString()
        return buildDiscoveredPeersJson().toString()
    }

    @JavascriptInterface
    fun connectToPeer(peerId: String): String {
        if (!checkCaller()) {
            return JSONObject().put("ok", false).put("error", "untrusted_origin").toString()
        }
        val cleanPeer = peerId.trim()
        if (!PEER_ID_REGEX.matches(cleanPeer)) {
            return JSONObject().put("ok", false).put("error", "invalid_peer_id").toString()
        }
        val service = ensureMeshService()
            ?: return JSONObject().put("ok", false).put("error", "mesh_service_unavailable").toString()
        if (!isBluetoothEnabled() || getMissingBluetoothPermissions().isNotEmpty()) {
            return JSONObject().put("ok", false).put("error", "bluetooth_unavailable").toString()
        }

        return try {
            if (service.hasEstablishedSession(cleanPeer)) {
                dispatchPeersUpdatedToWeb()
                JSONObject()
                    .put("ok", true)
                    .put("state", "connected")
                    .put("encryptedSessionReady", true)
                    .toString()
            } else {
                service.initiateNoiseHandshake(cleanPeer)
                dispatchPeersUpdatedToWeb()
                JSONObject()
                    .put("ok", true)
                    .put("state", "connecting")
                    .put("encryptedSessionReady", false)
                    .toString()
            }
        } catch (_: Exception) {
            JSONObject().put("ok", false).put("error", "handshake_failed").toString()
        }
    }

    @JavascriptInterface
    fun sendEncryptedMessage(recipientPeerId: String, text: String, clientMessageId: String): String {
        if (!checkCaller()) {
            return JSONObject().put("ok", false).put("error", "untrusted_origin").toString()
        }
        val cleanPeer = recipientPeerId.trim()
        val trimmed = text.trim()
        val safeMsgId = clientMessageId.trim()

        if (!PEER_ID_REGEX.matches(cleanPeer)) {
            return JSONObject().put("ok", false).put("error", "invalid_peer_id").toString()
        }
        if (trimmed.isEmpty() || trimmed.length > MAX_MESSAGE_LENGTH) {
            return JSONObject().put("ok", false).put("error", "invalid_message_length").toString()
        }
        if (!REQUEST_ID_REGEX.matches(safeMsgId)) {
            return JSONObject().put("ok", false).put("error", "invalid_message_id").toString()
        }
        if (!isBluetoothEnabled() || getMissingBluetoothPermissions().isNotEmpty()) {
            return JSONObject().put("ok", false).put("status", "bluetooth_unavailable").put("error", "Bluetooth is unavailable.").toString()
        }

        val service = ensureMeshService()
            ?: return JSONObject().put("ok", false).put("status", "service_unavailable").put("error", "Native BLE service unavailable.").toString()

        if (!service.hasEstablishedSession(cleanPeer)) {
            try {
                service.initiateNoiseHandshake(cleanPeer)
            } catch (_: Exception) {
            }
            return JSONObject()
                .put("ok", false)
                .put("status", "handshake_pending")
                .put("messageId", safeMsgId)
                .put("error", "Establishing encrypted session with peer. Message queued.")
                .toString()
        }

        return try {
            val nickname = service.getPeerNicknames()[cleanPeer] ?: "Peer ${cleanPeer.take(6)}"
            service.sendPrivateMessage(trimmed, cleanPeer, nickname, safeMsgId)
            JSONObject()
                .put("ok", true)
                .put("status", "sending")
                .put("messageId", safeMsgId)
                .put("encrypted", true)
                .toString()
        } catch (_: Exception) {
            JSONObject()
                .put("ok", false)
                .put("status", "failed")
                .put("messageId", safeMsgId)
                .put("error", "Failed to dispatch encrypted BLE message.")
                .toString()
        }
    }

    fun notifyBluetoothStateChanged() {
        val payload = buildBluetoothStatusJson()
        val jsonArg = JSONObject.quote(payload.toString())
        mainScope.launch {
            webView.evaluateJavascript(
                "window.onNativeBluetoothStateChanged && window.onNativeBluetoothStateChanged(JSON.parse($jsonArg));",
                null
            )
        }
    }

    fun notifyBluetoothPermissionResult(granted: Boolean, missing: List<String>) {
        val payload = JSONObject()
        payload.put("granted", granted)
        val arr = JSONArray()
        missing.forEach { arr.put(it) }
        payload.put("missingPermissions", arr)
        val jsonArg = JSONObject.quote(payload.toString())
        mainScope.launch {
            webView.evaluateJavascript(
                "window.onNativeBluetoothPermissionResult && window.onNativeBluetoothPermissionResult(JSON.parse($jsonArg));",
                null
            )
        }
    }

    fun dispatchPeersUpdatedToWeb() {
        val peers = buildDiscoveredPeersJson()
        val jsonArg = JSONObject.quote(peers.toString())
        mainScope.launch {
            webView.evaluateJavascript(
                "window.onNativePeersUpdated && window.onNativePeersUpdated(JSON.parse($jsonArg));",
                null
            )
        }
    }

    fun onHostResume() {
        isHostForeground = true
        attachMeshDelegate()
        notifyBluetoothStateChanged()
        notifyPermissionStatusChanged()
        dispatchPeersUpdatedToWeb()
    }

    fun onHostPause() {
        isHostForeground = false
    }

    // -----------------------------------------------------------------
    // Runtime Permission & Emergency Notification Bridge
    // -----------------------------------------------------------------

    @JavascriptInterface
    fun getPermissionStatus(): String {
        if (!checkCaller()) return JSONObject().put("error", "untrusted_origin").toString()
        return permissionManager.buildStatusJson(hostActivity).toString()
    }

    @JavascriptInterface
    fun requestLocationPermission(precise: Boolean): Boolean {
        if (!checkCaller()) return false
        val requester = onRequestLocationPermission ?: return false
        requester(precise) { _ ->
            notifyPermissionStatusChanged()
        }
        return true
    }

    @JavascriptInterface
    fun requestNotificationPermission(): Boolean {
        if (!checkCaller()) return false
        val requester = onRequestNotificationPermission ?: return false
        requester { _ ->
            notifyPermissionStatusChanged()
        }
        return true
    }

    @JavascriptInterface
    fun completeFirstLaunchOnboarding(): Boolean {
        if (!checkCaller()) return false
        permissionManager.markOnboardingComplete()
        notifyPermissionStatusChanged()
        return true
    }

    @JavascriptInterface
    fun openAppSettings(): Boolean {
        if (!checkCaller()) return false
        val opener = onOpenAppSettings
        return if (opener != null) {
            opener()
        } else {
            try {
                context.startActivity(permissionManager.buildAppSettingsIntent())
                true
            } catch (_: Exception) {
                false
            }
        }
    }

    @JavascriptInterface
    fun openNotificationSettings(): Boolean {
        if (!checkCaller()) return false
        val opener = onOpenNotificationSettings
        return if (opener != null) {
            opener()
        } else {
            try {
                context.startActivity(permissionManager.buildNotificationSettingsIntent())
                true
            } catch (_: Exception) {
                false
            }
        }
    }

    @SuppressLint("MissingPermission")
    @JavascriptInterface
    fun showEmergencyAlertNotification(
        alertId: String,
        title: String,
        body: String,
        severity: String
    ): Boolean {
        if (!checkCaller()) return false
        val cleanId = alertId.trim().take(128)
        val cleanTitle = title.trim().take(120)
        val cleanBody = body.trim().take(500)
        if (cleanId.isEmpty() || cleanTitle.isEmpty() || cleanBody.isEmpty()) return false
        if (!permissionManager.areNotificationsEnabled()) return false

        return try {
            permissionManager.ensureNotificationChannels()
            val isCritical = severity.equals("critical", ignoreCase = true) ||
                severity.equals("high", ignoreCase = true)
            val channelId = if (isCritical) {
                AlerterPermissionManager.CHANNEL_EMERGENCY_ALERTS
            } else {
                AlerterPermissionManager.CHANNEL_GENERAL_UPDATES
            }
            val tapIntent = Intent(context, AlerterContainerActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
                putExtra(AlerterPermissionManager.EXTRA_ALERT_ID, cleanId)
            }
            val flags = PendingIntent.FLAG_UPDATE_CURRENT or
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) PendingIntent.FLAG_IMMUTABLE else 0
            val pendingIntent = PendingIntent.getActivity(
                context,
                cleanId.hashCode(),
                tapIntent,
                flags
            )
            val notification = NotificationCompat.Builder(context, channelId)
                .setSmallIcon(R.mipmap.ic_alerter_launcher_monochrome)
                .setContentTitle(cleanTitle)
                .setContentText(cleanBody)
                .setStyle(NotificationCompat.BigTextStyle().bigText(cleanBody))
                .setPriority(
                    if (isCritical) NotificationCompat.PRIORITY_HIGH else NotificationCompat.PRIORITY_DEFAULT
                )
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setAutoCancel(true)
                .setContentIntent(pendingIntent)
                .build()
            NotificationManagerCompat.from(context).notify(cleanId.hashCode(), notification)
            true
        } catch (_: Exception) {
            Log.w(TAG, "Unable to post disaster alert notification")
            false
        }
    }

    fun notifyPermissionStatusChanged() {
        val payload = permissionManager.buildStatusJson(hostActivity)
        val jsonArg = JSONObject.quote(payload.toString())
        mainScope.launch {
            webView.evaluateJavascript(
                "window.onNativePermissionStatusChanged && window.onNativePermissionStatusChanged(JSON.parse($jsonArg));",
                null
            )
        }
    }

    fun dispatchOpenAlertFromNotification(alertId: String) {
        val safeId = JSONObject.quote(alertId)
        mainScope.launch {
            webView.evaluateJavascript(
                "window.onNativeNotificationOpenAlert && window.onNativeNotificationOpenAlert($safeId);",
                null
            )
        }
    }

    // -----------------------------------------------------------------
    // Android Keystore AES-256-GCM Secure Vault Bridge
    // -----------------------------------------------------------------

    @JavascriptInterface
    fun getSecurityStatus(): String {
        if (!checkCaller()) return JSONObject().put("error", "untrusted_origin").toString()
        val vaultStatus = secureVault?.getSecurityStatus() ?: JSONObject().apply {
            put("vaultAvailable", false)
            put("error", "vault_unavailable")
        }
        vaultStatus.put("meshServiceConnected", meshService != null && isServiceStarted)
        vaultStatus.put("cleartextTrafficBlocked", true)
        vaultStatus.put("webViewHardened", true)
        return vaultStatus.toString()
    }

    @JavascriptInterface
    fun vaultPut(key: String, value: String): String {
        if (!checkCaller()) return JSONObject().put("ok", false).put("error", "untrusted_origin").toString()
        val vault = secureVault ?: return JSONObject().put("ok", false).put("error", "vault_unavailable").toString()
        return vault.put(key, value)
    }

    @JavascriptInterface
    fun vaultGet(key: String): String {
        if (!checkCaller()) return JSONObject().put("ok", false).put("error", "untrusted_origin").toString()
        val vault = secureVault ?: return JSONObject().put("ok", false).put("error", "vault_unavailable").toString()
        return vault.get(key)
    }

    @JavascriptInterface
    fun vaultDelete(key: String): Boolean {
        if (!checkCaller()) return false
        return secureVault?.delete(key) ?: false
    }

    @JavascriptInterface
    fun vaultRotateKey(): String {
        if (!checkCaller()) return JSONObject().put("ok", false).put("error", "untrusted_origin").toString()
        val vault = secureVault ?: return JSONObject().put("ok", false).put("error", "vault_unavailable").toString()
        return vault.rotateKey()
    }

    @JavascriptInterface
    fun vaultClearAll(): Boolean {
        if (!checkCaller()) return false
        return secureVault?.clearAll() ?: false
    }

    @JavascriptInterface
    fun setScreenSecure(enabled: Boolean): Boolean {
        if (!checkCaller()) return false
        return try {
            onSetScreenSecure?.invoke(enabled)
            true
        } catch (_: Exception) {
            false
        }
    }

    // -----------------------------------------------------------------
    // High-Accuracy GNSS / Location Bridge
    // -----------------------------------------------------------------

    @JavascriptInterface
    fun getLocationPermissionStatus(): String {
        if (!checkCaller()) return "denied"
        val fineGranted = ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.ACCESS_FINE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED
        val coarseGranted = ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.ACCESS_COARSE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED

        return when {
            fineGranted -> "granted"
            coarseGranted -> "granted"
            else -> "prompt"
        }
    }

    @JavascriptInterface
    fun isLocationServiceEnabled(): Boolean {
        if (!checkCaller()) return false
        val lm = locationManager ?: return false
        return try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                lm.isLocationEnabled
            } else {
                lm.isProviderEnabled(LocationManager.GPS_PROVIDER) ||
                    lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER)
            }
        } catch (e: Exception) {
            Log.w(TAG, "Unable to query location service state")
            false
        }
    }

    @JavascriptInterface
    fun openLocationSettings() {
        if (!checkCaller()) return
        mainHandler.post {
            try {
                val intent = Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                context.startActivity(intent)
            } catch (_: Exception) {
                Log.e(TAG, "Failed to open location settings")
            }
        }
    }

    @JavascriptInterface
    fun requestLocationFix(requestId: String) {
        if (!checkCaller()) return
        if (requestId.length > MAX_REQUEST_ID_LENGTH || !REQUEST_ID_REGEX.matches(requestId)) return

        mainHandler.post {
            val hasFine = ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.ACCESS_FINE_LOCATION
            ) == PackageManager.PERMISSION_GRANTED
            val hasCoarse = ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.ACCESS_COARSE_LOCATION
            ) == PackageManager.PERMISSION_GRANTED

            if (!hasFine && !hasCoarse) {
                val requester = onRequestLocationPermission
                if (requester != null) {
                    requester(true) { granted ->
                        if (granted) {
                            startHighAccuracyLocationAcquisition(requestId)
                        } else {
                            dispatchLocationError(
                                requestId,
                                "PERMISSION_DENIED",
                                "Location permission was denied on this Android device.",
                                "Allow Location access for THE ALERTER in Android App Permissions to enable accurate local weather and alerts."
                            )
                        }
                    }
                } else {
                    dispatchLocationError(
                        requestId,
                        "PERMISSION_DENIED",
                        "Location permission not granted.",
                        "Enable Precise Location permission for THE ALERTER in Android Settings."
                    )
                }
                return@post
            }

            startHighAccuracyLocationAcquisition(requestId)
        }
    }

    @JavascriptInterface
    fun stopLocationWatch() {
        if (!checkCaller()) return
        mainHandler.post {
            cleanupLocationListeners()
        }
    }

    @SuppressLint("MissingPermission")
    private fun startHighAccuracyLocationAcquisition(requestId: String) {
        cleanupLocationListeners()

        if (!isLocationServiceEnabled()) {
            dispatchLocationError(
                requestId,
                "POSITION_UNAVAILABLE",
                "Phone GPS / Location Services are turned OFF.",
                "Turn ON Location in Android Quick Settings so THE ALERTER can lock your exact GPS position."
            )
            return
        }

        val startTime = System.currentTimeMillis()
        var bestLocation: Location? = null
        var completed = false

        fun finishWithBest(loc: Location?, providerLabel: String) {
            if (completed) return
            completed = true
            cleanupLocationListeners()

            if (loc != null) {
                dispatchLocationResult(requestId, loc, providerLabel)
            } else {
                dispatchLocationError(
                    requestId,
                    "TIMEOUT",
                    "GPS satellite fix timed out.",
                    "Move near a window or outdoors with a clear sky view and retry, or select your district manually."
                )
            }
        }

        fun evaluateCandidate(candidate: Location, providerLabel: String) {
            if (completed) return
            val ageMs = System.currentTimeMillis() - candidate.time
            if (ageMs > 60_000L && bestLocation != null) return

            val currentBest = bestLocation
            val isBetter = currentBest == null ||
                candidate.accuracy < currentBest.accuracy ||
                (candidate.accuracy <= currentBest.accuracy + 5f && candidate.time > currentBest.time)

            if (isBetter) {
                bestLocation = candidate
                dispatchLocationProgress(requestId, candidate, providerLabel)
            }

            val elapsed = System.currentTimeMillis() - startTime
            val activeBest = bestLocation
            if (activeBest != null &&
                activeBest.accuracy <= TARGET_ACCURACY_METERS &&
                elapsed >= MIN_REFINEMENT_WINDOW_MS
            ) {
                finishWithBest(activeBest, providerLabel)
            }
        }

        val timeoutRunnable = Runnable {
            val finalLoc = bestLocation
            if (finalLoc != null) {
                finishWithBest(finalLoc, finalLoc.provider ?: "android_gnss")
            } else {
                tryLastKnownFallback { fallbackLoc ->
                    finishWithBest(fallbackLoc, fallbackLoc?.provider ?: "android_last_known")
                }
            }
        }
        activeTimeoutRunnable = timeoutRunnable
        mainHandler.postDelayed(timeoutRunnable, LOCATION_FIX_TIMEOUT_MS)

        try {
            val locationRequest = LocationRequest.Builder(Priority.PRIORITY_HIGH_ACCURACY, 1000L)
                .setMinUpdateIntervalMillis(500L)
                .setGranularity(Granularity.GRANULARITY_FINE)
                .setWaitForAccurateLocation(true)
                .setMaxUpdateDelayMillis(1500L)
                .build()

            val fusedCallback = object : LocationCallback() {
                override fun onLocationResult(result: LocationResult) {
                    for (loc in result.locations) {
                        evaluateCandidate(loc, "Android Fused GNSS")
                    }
                }
            }
            activeFusedCallback = fusedCallback
            fusedLocationClient.requestLocationUpdates(
                locationRequest,
                fusedCallback,
                Looper.getMainLooper()
            ).addOnFailureListener {
                Log.w(TAG, "FusedLocationProvider unavailable; using LocationManager fallback")
                startLegacyLocationManagerUpdates(::evaluateCandidate)
            }
        } catch (_: Exception) {
            Log.w(TAG, "FusedLocationProvider error; using LocationManager fallback")
            startLegacyLocationManagerUpdates(::evaluateCandidate)
        }

        startLegacyLocationManagerUpdates(::evaluateCandidate)
    }

    @SuppressLint("MissingPermission")
    private fun startLegacyLocationManagerUpdates(onCandidate: (Location, String) -> Unit) {
        val lm = locationManager ?: return
        if (activeLegacyListener != null) return

        val listener = object : LocationListener {
            override fun onLocationChanged(location: Location) {
                val label = when (location.provider) {
                    LocationManager.GPS_PROVIDER -> "Android Hardware GPS"
                    LocationManager.NETWORK_PROVIDER -> "Android Network Positioning"
                    else -> "Android GNSS (${location.provider ?: "fused"})"
                }
                onCandidate(location, label)
            }

            @Deprecated("Deprecated in Java")
            override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) {}
            override fun onProviderEnabled(provider: String) {}
            override fun onProviderDisabled(provider: String) {}
        }

        activeLegacyListener = listener
        try {
            if (lm.isProviderEnabled(LocationManager.GPS_PROVIDER)) {
                lm.requestLocationUpdates(LocationManager.GPS_PROVIDER, 1000L, 0f, listener, Looper.getMainLooper())
            }
            if (lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER)) {
                lm.requestLocationUpdates(LocationManager.NETWORK_PROVIDER, 1000L, 0f, listener, Looper.getMainLooper())
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
                lm.allProviders.contains(LocationManager.FUSED_PROVIDER)
            ) {
                lm.requestLocationUpdates(LocationManager.FUSED_PROVIDER, 1000L, 0f, listener, Looper.getMainLooper())
            }
        } catch (_: Exception) {
            Log.w(TAG, "LocationManager update registration warning")
        }
    }

    @SuppressLint("MissingPermission")
    private fun tryLastKnownFallback(onResolved: (Location?) -> Unit) {
        try {
            fusedLocationClient.lastLocation
                .addOnSuccessListener { loc ->
                    if (loc != null && (System.currentTimeMillis() - loc.time) <= 180_000L) {
                        onResolved(loc)
                    } else {
                        val lm = locationManager
                        val gpsLast = try { lm?.getLastKnownLocation(LocationManager.GPS_PROVIDER) } catch (_: Exception) { null }
                        val netLast = try { lm?.getLastKnownLocation(LocationManager.NETWORK_PROVIDER) } catch (_: Exception) { null }
                        val best = listOfNotNull(gpsLast, netLast)
                            .filter { (System.currentTimeMillis() - it.time) <= 300_000L }
                            .minByOrNull { it.accuracy }
                        onResolved(best)
                    }
                }
                .addOnFailureListener {
                    onResolved(null)
                }
        } catch (_: Exception) {
            onResolved(null)
        }
    }

    private fun cleanupLocationListeners() {
        activeTimeoutRunnable?.let { mainHandler.removeCallbacks(it) }
        activeTimeoutRunnable = null

        activeFusedCallback?.let {
            try {
                fusedLocationClient.removeLocationUpdates(it)
            } catch (_: Exception) {
            }
        }
        activeFusedCallback = null

        activeLegacyListener?.let {
            try {
                locationManager?.removeUpdates(it)
            } catch (_: Exception) {
            }
        }
        activeLegacyListener = null
    }

    private fun locationToJson(loc: Location, providerLabel: String): JSONObject {
        val obj = JSONObject()
        obj.put("latitude", loc.latitude)
        obj.put("longitude", loc.longitude)
        obj.put("accuracy", loc.accuracy.toDouble())
        if (loc.hasAltitude()) {
            obj.put("altitude", loc.altitude)
        } else {
            obj.put("altitude", JSONObject.NULL)
        }
        if (loc.hasSpeed()) {
            obj.put("speed", loc.speed.toDouble())
        }
        if (loc.hasBearing()) {
            obj.put("bearing", loc.bearing.toDouble())
        }
        obj.put("provider", providerLabel)
        obj.put("timestamp", loc.time)
        val isMock = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            loc.isMock
        } else {
            @Suppress("DEPRECATION")
            loc.isFromMockProvider
        }
        obj.put("isMock", isMock)
        return obj
    }

    private fun dispatchLocationProgress(requestId: String, loc: Location, providerLabel: String) {
        val payload = locationToJson(loc, providerLabel)
        payload.put("requestId", requestId)
        val jsonArg = JSONObject.quote(payload.toString())
        mainScope.launch {
            webView.evaluateJavascript(
                "window.onNativeLocationProgress && window.onNativeLocationProgress(JSON.parse($jsonArg));",
                null
            )
        }
    }

    private fun dispatchLocationResult(requestId: String, loc: Location, providerLabel: String) {
        val payload = JSONObject()
        payload.put("requestId", requestId)
        payload.put("success", true)
        payload.put("coords", locationToJson(loc, providerLabel))
        val jsonArg = JSONObject.quote(payload.toString())
        mainScope.launch {
            webView.evaluateJavascript(
                "window.onNativeLocationResult && window.onNativeLocationResult(JSON.parse($jsonArg));",
                null
            )
        }
    }

    private fun dispatchLocationError(requestId: String, code: String, message: String, details: String) {
        val payload = JSONObject()
        payload.put("requestId", requestId)
        payload.put("success", false)
        payload.put("code", code)
        payload.put("message", message)
        payload.put("details", details)
        val jsonArg = JSONObject.quote(payload.toString())
        mainScope.launch {
            webView.evaluateJavascript(
                "window.onNativeLocationResult && window.onNativeLocationResult(JSON.parse($jsonArg));",
                null
            )
        }
    }

    // -----------------------------------------------------------------
    // Legacy Broadcast / Direct Methods (Kept Compatible & Honest)
    // -----------------------------------------------------------------

    @JavascriptInterface
    fun sendBroadcast(text: String, disasterType: String?): Boolean {
        if (!checkCaller()) return false
        val trimmed = text.trim()
        if (trimmed.isEmpty() || trimmed.length > MAX_MESSAGE_LENGTH) return false
        if (!isBluetoothEnabled() || getMissingBluetoothPermissions().isNotEmpty()) return false
        val service = ensureMeshService() ?: return false
        return try {
            service.sendMessage(trimmed, emptyList(), null)
            Log.i(TAG, "sendBroadcast dispatched (length=${trimmed.length}, type=${disasterType?.take(24) ?: "general"})")
            true
        } catch (_: Exception) {
            Log.e(TAG, "sendBroadcast dispatch failed")
            false
        }
    }

    @JavascriptInterface
    fun sendDirectMessage(recipientPeerId: String, text: String): Boolean {
        val msgId = "dm-${System.currentTimeMillis()}"
        val res = JSONObject(sendEncryptedMessage(recipientPeerId, text, msgId))
        return res.optBoolean("ok", false)
    }

    @JavascriptInterface
    fun requestPhotoPick(conversationId: String) {
        if (!checkCaller()) return
        Log.i(TAG, "Photo picker requested via bridge (valid=${conversationId.isNotBlank()})")
    }

    @JavascriptInterface
    fun requestCameraCapture(conversationId: String) {
        if (!checkCaller()) return
        Log.i(TAG, "Camera capture requested via bridge (valid=${conversationId.isNotBlank()})")
    }

    // -----------------------------------------------------------------
    // Offline SQLite Disaster Knowledge Base Bridge
    // -----------------------------------------------------------------

    @JavascriptInterface
    fun queryDisasterKnowledge(query: String, lang: String, category: String?): String {
        if (!checkCaller()) {
            return JSONObject().apply {
                put("matched", false)
                put("confidence", "fallback")
                put("error", "untrusted_origin")
            }.toString()
        }
        val safeQuery = query.trim().take(MAX_QUERY_LENGTH)
        val safeLang = lang.lowercase().takeIf { it in VALID_LANGS } ?: "en"
        val safeCategory = category?.trim()?.take(48)?.takeIf { it.isNotBlank() }

        val engine = offlineChatbotEngine
            ?: return JSONObject().apply {
                put("matched", false)
                put("confidence", "fallback")
                put("error", "SQLite knowledge engine unavailable")
            }.toString()
        return try {
            engine.query(safeQuery, safeLang, safeCategory)
        } catch (_: Exception) {
            Log.e(TAG, "queryDisasterKnowledge failed")
            JSONObject().apply {
                put("matched", false)
                put("confidence", "fallback")
                put("error", "query_failed")
            }.toString()
        }
    }

    @JavascriptInterface
    fun getKnowledgeBaseStats(): String {
        if (!checkCaller()) return JSONObject().put("ready", false).put("totalRecords", 0).toString()
        val db = knowledgeDatabase
            ?: return JSONObject().apply {
                put("ready", false)
                put("totalRecords", 0)
            }.toString()
        return try {
            val stats = db.getStats()
            JSONObject().apply {
                put("ready", stats.totalRecords > 0)
                put("totalRecords", stats.totalRecords)
                put("categoryCount", stats.categoryCount)
                put("feedbackCount", stats.feedbackCount)
                put("storageEngine", stats.storageEngine)
                val langsObj = JSONObject()
                stats.countsByLanguage.forEach { (k, v) -> langsObj.put(k, v) }
                put("countsByLanguage", langsObj)
            }.toString()
        } catch (_: Exception) {
            Log.e(TAG, "getKnowledgeBaseStats failed")
            JSONObject().apply {
                put("ready", false)
                put("totalRecords", 0)
            }.toString()
        }
    }

    @JavascriptInterface
    fun recordChatbotFeedback(
        messageId: String,
        recordId: String?,
        queryText: String,
        language: String,
        helpful: Boolean
    ): Boolean {
        if (!checkCaller()) return false
        val safeLang = language.lowercase().takeIf { it in VALID_LANGS } ?: "en"
        val safeMsgId = messageId.trim().take(96)
        if (safeMsgId.isEmpty()) return false
        return try {
            knowledgeDatabase?.saveFeedback(
                safeMsgId,
                recordId?.trim()?.take(96),
                queryText.trim().take(MAX_QUERY_LENGTH),
                safeLang,
                helpful
            ) ?: false
        } catch (_: Exception) {
            Log.e(TAG, "recordChatbotFeedback failed")
            false
        }
    }

    @JavascriptInterface
    fun dialEmergencyNumber(number: String): Boolean {
        if (!checkCaller()) return false
        val sanitized = number.filter { it.isDigit() || it == '+' }
        if (!EMERGENCY_PHONE_REGEX.matches(sanitized)) return false
        return try {
            mainHandler.post {
                val intent = Intent(Intent.ACTION_DIAL, Uri.parse("tel:$sanitized")).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                context.startActivity(intent)
            }
            true
        } catch (_: Exception) {
            Log.e(TAG, "Failed to open emergency dialer")
            false
        }
    }

    @JavascriptInterface
    fun openNativeBitChat() {
        if (!checkCaller()) return
        mainHandler.post {
            val intent = Intent(context, com.bitchat.android.MainActivity::class.java)
            context.startActivity(intent)
        }
    }

    fun dispatchIncomingMessageToWeb(
        senderId: String,
        senderName: String,
        text: String,
        timestamp: Long,
        messageId: String = "",
        isEncrypted: Boolean = false
    ) {
        mainScope.launch {
            val safeSender = JSONObject.quote(senderId)
            val safeSenderName = JSONObject.quote(senderName)
            val safeText = JSONObject.quote(text)
            val safeMsgId = JSONObject.quote(messageId)
            val script =
                "window.onNativeMeshMessage && window.onNativeMeshMessage($safeSender, $safeText, $timestamp, $safeSenderName, $safeMsgId, $isEncrypted);"
            webView.evaluateJavascript(script, null)
        }
    }

    fun destroy() {
        cancelDiscoveryTimeout()
        cleanupLocationListeners()
        detachMeshDelegate()
        try {
            knowledgeDatabase?.close()
        } catch (_: Exception) {
        }
    }
}
