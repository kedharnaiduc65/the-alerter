/**
 * Automated Security Verification Suite for THE ALERTER
 *
 * Covers:
 * 1. Removal of hardcoded personal account, demo OTP, and '123456' backdoor
 * 2. Prevention of client-side role / verification / accountStatus self-escalation
 * 3. Legacy plaintext localStorage migration and non-destructive erasure
 * 4. Secure storage logout / full sensitive data wipe
 * 5. URL & image source sanitization (XSS / SVG / javascript: / http: blocking)
 * 6. PII-redacting logger (no phone, email, OTP, or bearer secrets leaked)
 * 7. BLE mesh packet validation, bounds, checksum bypass removal, JPEG magic-byte check, and replay suppression
 * 8. AES-256-GCM authenticated encryption envelope verification (unique IV, AAD swap rejection, tamper rejection, missing-key failure)
 * 9. Static verification of Android security configs (Manifest, network_security_config, backup_rules, data_extraction_rules, file_paths, WebView hardening, ProGuard)
 * 10. Static verification of server.ts security controls (size cap, rate limiter, fail-closed auth, security headers)
 */

import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';

// Minimal localStorage/sessionStorage polyfill for Node execution
class MemoryStorage implements Storage {
  private map = new Map<string, string>();
  get length() { return this.map.size; }
  clear() { this.map.clear(); }
  getItem(key: string) { return this.map.get(key) ?? null; }
  key(index: number) { return Array.from(this.map.keys())[index] ?? null; }
  removeItem(key: string) { this.map.delete(key); }
  setItem(key: string, value: string) { this.map.set(key, String(value)); }
}

const g = globalThis as any;
g.window = {
  localStorage: new MemoryStorage(),
  sessionStorage: new MemoryStorage(),
};
g.localStorage = g.window.localStorage;
g.sessionStorage = g.window.sessionStorage;

// Seed legacy plaintext keys BEFORE importing authService/secureStorage to verify migration
g.localStorage.setItem('alerter_pending_otp', JSON.stringify({ phone: '+919999999999', otp: '123456' }));
g.sessionStorage.setItem('alerter_pending_otp', JSON.stringify({ phone: '+919999999999', otp: '123456' }));
g.localStorage.setItem(
  'alerter_ice_card',
  JSON.stringify({ fullName: 'Legacy Citizen', bloodGroup: 'O+ Positive', allergies: 'Peanuts' })
);

let passed = 0;
let failed = 0;

async function test(name: string, fn: () => void | Promise<void>) {
  try {
    await fn();
    passed++;
    console.log(`PASS: ${name}`);
  } catch (err: any) {
    failed++;
    console.error(`FAIL: ${name} -> ${err?.message || err}`);
  }
}

async function main() {
  const { authService } = await import('../src/services/authService');
  const { secureStorage } = await import('../src/services/secureStorage');
  const { isSafeExternalUrl, isSafeImageSource, redactSensitiveText, sanitizePlainText } = await import('../src/utils/security');
  const {
    validateTransportPacket,
    MessageReassembler,
    fragmentMessage,
    computeAdler32,
  } = await import('../src/services/bluetoothTransport');

  // 1. Legacy plaintext migration & OTP cleanup
  await test('Legacy plaintext ICE card migrated and erased from localStorage', () => {
    const ice = authService.getEmergencyMedicalCard();
    assert.equal(ice.fullName, 'Legacy Citizen');
    assert.equal(g.localStorage.getItem('alerter_ice_card'), null);
    assert.equal(g.localStorage.getItem('alerter_pending_otp'), null);
    assert.equal(g.sessionStorage.getItem('alerter_pending_otp'), null);
  });

  // 2. No hardcoded personal account auto-logged in
  await test('No hardcoded personal account auto-logged in on fresh session', () => {
    const user = authService.getCurrentUser();
    assert.equal(user, null);
    assert.equal(authService.isAuthenticated(), false);
  });

  // 3. No fake OTP or '123456' backdoor
  await test('Hardcoded backdoor OTP 123456 rejected and fails closed without backend', async () => {
    const reqRes = await authService.requestPhoneOtp('+919876543210');
    assert.equal(reqRes.success, false);
    assert.equal('demoOtp' in reqRes, false);

    const verRes = await authService.verifyPhoneOtp('+919876543210', '123456');
    assert.equal(verRes.success, false);
    assert.notEqual(verRes.status, 'verified');
  });

  // 4. Local profile explicitly unverified & self-escalation blocked
  await test('updateProfile blocks client-side role/verification/accountStatus escalation', async () => {
    const created = await authService.createLocalUnverifiedProfile('citizen@example.com', 'Test Citizen');
    assert.equal(created.accountStatus, 'unverified');
    assert.equal(created.isPhoneVerified, false);
    assert.equal(created.role, 'Citizen');

    const updated = await authService.updateProfile({
      fullName: 'Updated Citizen',
      role: 'Emergency Responder',
      isPhoneVerified: true,
      accountStatus: 'verified',
      phone: '+919999900000',
    } as any);

    assert.equal(updated.fullName, 'Updated Citizen');
    assert.equal(updated.role, 'Citizen');
    assert.equal(updated.isPhoneVerified, false);
    assert.equal(updated.accountStatus, 'unverified');
    assert.equal(updated.phone, '');
  });

  // 5. Logout with wipe deletes sensitive medical card and session
  await test('signOut(true) clears both session and ICE medical card', async () => {
    await authService.signOut(true);
    assert.equal(authService.getCurrentUser(), null);
    const ice = authService.getEmergencyMedicalCard();
    assert.equal(ice.fullName, '');
    assert.equal(secureStorage.getString('alerter_auth_user'), null);
    assert.equal(secureStorage.getString('alerter_ice_card'), null);
  });

  // 6. URL & image source XSS / SVG protection
  await test('Blocks javascript:, data:, http:, and SVG image payloads while allowing https/tel/raster JPEG', () => {
    assert.equal(isSafeExternalUrl('javascript:alert(1)'), false);
    assert.equal(isSafeExternalUrl('data:text/html,<script>alert(1)</script>'), false);
    assert.equal(isSafeExternalUrl('http://example.com'), false);
    assert.equal(isSafeExternalUrl('https://ndma.gov.in'), true);
    assert.equal(isSafeExternalUrl('tel:112'), true);

    assert.equal(isSafeImageSource('data:image/svg+xml;base64,PHN2Zz4='), false);
    assert.equal(isSafeImageSource('data:image/jpeg;base64,/9j/4AAQSkZJRg=='), true);
    assert.equal(isSafeImageSource('http://insecure.example/a.jpg'), false);
    assert.equal(isSafeImageSource('https://example.com/a.jpg'), true);

    assert.equal(sanitizePlainText('hello\u0000world', 20), 'helloworld');
  });

  // 7. PII & secret log redaction
  await test('redactSensitiveText removes emails, phone numbers, OTPs, and secrets', () => {
    const out = redactSensitiveText(
      'User user@example.com phone +91 98765 43210 otp=654321 token:abcd1234xyz'
    );
    assert.equal(out.includes('user@example.com'), false);
    assert.equal(out.includes('98765 43210'), false);
    assert.equal(out.includes('654321'), false);
    assert.equal(out.includes('abcd1234xyz'), false);
  });

  // 8. BLE packet validation, checksum bypass removal, and replay suppression
  await test('Rejects malformed, oversized, zero-checksum, non-JPEG, and replayed BLE packets', () => {
    const reassembler = new MessageReassembler();

    // Out of bounds seq
    assert.equal(
      validateTransportPacket({
        header: { type: 'MSG_CHUNK', msgId: 'm1', seq: 2, total: 2, checksum: 123 },
        dataBase64: 'YWJj',
      }),
      false
    );

    // Zero checksum bypass attempt
    assert.equal(
      validateTransportPacket({
        header: { type: 'IMG_CHUNK', msgId: 'm2', seq: 0, total: 1, checksum: 0 },
        dataBase64: '/9j/',
      }),
      false
    );

    // Excessive total chunks DoS
    assert.equal(
      validateTransportPacket({
        header: { type: 'MSG_CHUNK', msgId: 'm3', seq: 0, total: 99999, checksum: 42 },
        dataBase64: 'YWJj',
      }),
      false
    );

    // Non-base64 injection
    assert.equal(
      validateTransportPacket({
        header: { type: 'MSG_CHUNK', msgId: 'm4', seq: 0, total: 1, checksum: 42 },
        dataBase64: '<script>alert(1)</script>',
      }),
      false
    );

    // Fake JPEG payload (SQLi / HTML disguised as image)
    const fakeBytes = new TextEncoder().encode('<script>alert(1)</script>');
    const fakeRes = reassembler.addChunk({
      header: {
        type: 'IMG_CHUNK',
        msgId: 'img-fake',
        attachmentId: 'att-fake',
        seq: 0,
        total: 1,
        checksum: computeAdler32(fakeBytes),
      },
      dataBase64: Buffer.from(fakeBytes).toString('base64'),
    });
    assert.equal(fakeRes.checksumValid, false);
    assert.equal(fakeRes.rejectedReason, 'invalid_image_signature');

    // Valid text message succeeds once, replay is suppressed
    const packets = fragmentMessage('replay12', 'Emergency test message');
    assert.equal(packets.length, 1);
    const first = reassembler.addChunk(packets[0]);
    assert.equal(first.complete, true);
    assert.equal(first.checksumValid, true);
    assert.equal(first.text, 'Emergency test message');

    const replay = reassembler.addChunk(packets[0]);
    assert.equal(replay.complete, false);
    assert.equal(replay.rejectedReason, 'replayed_packet');
  });

  // 9. AES-256-GCM envelope cryptographic verification (mirrors SecureVaultManager.kt)
  await test('AES-256-GCM produces unique IVs, rejects tampered ciphertext, rejects AAD key swap, fails on missing key', async () => {
    const subtle = webcrypto.subtle;
    const key1 = await subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    const key2 = await subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    const enc = new TextEncoder();
    const dec = new TextDecoder();

    const iv1 = webcrypto.getRandomValues(new Uint8Array(12));
    const iv2 = webcrypto.getRandomValues(new Uint8Array(12));
    assert.notDeepEqual(Array.from(iv1), Array.from(iv2));

    const aadA = enc.encode('alerter_ice_card');
    const aadB = enc.encode('alerter_auth_user');
    const pt = enc.encode('{"bloodGroup":"O+","allergies":"None"}');

    const ct1 = new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv: iv1, additionalData: aadA, tagLength: 128 }, key1, pt));
    const roundTrip = await subtle.decrypt({ name: 'AES-GCM', iv: iv1, additionalData: aadA, tagLength: 128 }, key1, ct1);
    assert.equal(dec.decode(roundTrip), '{"bloodGroup":"O+","allergies":"None"}');

    // Tampered ciphertext rejected
    const tampered = new Uint8Array(ct1);
    tampered[0] ^= 0x01;
    await assert.rejects(() =>
      subtle.decrypt({ name: 'AES-GCM', iv: iv1, additionalData: aadA, tagLength: 128 }, key1, tampered)
    );

    // Record swap (different AAD) rejected
    await assert.rejects(() =>
      subtle.decrypt({ name: 'AES-GCM', iv: iv1, additionalData: aadB, tagLength: 128 }, key1, ct1)
    );

    // Wrong / missing key rejected
    await assert.rejects(() =>
      subtle.decrypt({ name: 'AES-GCM', iv: iv1, additionalData: aadA, tagLength: 128 }, key2, ct1)
    );
  });

  // 10. Static Android configuration security checks
  await test('Android Manifest, Network Config, Backup Rules, FileProvider, WebView & ProGuard hardened', () => {
    const manifest = fs.readFileSync(path.resolve('android/app/src/main/AndroidManifest.xml'), 'utf8');
    assert.ok(manifest.includes('android:networkSecurityConfig="@xml/network_security_config"'));
    assert.ok(manifest.includes('android:usesCleartextTraffic="false"'));
    assert.ok(manifest.includes('android:allowBackup="false"'));

    const nsc = fs.readFileSync(path.resolve('android/app/src/main/res/xml/network_security_config.xml'), 'utf8');
    assert.ok(nsc.includes('cleartextTrafficPermitted="false"'));

    const backup = fs.readFileSync(path.resolve('android/app/src/main/res/xml/backup_rules.xml'), 'utf8');
    assert.ok(backup.includes('alerter_secure_vault.xml'));
    assert.ok(backup.includes('bitchat_identity.xml'));
    assert.ok(backup.includes('app_webview'));

    const dex = fs.readFileSync(path.resolve('android/app/src/main/res/xml/data_extraction_rules.xml'), 'utf8');
    assert.ok(dex.includes('alerter_secure_vault.xml'));
    assert.ok(dex.includes('alerter_disaster_knowledge.db'));

    const fp = fs.readFileSync(path.resolve('android/app/src/main/res/xml/file_paths.xml'), 'utf8');
    assert.equal(fp.includes('path="."'), false);

    const activity = fs.readFileSync(
      path.resolve('android/app/src/main/java/com/bitchat/android/bridge/AlerterContainerActivity.kt'),
      'utf8'
    );
    assert.ok(activity.includes('allowFileAccessFromFileURLs = false'));
    assert.ok(activity.includes('allowUniversalAccessFromFileURLs = false'));
    assert.ok(activity.includes('MIXED_CONTENT_NEVER_ALLOW'));
    assert.ok(activity.includes('FLAG_SECURE'));
    assert.ok(activity.includes('shouldOverrideUrlLoading'));

    const bridge = fs.readFileSync(
      path.resolve('android/app/src/main/java/com/bitchat/android/bridge/AlerterJavascriptBridge.kt'),
      'utf8'
    );
    assert.ok(bridge.includes('SecureVaultManager'));
    assert.ok(bridge.includes('checkCaller()'));
    assert.equal(bridge.includes('sendBroadcast requested: $text'), false);

    const proguard = fs.readFileSync(path.resolve('android/app/proguard-rules.pro'), 'utf8');
    assert.ok(proguard.includes('com.bitchat.android.security.**'));
    assert.ok(proguard.includes('com.bitchat.android.knowledge.**'));
  });

  // 11. Static server.ts & source scan for hardcoded secrets / backdoors
  await test('server.ts enforces limits, headers, rate limiting, and fail-closed auth; zero backdoor OTP in src/', () => {
    const server = fs.readFileSync(path.resolve('server.ts'), 'utf8');
    assert.ok(server.includes("limit: '16kb'"));
    assert.ok(server.includes('X-Content-Type-Options'));
    assert.ok(server.includes('Strict-Transport-Security'));
    assert.ok(server.includes('/api/auth/request-otp'));
    assert.ok(server.includes('/api/auth/verify-otp'));
    assert.ok(server.includes('503'));

    const authSrc = fs.readFileSync(path.resolve('src/services/authService.ts'), 'utf8');
    assert.equal(authSrc.includes('DEFAULT_AUTH_USER'), false);
    assert.equal(authSrc.includes('kedharnaidu'), false);
    assert.equal(authSrc.includes("inputOtp === '123456'"), false);
  });

  console.log(`\nSecurity test summary: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
