# THE ALERTER — COMMUNICATOR BitChat Integration Guide
**Native Android Studio Build Instructions (Kotlin + Jetpack Compose + BLE Mesh)**

This directory contains the bridge and configuration files required to build a native Android APK combining **THE ALERTER** with **BitChat's Bluetooth Low Energy mesh networking stack**.

---

## 1. Environment Requirements
- **Android Studio**: Iguana (2023.2.1) or Ladybug (2024.2.1+)
- **JDK**: Java Development Kit 17 (Settings -> Build, Execution, Deployment -> Build Tools -> Gradle -> Gradle JDK: JDK 17)
- **Target SDK**: Android 14 (API 34)
- **Minimum SDK**: Android 8.0 (API 26)
- **Test Devices**: 2 physical Android phones with Bluetooth 5.0+ enabled (emulators do not have physical BLE transmitters).

---

## 2. Integration Steps

### Step 1: Extract BitChat Source Files
Extract the uploaded `bitchat-android_2__ce2a37ca.zip` archive from `public/assets/aistudio/`.
Copy the Kotlin package folder:
`app/src/main/java/com/bitchat/android/`
into your Android Studio project at:
`app/src/main/java/com/bitchat/android/`

Key components included in BitChat:
- `mesh/BluetoothMeshService.kt`: Core foreground BLE advertiser and scanner service.
- `mesh/MeshCore.kt`: Packet routing and 7-hop TTL decrement engine.
- `crypto/EncryptionService.kt`: Noise Protocol & X25519 authenticated key exchange.
- `protocol/BinaryProtocol.kt`: Magic byte `0xBC` and byte buffer serialization.

### Step 2: Add CommunicatorMeshBridge.kt & ChatAttachmentManager.kt
Copy `CommunicatorMeshBridge.kt` and `ChatAttachmentManager.kt` from this directory into:
`app/src/main/java/com/thealerter/mesh/`

These classes provide:
- Dual-role BLE operation (advertiser & scanner running concurrently).
- Automatic deduplication of broadcast messages using a 5,000-entry message ID cache.
- Photo attachment scaling (max 800px), Adler-32 verification, and GATT MTU chunk streaming (`ChatAttachmentManager.kt`).
- High-priority disaster alert relay for NDMA and IMD warnings.
- SharedFlow observers for Jetpack Compose and WebView bridges.

### Step 3: Merge AndroidManifest.xml
Merge the contents of `src/native/android/AndroidManifest.xml` into your project's `app/src/main/AndroidManifest.xml`.
Ensure that the Camera and runtime Bluetooth permissions:
- `android.permission.CAMERA`
- `android.permission.BLUETOOTH_SCAN`
- `android.permission.BLUETOOTH_ADVERTISE`
- `android.permission.BLUETOOTH_CONNECT`
and the foreground service:
- `com.bitchat.android.mesh.BluetoothMeshService`
are declared inside the `<manifest>` and `<application>` blocks.

### Step 4: Configure Gradle Dependencies
Open `app/build.gradle.kts` and ensure the dependencies from `src/native/android/build.gradle.kts` are included:
```kotlin
implementation("org.bouncycastle:bcprov-jdk15to18:1.77")
implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.7.3")
implementation("androidx.room:room-runtime:2.6.1")
```
Click **Sync Project with Gradle Files**.

### Step 5: Physical Device Testing Protocol (Phone A & Phone B)
1. Connect **Phone A** via USB cable with Developer Mode and USB Debugging turned ON. Click **Run 'app'**.
2. Disconnect Phone A, connect **Phone B**, and click **Run 'app'**.
3. Open **THE ALERTER** on both phones and tap **CHAT** in the bottom navigation.
4. Turn OFF Mobile Data and Wi-Fi on both phones (100% offline verification).
5. **Photo Gallery Test**: On Phone A, tap the attachment clip -> **Photos / Gallery**, select an image, and tap Send. Verify chunks stream across BLE, progress reaches 100%, and Phone B reassembles and displays the thumbnail.
6. **Camera Test**: On Phone A, tap the attachment clip -> **Camera**, capture a field photo, verify preview, and send. Verify Phone B displays the photo and sends an `IMG_ACK`.
7. **Lightbox Test**: Tap the photo on Phone B to open the full-resolution view with Adler-32 verification badge.
8. **Interruption & Retry**: Disconnect Phone B during transfer, verify transfer marks as failed, reconnect, and tap Retry to resume.

