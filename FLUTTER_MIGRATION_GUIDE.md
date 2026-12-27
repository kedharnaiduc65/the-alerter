# THE ALERTER — Complete Flutter Migration Guide

This document provides a comprehensive, production-ready blueprint for migrating **THE ALERTER** (currently implemented as an offline-first React 19 + TypeScript application with a native Android BLE mesh bridge) to a native **Flutter** cross-platform application.

---

## 1. Architectural Overview & Technology Stack

| Layer | React + TypeScript (Current) | Flutter + Dart (Target Architecture) |
| :--- | :--- | :--- |
| **Framework** | React 19 SPA (Vite) | Flutter 3.24+ (Dart 3.5+) |
| **State Management** | Custom Hooks + Services | `flutter_riverpod: ^2.5.1` (or `flutter_bloc: ^8.1.5`) |
| **UI Design System** | Tailwind CSS (Indian Soft-Blue Palette) | Material 3 `ThemeData` with Custom `ColorScheme` |
| **Offline Database** | IndexedDB (`localforage` / custom wrapper) | `isar: ^3.1.0` or `hive_flutter: ^1.1.0` |
| **Secure Key-Value** | `localStorage` / `authService` | `flutter_secure_storage: ^9.2.2` |
| **Geospatial / GPS** | W3C Geolocation API | `geolocator: ^12.0.0` |
| **Network Monitor** | `connectivityService` (`navigator.onLine` + HEAD) | `connectivity_plus: ^6.0.3` + `internet_connection_checker` |
| **Bluetooth P2P Mesh**| Web Bluetooth mock + Native Android Bridge | Flutter `MethodChannel` & `EventChannel` to `BluetoothMeshService.kt` |
| **Audio / Siren** | HTML5 Audio / Synthesized Web Audio API | `audioplayers: ^6.0.0` |

---

## 2. Directory Structure for the Flutter Project

```
the_alerter_flutter/
├── android/
│   ├── app/src/main/
│   │   ├── AndroidManifest.xml
│   │   └── kotlin/com/thealerter/app/
│   │       ├── MainActivity.kt              <-- FlutterActivity + MethodChannel bridge
│   │       └── bluetooth/
│   │           ├── BluetoothMeshService.kt  <-- Reused BitChat BLE mesh engine
│   │           ├── BleAdvertiser.kt
│   │           └── BleScanner.kt
├── lib/
│   ├── main.dart
│   ├── core/
│   │   ├── constants/
│   │   │   ├── colors.dart                  <-- Soft-blue (#F0F7FB), primary (#0284C7), emerald (#10B981)
│   │   │   └── theme.dart
│   │   ├── network/
│   │   │   └── connectivity_service.dart
│   │   ├── storage/
│   │   │   ├── isar_service.dart
│   │   │   └── secure_storage_service.dart
│   │   └── utils/
│   │       ├── formatters.dart              <-- Date, IST, phone numbers, distance
│   │       ├── checksum.dart                <-- Adler-32 / CRC-32
│   │       └── geo_utils.dart               <-- Haversine & bearing
│   ├── features/
│   │   ├── alerts/
│   │   │   ├── data/
│   │   │   │   ├── models/disaster_alert.dart
│   │   │   │   └── alert_repository.dart
│   │   │   ├── presentation/
│   │   │   │   ├── alerts_screen.dart
│   │   │   │   └── widgets/alert_card.dart
│   │   │   └── state/alerts_provider.dart
│   │   ├── assistant/
│   │   │   ├── presentation/assistant_screen.dart
│   │   │   └── state/assistant_provider.dart
│   │   ├── chat/                             <-- BitChat P2P BLE section
│   │   │   ├── data/
│   │   │   │   ├── models/peer_message.dart
│   │   │   │   ├── models/peer_device.dart
│   │   │   │   └── models/attachment.dart
│   │   │   ├── native_bridge/
│   │   │   │   └── bluetooth_mesh_channel.dart
│   │   │   ├── presentation/
│   │   │   │   ├── chat_screen.dart
│   │   │   │   └── widgets/photo_transfer_dialog.dart
│   │   │   └── state/chat_provider.dart
│   │   ├── home/
│   │   │   ├── presentation/
│   │   │   │   ├── home_screen.dart
│   │   │   │   └── widgets/weather_header.dart
│   │   │   └── state/home_provider.dart
│   │   └── profile/
│   │       ├── data/models/emergency_medical_card.dart
│   │       ├── presentation/
│   │       │   ├── profile_settings_screen.dart
│   │       │   └── widgets/ice_card_bottom_sheet.dart
│   │       └── state/profile_provider.dart
│   └── shared/
│       └── widgets/
│           ├── custom_bottom_nav.dart
│           ├── app_header.dart
│           └── hazard_badge.dart
```

---

## 3. Screen-by-Screen Widget & Logic Mapping

### 3.1 Home Screen (`HomeScreen.tsx` -> `HomeScreen.dart`)
- **React Implementation**: Renders the Indian-themed Weather Header, dynamic Hazard Assessment Card, quick triage shortcuts, active critical alerts carousel, and emergency action bar.
- **Flutter Widget Equivalent**:
  - `Scaffold` with custom sliver app bar or top pinned bar.
  - `WeatherHeaderWidget`: Displays observed temperature, rainfall (mm), humidity (%), wind speed, and original timestamp.
  - `HazardAssessmentCard`: Evaluates current local risk using NDMA threshold calculations.
  - `EmergencyActionBar`: Single-tap SOS button triggering high-frequency siren via `audioplayers`.

### 3.2 Alerts Screen (`AlertsScreen.tsx` -> `AlertsScreen.dart`)
- **React Implementation**: Segmented filter for All, Official Meteorological (IMD/NDMA), and Community Verified citizen reports. Supports sorting by proximity (Haversine km) and severity.
- **Flutter Widget Equivalent**:
  - `DefaultTabController` with `TabBar` styled with rounded pill indicators.
  - `ListView.separated` wrapped in `RefreshIndicator`.
  - `AlertCard` widget with severity borders (`Border(left: BorderSide(color: severityColor, width: 4))`).
  - `FloatingActionButton` that opens `AddCommunityReportBottomSheet`.

### 3.3 CHAT Screen (`CommunicationScreen.tsx` -> `ChatScreen.dart`)
- **React Implementation**: Offline Bluetooth peer-to-peer discovery, mesh message thread, chunked image transfer over BLE MTU, and peer node list with RSSI / battery indicators.
- **Flutter Widget Equivalent**:
  - Communication engine powered by `BluetoothMeshChannel` via Flutter `EventChannel`.
  - Message bubble list with optimistic rendering (`deliveryStatus: queued -> relaying -> delivered`).
  - Attachment menu: `image_picker` package for Gallery / Camera capture.
  - `LinearProgressIndicator` for chunked image reassembly.

### 3.4 Profile & Settings (`ProfileSettingsScreen.tsx` -> `ProfileSettingsScreen.dart`)
- **React Implementation**: Authenticated citizen details (Kedhar Naidu Cherukuri, verified mobile), 12 functional settings tiles, and Emergency Medical Identity Card (ICE).
- **Flutter Widget Equivalent**:
  - Profile header card with `CircleAvatar` initials.
  - `ListTile` cards inside `Card(elevation: 0, shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)))`.
  - `showModalBottomSheet` for the Emergency Medical ID (ICE) form with reactive form validation and Isar storage.

---

## 4. State Management with Riverpod

Here is how the core alert and profile states map to Riverpod:

```dart
// lib/features/alerts/state/alerts_provider.dart
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../data/models/disaster_alert.dart';
import '../data/alert_repository.dart';

final alertRepositoryProvider = Provider<AlertRepository>((ref) {
  return AlertRepository();
});

final alertsListProvider = AsyncNotifierProvider<AlertsNotifier, List<DisasterAlert>>(
  AlertsNotifier.new,
);

class AlertsNotifier extends AsyncNotifier<List<DisasterAlert>> {
  @override
  Future<List<DisasterAlert>> build() async {
    final repository = ref.watch(alertRepositoryProvider);
    return repository.getActiveAlerts();
  }

  Future<void> toggleSaveAlert(String alertId) async {
    final repository = ref.read(alertRepositoryProvider);
    await repository.toggleSave(alertId);
    state = AsyncData(await repository.getActiveAlerts());
  }

  Future<void> addCommunityReport(DisasterAlert report) async {
    final repository = ref.read(alertRepositoryProvider);
    await repository.saveReport(report);
    state = AsyncData(await repository.getActiveAlerts());
  }
}
```

---

## 5. Native Bluetooth Mesh Bridge (`MethodChannel` & `EventChannel`)

To retain the BitChat Kotlin implementation (`BluetoothMeshService.kt`), bridge Flutter to Android as follows:

### 5.1 Flutter Dart Channel Definition
```dart
// lib/features/chat/native_bridge/bluetooth_mesh_channel.dart
import 'package:flutter/services.dart';

class BluetoothMeshChannel {
  static const MethodChannel _methodChannel = MethodChannel('com.thealerter.app/mesh_methods');
  static const EventChannel _eventChannel = EventChannel('com.thealerter.app/mesh_events');

  // Start BLE mesh advertising and scanning
  static Future<bool> startMeshService() async {
    final bool success = await _methodChannel.invokeMethod('startService');
    return success;
  }

  // Send packet or image chunk
  static Future<bool> broadcastMessage({
    required String messageId,
    required String text,
    String? attachmentBase64,
  }) async {
    final bool sent = await _methodChannel.invokeMethod('broadcastMessage', {
      'messageId': messageId,
      'text': text,
      'attachment': attachmentBase64,
    });
    return sent;
  }

  // Stream of incoming peer packets from Kotlin BluetoothMeshService
  static Stream<dynamic> get peerPacketStream {
    return _eventChannel.receiveBroadcastStream();
  }
}
```

### 5.2 Android `MainActivity.kt` Implementation
```kotlin
package com.thealerter.app

import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel
import io.flutter.plugin.common.EventChannel

class MainActivity: FlutterActivity() {
    private val METHOD_CHANNEL = "com.thealerter.app/mesh_methods"
    private val EVENT_CHANNEL = "com.thealerter.app/mesh_events"

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)

        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, METHOD_CHANNEL).setMethodCallHandler { call, result ->
            when (call.method) {
                "startService" -> {
                    // Start native BluetoothMeshService
                    result.success(true)
                }
                "broadcastMessage" -> {
                    val text = call.argument<String>("text") ?: ""
                    // Relay via BitChat BLE advertiser
                    result.success(true)
                }
                else -> result.notImplemented()
            }
        }

        EventChannel(flutterEngine.dartExecutor.binaryMessenger, EVENT_CHANNEL).setStreamHandler(
            object : EventChannel.StreamHandler {
                override fun onListen(arguments: Any?, events: EventChannel.EventSink?) {
                    // Wire Kotlin BluetoothMeshService packet listeners to events.success(packet)
                }
                override fun onCancel(arguments: Any?) {
                    // Deregister listener
                }
            }
        )
    }
}
```

---

## 6. Required Android Permissions in `AndroidManifest.xml`

```xml
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="com.thealerter.app">

    <!-- Location for disaster radius and BLE scanning -->
    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />

    <!-- Bluetooth Low Energy (Android 12+ API 31+) -->
    <uses-permission android:name="android.permission.BLUETOOTH_SCAN"
        android:usesPermissionFlags="neverForLocation" />
    <uses-permission android:name="android.permission.BLUETOOTH_ADVERTISE" />
    <uses-permission android:name="android.permission.BLUETOOTH_CONNECT" />

    <!-- Legacy Bluetooth for Android 11 and lower -->
    <uses-permission android:name="android.permission.BLUETOOTH" android:maxSdkVersion="30" />
    <uses-permission android:name="android.permission.BLUETOOTH_ADMIN" android:maxSdkVersion="30" />

    <!-- Foreground service for continuous emergency mesh relay -->
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_CONNECTED_DEVICE" />

    <!-- Camera and Storage for offline photo exchange -->
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-feature android:name="android.hardware.camera" android:required="false" />
    <uses-feature android:name="android.hardware.bluetooth_le" android:required="true" />
</manifest>
```

---

## 7. Step-by-Step Migration Execution Plan

1. **Initialize Flutter Project**: `flutter create --org com.thealerter the_alerter_flutter`.
2. **Add Dependencies in `pubspec.yaml`**:
   - `flutter_riverpod`, `isar`, `isar_flutter_libs`, `geolocator`, `image_picker`, `audioplayers`, `connectivity_plus`.
3. **Port Core Utilities**: Copy logic from `src/utils/` (`formatters.ts`, `checksum.ts`, `geoUtils.ts`) into Dart in `lib/core/utils/`.
4. **Define Isar Models**: Create `@collection` classes for `DisasterAlert`, `PeerMessage`, and `EmergencyMedicalCard`.
5. **Port UI Components**:
   - Translate Tailwind color values directly into `AppColors` constants.
   - Recreate the bottom navigation bar (`HomeScreen`, `AlertsScreen`, `AssistantScreen`, `ChatScreen`, `ProfileSettingsScreen`).
6. **Embed BitChat Kotlin Source**:
   - Copy `/android/app/src/main/java/com/thealerter/app/bluetooth/` files into `android/app/src/main/kotlin/com/thealerter/app/bluetooth/`.
   - Wire `MainActivity.kt` with `MethodChannel` and `EventChannel`.
7. **Test on Physical Devices**: Run `flutter run -d <device_id>` on two physical Android devices to verify offline peer discovery and image chunk transfer over BLE.
