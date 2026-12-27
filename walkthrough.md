# Security Summary

This security hardening pass audited and upgraded **THE ALERTER — Safer Communities • Stronger India** across the Android native container, Bluetooth mesh bridge, client storage, authentication boundary, and Express API server while preserving all disaster-management features, the offline multilingual knowledge base (1,000 records), and emergency 112 calling without requiring login.

## Audit Findings & Remediations

| Severity | Finding | Remediation |
| --- | --- | --- |
| Critical | Hardcoded personal account automatically logged in and demo OTP backdoor (`123456` / `Math.random()`) allowed bypassing phone verification | Removed hardcoded personal user and all demo/backdoor OTP logic. App defaults safely to Offline Guest mode. Phone verification now delegates strictly to `/api/auth/*` and fails closed (`503 Not Configured`) until a real SMS provider is connected. Profile updates enforce an explicit allowlist so clients cannot self-escalate role, verification, or account status. |
| Critical | Plaintext personal and medical data (ICE card, user profile, session) stored in browser `localStorage` | Added `SecureVaultManager.kt` using Android Keystore AES-256-GCM (unique 12-byte random IV per write, 128-bit auth tag, record key bound as authenticated data, key rotation, tamper rejection) and routed sensitive records through `secureStorage.ts`. Added automatic non-destructive migration that moves legacy plaintext entries out of `localStorage` and erases old OTP caches. |
| High | Android WebView allowed cross-file access (`allowFileAccessFromFileURLs`, `allowUniversalAccessFromFileURLs`), mixed HTTP/HTTPS content, and had no navigation origin allowlist | Disabled cross-file access flags and mixed content, gated remote debugging strictly behind debuggable builds, added a strict `shouldOverrideUrlLoading` allowlist (`file:///android_asset/www/` inside WebView, `https:` and `tel:` routed externally), added origin checks on every JavaScript bridge call, and wired a `FLAG_SECURE` screen-capture protection toggle. |
| High | Native bridge logged message contents and returned `true` unconditionally from mesh send calls | Redacted message contents from logs, added input length/type/regex checks across bridge methods, and returned honest `false` dispatch results when the native mesh service is unavailable. |
| High | Browser mesh transport accepted unvalidated/oversized packets, bypassed image checksum when `expectedChecksum === 0`, and seeded local preview peers labeled `trusted` / `X25519 Encrypted` | Added `validateTransportPacket` schema/bounds/base64 checks, active buffer caps, JPEG magic-byte verification, strict checksum enforcement, and replay-ID suppression. Relabeled browser loopback/sample entries accurately as unverified local preview channels. |
| High | Android backup rules omitted encrypted vault/identity/DB files, FileProvider exposed root `.` directories, and `AndroidManifest.xml` lacked explicit cleartext blocking | Added `network_security_config.xml` (`cleartextTrafficPermitted="false"`, system CAs only), referenced it in `AndroidManifest.xml`, expanded `backup_rules.xml` and `data_extraction_rules.xml`, restricted `file_paths.xml` to dedicated subdirectories, and updated `proguard-rules.pro` to preserve security and knowledge base classes. |
| Medium | Express server lacked security headers, body size cap, rate limiting, and strict query validation; avatar input accepted arbitrary `image/*` including SVG | Hardened `server.ts` with `express.json({ limit: '16kb' })`, security headers (`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, HSTS in production), per-IP sliding-window rate limits, strict input/language/category allowlists, redacted error logs, and fail-closed `/api/auth/*` endpoints. Restricted avatar uploads to JPEG/PNG/WebP with safe source validation. |

## Remaining Backend & Build Requirements

- **Real Authentication / SMS OTP Provider:** No external SMS/OTP provider (e.g., Twilio Verify, MSG91, Firebase Auth) is currently connected. The app fails closed and honestly reports `Not Configured` in the Security & Privacy panel while keeping Offline Guest mode and all emergency guides/112 calling fully usable.
- **Android Hardware Build & Instrumentation:** This web container does not include Android SDK/Gradle. Native Kotlin compilation, R8 release builds, and hardware Keystore/BLE tests must be run locally in Android Studio using the packaged project ZIP.

## PoC Verification

Executed automated checks in the project container after the final code changes:

- `npx tsx scripts/security_tests.ts`: **11 passed, 0 failed**
  - Legacy plaintext ICE card migration & OTP cache cleanup verified.
  - No hardcoded personal account auto-logged in on fresh session.
  - Backdoor OTP `123456` rejected and fails closed without configured SMS backend.
  - Client-side `role`, `isPhoneVerified`, `accountStatus`, and `phone` self-escalation blocked in `updateProfile()`.
  - `signOut(true)` wiped both session and ICE medical card.
  - Blocked `javascript:`, `data:`, `http:`, and SVG image payloads while allowing `https:`, `tel:`, and valid raster JPEG data URIs.
  - Log redaction stripped email, phone number, OTP, and token patterns.
  - Rejected out-of-bounds, zero-checksum, oversized, non-base64, non-JPEG, and replayed BLE mesh packets.
  - Verified AES-256-GCM unique IV generation, tampered ciphertext rejection, record-swap (AAD mismatch) rejection, and missing/wrong-key rejection.
  - Verified Android XML/Kotlin/ProGuard hardening rules and `server.ts` security controls statically.
- `npx tsx scripts/test_chatbot_multilingual.ts`: **42 passed, 0 failed** (no regressions in the 1,000-record offline multilingual Disaster Knowledge Base).
- `compile_applet` & `lint_applet`: run after fixing `conversationDb.ts` role union literals (see final verification).
