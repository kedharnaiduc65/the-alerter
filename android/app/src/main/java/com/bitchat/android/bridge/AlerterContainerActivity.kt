package com.bitchat.android.bridge

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.bluetooth.BluetoothAdapter
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.util.Log
import android.view.WindowManager
import android.webkit.ConsoleMessage
import android.webkit.GeolocationPermissions
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import androidx.webkit.WebViewAssetLoader
import com.bitchat.android.knowledge.DisasterKnowledgeDatabase
import com.bitchat.android.permission.AlerterPermissionManager
import com.bitchat.android.security.SecureVaultManager
import com.bitchat.android.service.MeshServiceHolder
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

/**
 * THE ALERTER Container Activity
 *
 * Hosts THE ALERTER UI in a hardened Android WebView, connecting
 * runtime permission management (Location, Nearby BLE Devices, Notifications),
 * ALERTER MESH Bluetooth Low Energy + Noise Protocol encryption,
 * native high-accuracy GNSS/GPS location, offline SQLite knowledge base,
 * emergency alert notification deep-links, and Android Keystore AES-256-GCM vault.
 */
class AlerterContainerActivity : ComponentActivity() {

    companion object {
        private const val BUNDLED_ASSET_PREFIX = "https://appassets.androidplatform.net/assets/www/"
        private val ALLOWED_EXTERNAL_SCHEMES = setOf("https", "tel")
    }

    private val assetLoader by lazy {
        WebViewAssetLoader.Builder()
            .setDomain("appassets.androidplatform.net")
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()
    }

    private lateinit var webView: WebView
    private lateinit var attachmentManager: ChatAttachmentManager
    private lateinit var knowledgeDatabase: DisasterKnowledgeDatabase
    private lateinit var secureVault: SecureVaultManager
    private lateinit var permissionManager: AlerterPermissionManager
    private lateinit var jsBridge: AlerterJavascriptBridge

    private var pendingLocationCallbacks: MutableList<(Boolean) -> Unit> = mutableListOf()
    private var pendingBluetoothPermissionCallbacks: MutableList<(Boolean, List<String>) -> Unit> = mutableListOf()
    private var pendingNotificationCallbacks: MutableList<(Boolean) -> Unit> = mutableListOf()
    private var pendingEnableBluetoothCallbacks: MutableList<(Boolean) -> Unit> = mutableListOf()
    private var pendingNotificationAlertId: String? = null
    private var receiverRegistered = false
    private var webPageReady = false

    private val locationPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { _ ->
        val granted = permissionManager.hasAnyLocation()
        val callbacks = pendingLocationCallbacks.toList()
        pendingLocationCallbacks.clear()
        callbacks.forEach { it(granted) }
        if (::jsBridge.isInitialized) {
            jsBridge.notifyPermissionStatusChanged()
        }
    }

    private val bluetoothPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { _ ->
        val missing = permissionManager.getMissingNearbyBluetoothPermissions()
        val granted = missing.isEmpty()
        val callbacks = pendingBluetoothPermissionCallbacks.toList()
        pendingBluetoothPermissionCallbacks.clear()
        callbacks.forEach { it(granted, missing) }
        if (::jsBridge.isInitialized) {
            jsBridge.notifyBluetoothPermissionResult(granted, missing)
            jsBridge.notifyBluetoothStateChanged()
            jsBridge.notifyPermissionStatusChanged()
        }
    }

    private val notificationPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { _ ->
        val granted = permissionManager.areNotificationsEnabled()
        val callbacks = pendingNotificationCallbacks.toList()
        pendingNotificationCallbacks.clear()
        callbacks.forEach { it(granted) }
        if (::jsBridge.isInitialized) {
            jsBridge.notifyPermissionStatusChanged()
        }
    }

    private val enableBluetoothLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val enabled = result.resultCode == Activity.RESULT_OK
        val callbacks = pendingEnableBluetoothCallbacks.toList()
        pendingEnableBluetoothCallbacks.clear()
        callbacks.forEach { it(enabled) }
        if (::jsBridge.isInitialized) {
            jsBridge.notifyBluetoothStateChanged()
            jsBridge.notifyPermissionStatusChanged()
        }
    }

    private val bluetoothStateReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            if (intent?.action == BluetoothAdapter.ACTION_STATE_CHANGED && ::jsBridge.isInitialized) {
                jsBridge.notifyBluetoothStateChanged()
                jsBridge.notifyPermissionStatusChanged()
            }
        }
    }

    private fun requestRuntimeLocationPermission(precise: Boolean, onResult: (Boolean) -> Unit) {
        if (precise && permissionManager.hasFineLocation()) {
            onResult(true)
            return
        }
        if (!precise && permissionManager.hasAnyLocation()) {
            onResult(true)
            return
        }
        pendingLocationCallbacks.add(onResult)
        if (pendingLocationCallbacks.size == 1) {
            val perms = permissionManager.getLocationPermissions(precise)
            permissionManager.markPermissionsRequested(perms.toList())
            locationPermissionLauncher.launch(perms)
        }
    }

    private fun requestRuntimeBluetoothPermissions(onResult: (Boolean, List<String>) -> Unit) {
        val missing = permissionManager.getMissingNearbyBluetoothPermissions()
        if (missing.isEmpty()) {
            onResult(true, emptyList())
            return
        }
        pendingBluetoothPermissionCallbacks.add(onResult)
        if (pendingBluetoothPermissionCallbacks.size == 1) {
            val perms = permissionManager.getNearbyBluetoothPermissions()
            permissionManager.markPermissionsRequested(perms.toList())
            bluetoothPermissionLauncher.launch(perms)
        }
    }

    private fun requestRuntimeNotificationPermission(onResult: (Boolean) -> Unit) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
            onResult(permissionManager.areNotificationsEnabled())
            return
        }
        if (permissionManager.isNotificationPermissionGranted()) {
            onResult(permissionManager.areNotificationsEnabled())
            return
        }
        pendingNotificationCallbacks.add(onResult)
        if (pendingNotificationCallbacks.size == 1) {
            permissionManager.markPermissionsRequested(listOf(Manifest.permission.POST_NOTIFICATIONS))
            notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
        }
    }

    @SuppressLint("MissingPermission")
    private fun requestEnableBluetoothFlow(onResult: (Boolean) -> Unit) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
            ContextCompat.checkSelfPermission(this, Manifest.permission.BLUETOOTH_CONNECT) != PackageManager.PERMISSION_GRANTED
        ) {
            requestRuntimeBluetoothPermissions { granted, _ ->
                if (granted) {
                    launchEnableBluetoothIntent(onResult)
                } else {
                    onResult(false)
                }
            }
            return
        }
        launchEnableBluetoothIntent(onResult)
    }

    private fun launchEnableBluetoothIntent(onResult: (Boolean) -> Unit) {
        pendingEnableBluetoothCallbacks.add(onResult)
        if (pendingEnableBluetoothCallbacks.size == 1) {
            try {
                val enableIntent = Intent(BluetoothAdapter.ACTION_REQUEST_ENABLE)
                enableBluetoothLauncher.launch(enableIntent)
            } catch (_: Exception) {
                val callbacks = pendingEnableBluetoothCallbacks.toList()
                pendingEnableBluetoothCallbacks.clear()
                callbacks.forEach { it(false) }
            }
        }
    }

    private fun extractNotificationAlertId(intent: Intent?) {
        val alertId = intent?.getStringExtra(AlerterPermissionManager.EXTRA_ALERT_ID)?.trim()
        if (!alertId.isNullOrEmpty() && alertId.length <= 128) {
            pendingNotificationAlertId = alertId
            flushPendingNotificationAlert()
        }
    }

    private fun flushPendingNotificationAlert() {
        val alertId = pendingNotificationAlertId ?: return
        if (!webPageReady || !::jsBridge.isInitialized) return
        pendingNotificationAlertId = null
        jsBridge.dispatchOpenAlertFromNotification(alertId)
    }

    private fun isTrustedLocalUrl(url: String?): Boolean {
        if (url == null) return false
        return url.startsWith(BUNDLED_ASSET_PREFIX)
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // Enable WebView remote debugging ONLY in debuggable builds
        val isDebuggable = (applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE) != 0
        WebView.setWebContentsDebuggingEnabled(isDebuggable)

        permissionManager = AlerterPermissionManager(this)
        permissionManager.ensureNotificationChannels()

        webView = WebView(this)
        setContentView(webView)

        val webSettings: WebSettings = webView.settings
        webSettings.javaScriptEnabled = true
        webSettings.domStorageEnabled = true
        webSettings.databaseEnabled = false
        webSettings.allowFileAccess = true
        webSettings.allowContentAccess = false
        @Suppress("DEPRECATION")
        webSettings.allowFileAccessFromFileURLs = false
        @Suppress("DEPRECATION")
        webSettings.allowUniversalAccessFromFileURLs = false
        webSettings.setGeolocationEnabled(true)
        webSettings.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
        webSettings.safeBrowsingEnabled = true

        val meshService = try {
            MeshServiceHolder.getOrCreate(applicationContext)
        } catch (_: Exception) {
            null
        }

        attachmentManager = ChatAttachmentManager(applicationContext)
        knowledgeDatabase = DisasterKnowledgeDatabase(applicationContext)
        secureVault = SecureVaultManager(applicationContext)
        CoroutineScope(Dispatchers.IO).launch {
            knowledgeDatabase.ensureImported()
        }

        jsBridge = AlerterJavascriptBridge(
            context = this,
            webView = webView,
            meshService = meshService,
            attachmentManager = attachmentManager,
            knowledgeDatabase = knowledgeDatabase,
            secureVault = secureVault,
            permissionManager = permissionManager,
            hostActivity = this,
            isTrustedCaller = { isTrustedLocalUrl(webView.url) },
            onSetScreenSecure = { enabled ->
                runOnUiThread {
                    if (enabled) {
                        window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
                    } else {
                        window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE)
                    }
                }
            },
            onRequestLocationPermission = { precise, callback ->
                runOnUiThread {
                    requestRuntimeLocationPermission(precise, callback)
                }
            },
            onRequestBluetoothPermissions = { callback ->
                runOnUiThread {
                    requestRuntimeBluetoothPermissions(callback)
                }
            },
            onRequestNotificationPermission = { callback ->
                runOnUiThread {
                    requestRuntimeNotificationPermission(callback)
                }
            },
            onRequestEnableBluetooth = { callback ->
                runOnUiThread {
                    requestEnableBluetoothFlow(callback)
                }
            },
            onOpenAppSettings = {
                try {
                    startActivity(permissionManager.buildAppSettingsIntent())
                    true
                } catch (_: Exception) {
                    false
                }
            },
            onOpenNotificationSettings = {
                try {
                    startActivity(permissionManager.buildNotificationSettingsIntent())
                    true
                } catch (_: Exception) {
                    false
                }
            }
        )

        webView.addJavascriptInterface(jsBridge, "AlerterNative")
        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView?,
                request: WebResourceRequest?
            ): WebResourceResponse? {
                val url = request?.url ?: return null
                return assetLoader.shouldInterceptRequest(url)
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                if (isTrustedLocalUrl(url)) {
                    webPageReady = true
                    jsBridge.notifyPermissionStatusChanged()
                    flushPendingNotificationAlert()
                }
            }

            override fun onReceivedError(
                view: WebView?,
                request: WebResourceRequest?,
                error: WebResourceError?
            ) {
                super.onReceivedError(view, request, error)
                if (request?.isForMainFrame == true || isTrustedLocalUrl(request?.url?.toString())) {
                    Log.e(
                        "AlerterWebView",
                        "Resource load error [${error?.errorCode}]: ${error?.description} for URL: ${request?.url}"
                    )
                }
            }

            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                val uri = request?.url ?: return true
                val urlString = uri.toString()

                if (isTrustedLocalUrl(urlString)) {
                    return false
                }

                val scheme = uri.scheme?.lowercase() ?: return true
                if (scheme in ALLOWED_EXTERNAL_SCHEMES) {
                    try {
                        val action = if (scheme == "tel") Intent.ACTION_DIAL else Intent.ACTION_VIEW
                        val intent = Intent(action, uri).apply {
                            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                        }
                        startActivity(intent)
                    } catch (_: Exception) {
                    }
                }
                return true
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onConsoleMessage(consoleMessage: ConsoleMessage?): Boolean {
                if (consoleMessage != null) {
                    val logMsg = "[JS Console] ${consoleMessage.message()} -- ${consoleMessage.sourceId()}:${consoleMessage.lineNumber()}"
                    when (consoleMessage.messageLevel()) {
                        ConsoleMessage.MessageLevel.ERROR -> Log.e("AlerterWebView", logMsg)
                        ConsoleMessage.MessageLevel.WARNING -> Log.w("AlerterWebView", logMsg)
                        else -> Log.d("AlerterWebView", logMsg)
                    }
                }
                return true
            }

            override fun onGeolocationPermissionsShowPrompt(
                origin: String?,
                callback: GeolocationPermissions.Callback?
            ) {
                if (origin == null || callback == null) return
                if (!origin.startsWith("https://appassets.androidplatform.net") &&
                    !origin.startsWith("file://") && origin != "null"
                ) {
                    callback.invoke(origin, false, false)
                    return
                }
                if (permissionManager.hasAnyLocation()) {
                    callback.invoke(origin, true, false)
                } else {
                    requestRuntimeLocationPermission(true) { granted ->
                        callback.invoke(origin, granted, false)
                    }
                }
            }
        }

        try {
            val filter = IntentFilter(BluetoothAdapter.ACTION_STATE_CHANGED)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                registerReceiver(bluetoothStateReceiver, filter, Context.RECEIVER_NOT_EXPORTED)
            } else {
                registerReceiver(bluetoothStateReceiver, filter)
            }
            receiverRegistered = true
        } catch (_: Exception) {
            receiverRegistered = false
        }

        extractNotificationAlertId(intent)
        webView.loadUrl("${BUNDLED_ASSET_PREFIX}index.html")
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        extractNotificationAlertId(intent)
    }

    override fun onResume() {
        super.onResume()
        if (::jsBridge.isInitialized) {
            jsBridge.onHostResume()
        }
    }

    override fun onPause() {
        if (::jsBridge.isInitialized) {
            jsBridge.onHostPause()
        }
        super.onPause()
    }

    override fun onDestroy() {
        if (receiverRegistered) {
            try {
                unregisterReceiver(bluetoothStateReceiver)
            } catch (_: Exception) {
            }
            receiverRegistered = false
        }
        if (::jsBridge.isInitialized) {
            jsBridge.destroy()
        }
        super.onDestroy()
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        if (webView.canGoBack()) {
            webView.goBack()
        } else {
            @Suppress("DEPRECATION")
            super.onBackPressed()
        }
    }
}
