package com.bitchat.android.permission

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.NotificationChannel
import android.app.NotificationManager
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.app.ActivityCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import org.json.JSONArray
import org.json.JSONObject

/**
 * Reusable native Android runtime permission & notification channel manager
 * for THE ALERTER.
 *
 * Handles:
 * - Approximate & precise foreground location (never requests background location on first launch)
 * - API-version-aware BLE / Nearby Devices permissions (Android 12+ vs legacy Android)
 * - Android 13+ POST_NOTIFICATIONS + NotificationManagerCompat.areNotificationsEnabled()
 * - Permanent denial tracking (shouldShowRequestPermissionRationale + prior-request flag)
 * - App settings deep link & notification channel creation
 * - First-launch onboarding completion state
 */
class AlerterPermissionManager(private val context: Context) {

    companion object {
        private const val PREFS_NAME = "the_alerter_permission_state"
        private const val KEY_ONBOARDING_COMPLETE = "first_launch_permissions_complete"
        private const val KEY_REQUESTED_PREFIX = "requested_perm_"

        const val CHANNEL_EMERGENCY_ALERTS = "alerter_emergency_alerts"
        const val CHANNEL_GENERAL_UPDATES = "alerter_general_updates"
        const val EXTRA_ALERT_ID = "extra_alert_id"
    }

    private val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    // -----------------------------------------------------------------
    // First-Launch Onboarding State
    // -----------------------------------------------------------------

    fun isFirstLaunchOnboardingPending(): Boolean {
        return !prefs.getBoolean(KEY_ONBOARDING_COMPLETE, false)
    }

    fun markOnboardingComplete() {
        prefs.edit().putBoolean(KEY_ONBOARDING_COMPLETE, true).apply()
    }

    fun resetOnboardingForTesting() {
        prefs.edit().putBoolean(KEY_ONBOARDING_COMPLETE, false).apply()
    }

    fun markPermissionsRequested(permissions: Collection<String>) {
        if (permissions.isEmpty()) return
        prefs.edit().apply {
            permissions.forEach { perm ->
                putBoolean(KEY_REQUESTED_PREFIX + perm, true)
            }
        }.apply()
    }

    private fun wasPreviouslyRequested(permission: String): Boolean {
        return prefs.getBoolean(KEY_REQUESTED_PREFIX + permission, false)
    }

    // -----------------------------------------------------------------
    // Permission Lists (Version-Aware, Zero Background Location Auto-Request)
    // -----------------------------------------------------------------

    fun getLocationPermissions(precise: Boolean = true): Array<String> {
        return if (precise) {
            arrayOf(
                Manifest.permission.ACCESS_FINE_LOCATION,
                Manifest.permission.ACCESS_COARSE_LOCATION
            )
        } else {
            arrayOf(Manifest.permission.ACCESS_COARSE_LOCATION)
        }
    }

    fun getNearbyBluetoothPermissions(): Array<String> {
        val perms = mutableListOf<String>()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            perms.add(Manifest.permission.BLUETOOTH_SCAN)
            perms.add(Manifest.permission.BLUETOOTH_CONNECT)
            // Included because BluetoothGattServerManager actively advertises THE ALERTER service UUID
            perms.add(Manifest.permission.BLUETOOTH_ADVERTISE)
        } else {
            perms.add(Manifest.permission.ACCESS_FINE_LOCATION)
            perms.add(Manifest.permission.ACCESS_COARSE_LOCATION)
        }
        return perms.toTypedArray()
    }

    fun getNotificationPermissions(): Array<String> {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            arrayOf(Manifest.permission.POST_NOTIFICATIONS)
        } else {
            emptyArray()
        }
    }

    // -----------------------------------------------------------------
    // Status Checks
    // -----------------------------------------------------------------

    fun isPermissionGranted(permission: String): Boolean {
        return ContextCompat.checkSelfPermission(context, permission) ==
            PackageManager.PERMISSION_GRANTED
    }

    fun hasFineLocation(): Boolean =
        isPermissionGranted(Manifest.permission.ACCESS_FINE_LOCATION)

    fun hasCoarseLocation(): Boolean =
        isPermissionGranted(Manifest.permission.ACCESS_COARSE_LOCATION)

    fun hasAnyLocation(): Boolean = hasFineLocation() || hasCoarseLocation()

    fun getLocationMode(): String = when {
        hasFineLocation() -> "precise"
        hasCoarseLocation() -> "approximate"
        else -> "denied"
    }

    fun hasNearbyBluetoothPermissions(): Boolean {
        val required = getNearbyBluetoothPermissions()
        return required.all { isPermissionGranted(it) }
    }

    fun getMissingNearbyBluetoothPermissions(): List<String> {
        return getNearbyBluetoothPermissions().filter { !isPermissionGranted(it) }
    }

    fun isBluetoothHardwareSupported(): Boolean {
        val manager = context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
        return manager?.adapter != null &&
            context.packageManager.hasSystemFeature(PackageManager.FEATURE_BLUETOOTH_LE)
    }

    @SuppressLint("MissingPermission")
    fun isBluetoothEnabled(): Boolean {
        val manager = context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
        val adapter: BluetoothAdapter? = manager?.adapter
        return try {
            adapter?.isEnabled == true
        } catch (_: SecurityException) {
            false
        } catch (_: Exception) {
            false
        }
    }

    fun isNotificationPermissionGranted(): Boolean {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            isPermissionGranted(Manifest.permission.POST_NOTIFICATIONS)
        } else {
            true
        }
    }

    fun areNotificationsEnabled(): Boolean {
        val systemEnabled = try {
            NotificationManagerCompat.from(context).areNotificationsEnabled()
        } catch (_: Exception) {
            false
        }
        return systemEnabled && isNotificationPermissionGranted()
    }

    fun isPermanentlyDenied(activity: Activity?, permissions: Array<String>): Boolean {
        if (activity == null || permissions.isEmpty()) return false
        val anyGranted = permissions.any { isPermissionGranted(it) }
        if (anyGranted) return false
        return permissions.any { perm ->
            wasPreviouslyRequested(perm) &&
                !isPermissionGranted(perm) &&
                !ActivityCompat.shouldShowRequestPermissionRationale(activity, perm)
        }
    }

    // -----------------------------------------------------------------
    // Structured Status Snapshot for React Bridge
    // -----------------------------------------------------------------

    fun buildStatusJson(activity: Activity? = null): JSONObject {
        val locationGranted = hasAnyLocation()
        val locationMode = getLocationMode()
        val locationPermArray = getLocationPermissions(true)
        val locationPermanentlyDenied =
            !locationGranted && isPermanentlyDenied(activity, locationPermArray)

        val btSupported = isBluetoothHardwareSupported()
        val btEnabled = isBluetoothEnabled()
        val nearbyPermissions = getNearbyBluetoothPermissions()
        val missingNearby = getMissingNearbyBluetoothPermissions()
        val nearbyGranted = missingNearby.isEmpty()
        val nearbyPermanentlyDenied =
            !nearbyGranted && isPermanentlyDenied(activity, nearbyPermissions)

        val notifPermissions = getNotificationPermissions()
        val notifGranted = isNotificationPermissionGranted()
        val notifEnabled = areNotificationsEnabled()
        val notifPermanentlyDenied =
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
                !notifGranted &&
                isPermanentlyDenied(activity, notifPermissions)

        val missingNearbyArr = JSONArray()
        missingNearby.forEach { missingNearbyArr.put(it) }

        return JSONObject().apply {
            put("platform", "android")
            put("sdkInt", Build.VERSION.SDK_INT)
            put("firstLaunchPending", isFirstLaunchOnboardingPending())

            put("location", JSONObject().apply {
                put("granted", locationGranted)
                put("precise", hasFineLocation())
                put("approximate", hasCoarseLocation())
                put("mode", locationMode) // precise | approximate | denied
                put("permanentlyDenied", locationPermanentlyDenied)
                put("backgroundRequested", false)
            })

            put("bluetooth", JSONObject().apply {
                put("supported", btSupported)
                put("enabled", btEnabled)
                put("nearbyGranted", nearbyGranted)
                put("missingPermissions", missingNearbyArr)
                put("permanentlyDenied", nearbyPermanentlyDenied)
            })

            put("notifications", JSONObject().apply {
                put("runtimePermissionGranted", notifGranted)
                put("enabled", notifEnabled)
                put("permanentlyDenied", notifPermanentlyDenied)
                put("requiresRuntimePermission", Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU)
            })
        }
    }

    // -----------------------------------------------------------------
    // Notification Channels (Disaster Alerts & Updates)
    // -----------------------------------------------------------------

    fun ensureNotificationChannels() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return

        val emergencyChannel = NotificationChannel(
            CHANNEL_EMERGENCY_ALERTS,
            "Disaster & Emergency Alerts",
            NotificationManager.IMPORTANCE_HIGH
        ).apply {
            description = "Critical official disaster warnings and nearby hazard alerts."
            enableVibration(true)
            setShowBadge(true)
        }

        val updatesChannel = NotificationChannel(
            CHANNEL_GENERAL_UPDATES,
            "Safety & Weather Updates",
            NotificationManager.IMPORTANCE_DEFAULT
        ).apply {
            description = "Weather advisories, preparedness tips, and offline mesh updates."
            setShowBadge(false)
        }

        nm.createNotificationChannel(emergencyChannel)
        nm.createNotificationChannel(updatesChannel)
    }

    // -----------------------------------------------------------------
    // System Settings Intents
    // -----------------------------------------------------------------

    fun buildAppSettingsIntent(): Intent {
        return Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
            data = Uri.fromParts("package", context.packageName, null)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
    }

    fun buildNotificationSettingsIntent(): Intent {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).apply {
                putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
        } else {
            buildAppSettingsIntent()
        }
    }
}
