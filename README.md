# THE ALERTER — Safer Communities • Stronger India

> **Mobile Disaster Alert & Climate Risk Management System with Peer-to-Peer Bluetooth Mesh Communication (BitChat Engine)**

---

## 1. Project Overview

**THE ALERTER** is a mission-critical, offline-first disaster response and climate alert management platform tailored specifically for India's geographic vulnerabilities (floods, cyclones, heatwaves, landslides, earthquakes, and industrial emergencies).

The application integrates real-time meteorological observations with an **offline-first peer-to-peer Bluetooth mesh engine (BitChat)**, enabling citizens and first responders to exchange critical text updates, coordinates, and photo evidence even when cellular towers and internet backbones fail.

### Key Pillars
- **Zero-Fabrication Meteorology**: Live weather via Open-Meteo with WMO seamless models, strictly cached with original timestamps.
- **Dynamic Alert Engine**: Auto-expiry according to official NDMA/IMD protocols, proximity sorting via Haversine distance, and strict segregation of official government bulletins from citizen reports.
- **Emergency Medical Identity (ICE)**: Offline-accessible medical card for first responders (blood group, allergies, chronic conditions, emergency contacts).
- **BitChat P2P Mesh Communication**: BLE advertising, scanning, relay routing, and chunked MTU-compatible photo transfer.
- **Multilingual Support**: English, Telugu, Tamil, and Hindi.

---

## 2. Source Code Architecture

```
/
├── android/                             # Native Android project with BitChat Kotlin engine
│   ├── app/src/main/
│   │   ├── AndroidManifest.xml
│   │   ├── assets/www/                 # Bundled React SPA for WebView container
│   │   └── java/com/thealerter/app/
│   │       ├── AlerterContainerActivity.kt
│   │       ├── BluetoothMeshBridge.kt
│   │       └── bluetooth/
│   │           ├── BleAdvertiser.kt
│   │           ├── BleScanner.kt
│   │           └── BluetoothMeshService.kt
├── public/
│   ├── manifest.json                   # PWA Web App Manifest
│   └── assets/                         # Static icons and illustrations
├── src/
│   ├── App.tsx                         # Main navigation controller & screen switcher
│   ├── main.tsx                        # React application DOM entry point
│   ├── index.css                       # Tailwind CSS imports and design tokens
│   ├── components/                     # Reusable presentation widgets
│   │   ├── BottomNav.tsx               # Persistent bottom tab navigation
│   │   ├── Header.tsx                  # App bar with connectivity badge & notifications
│   │   ├── DrawerMenu.tsx              # Quick navigation drawer
│   │   ├── AndroidStatusBar.tsx        # Styled simulated mobile top bar
│   │   ├── HazardAssessmentCard.tsx    # Automated risk evaluation component
│   │   ├── WeatherHeaderIllustrations.tsx # Indian weather thematic visuals
│   │   ├── AddReportBottomSheet.tsx    # Citizen report submission modal
│   │   ├── NotificationHistorySheet.tsx# Alert notification drawer
│   │   ├── ArchitectureModal.tsx       # System architecture viewer
│   │   └── ErrorBoundary.tsx           # React crash safety boundary
│   ├── hooks/                          # Reusable reactive React hooks
│   │   ├── useAlerts.ts                # Filtering, saving, and reporting alerts
│   │   ├── useWeather.ts               # Live & cached weather observations
│   │   ├── useOfflineStatus.ts         # Reactive online/offline & API reachability
│   │   ├── useProfile.ts               # Authenticated user & ICE medical card
│   │   └── index.ts                    # Hooks barrel export
│   ├── screens/                        # Complete application screens
│   │   ├── HomeScreen.tsx              # Weather header, hazard cards, SOS action
│   │   ├── AlertsScreen.tsx            # Official & community disaster alerts
│   │   ├── AssistantScreen.tsx         # Offline disaster protocol guidance
│   │   ├── CommunicationScreen.tsx     # CHAT: BitChat P2P mesh messaging & photos
│   │   ├── ProfileSettingsScreen.tsx   # Authenticated citizen profile & 12 settings
│   │   ├── LocationScreen.tsx          # Real GPS & cached district telemetry
│   │   ├── EmergencyInfoScreen.tsx     # National toll-free emergency helplines
│   │   └── ClimateAlertsScreen.tsx     # Long-term climate vulnerability tracking
│   ├── services/                       # Core business logic & storage engines
│   │   ├── alertEngineService.ts       # Alert validity, expiration, deduplication
│   │   ├── audioAlert.ts               # Siren synthesizer & audible warning
│   │   ├── authService.ts              # Authenticated user state & ICE persistence
│   │   ├── bluetoothTransport.ts       # P2P mesh simulation & bridge
│   │   ├── connectivityService.ts      # Real-time network reachability probe
│   │   ├── conversationDb.ts           # IndexedDB chat thread store
│   │   ├── hazardAssessment.ts         # NDMA algorithmic hazard evaluation
│   │   ├── imageCompressionService.ts  # Client-side image resizing & chunking
│   │   ├── indexedDbService.ts         # Persistent offline blob store
│   │   ├── localChatbotEngine.ts       # Offline rule-based disaster assistant
│   │   ├── locationService.ts          # W3C geolocation coordinate resolver
│   │   ├── offlineMessagingEngine.ts   # Message queue & hop-count router
│   │   ├── storage.ts                  # LocalStorage wrapper & offline drill toggle
│   │   └── weatherService.ts           # Open-Meteo client with cached fallback
│   ├── types/                          # TypeScript interface contracts
│   │   ├── disaster.ts                 # Alert, Weather, Location, ICE data models
│   │   ├── messaging.ts                # BitChat packet, peer, chunk models
│   │   └── chatbot.ts                  # Assistant dialogue tree models
│   └── utils/                          # Pure algorithmic & formatting helpers
│       ├── checksum.ts                 # Adler-32 & CRC-32 packet validation
│       ├── formatters.ts               # Date, Indian phone, distance formatters
│       ├── geoUtils.ts                 # Haversine distance & compass bearing
│       └── index.ts                    # Utils barrel export
├── FLUTTER_MIGRATION_GUIDE.md          # Complete blueprint for Flutter migration
├── index.html                          # HTML5 root with responsive meta tags
├── metadata.json                       # AI Studio applet configuration
├── package.json                        # Dependencies and build scripts
├── tsconfig.json                       # Strict TypeScript compiler options
└── vite.config.ts                      # Vite build configuration
```

---

## 3. How to Run & Build Locally

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher

### Installation
```bash
# Clone or extract the downloaded project ZIP into a folder
cd the_alerter

# Install all required npm packages
npm install
```

### Local Development Server
```bash
# Start Vite development server on port 3000
npm run dev
```
Open your browser and navigate to `http://localhost:3000`.

### Production Build
```bash
# Run TypeScript type check and compile production bundle
npm run build
```
The compiled, optimized web application will be generated in `/dist`.

---

## 4. How to Export from Google AI Studio

To export the complete source code from Google AI Studio:
1. Locate the **Export** menu in the top-right corner of the AI Studio navigation bar.
2. Click **Download ZIP** or **Push to GitHub**.
3. All source files across `/src`, `/android`, `/public`, and configuration files will be packaged into your downloaded archive.
4. *Note on lockfiles*: Binary lockfiles (`bun.lock`) have been excluded from the repository to prevent download truncation and IDE viewer errors.

---

## 5. Offline-First Verification

You can test offline disaster scenarios directly inside the app:
1. Tap the **WiFi icon** in the top navigation bar to toggle **Simulated Offline Drill**.
2. Notice the yellow emergency banner appearing across the screen.
3. Live network requests will pause; all weather displays switch to **Cached Mode** showing original observation timestamps.
4. Navigate to the **CHAT** tab to test local peer-to-peer message queueing and BLE chunk transfers.
5. Tap the **Emergency SOS** button on the Home screen to test the client-side synthesized emergency siren.
