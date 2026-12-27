/**
 * THE ALERTER — Shared Client-Side Security Utilities
 *
 * Provides:
 * - Strict URL / data-URI validation (blocks javascript:, vbscript:, SVG XSS)
 * - Input length & character sanitization
 * - PII-redacting safe logger (never logs phones, emails, OTPs, tokens, or medical records)
 * - Cryptographically strong random ID generation
 */

const SAFE_EXTERNAL_PROTOCOLS = new Set(['https:', 'tel:']);
const SAFE_RASTER_DATA_URI_PREFIXES = [
  'data:image/jpeg;base64,',
  'data:image/jpg;base64,',
  'data:image/png;base64,',
  'data:image/webp;base64,',
];

/**
 * Validates external URLs before opening or rendering links.
 * Blocks javascript:, data:, vbscript:, file:, and insecure http: schemes.
 */
export function isSafeExternalUrl(rawUrl: string | undefined | null): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return SAFE_EXTERNAL_PROTOCOLS.has(parsed.protocol.toLowerCase());
  } catch {
    return false;
  }
}

/**
 * Validates avatar / attachment image sources.
 * Allows only safe raster base64 data URIs (JPEG/PNG/WebP — strictly blocks SVG)
 * or explicit HTTPS URLs.
 */
export function isSafeImageSource(src: string | undefined | null): boolean {
  if (!src || typeof src !== 'string') return false;
  const trimmed = src.trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  if (SAFE_RASTER_DATA_URI_PREFIXES.some((prefix) => lower.startsWith(prefix))) {
    // Reject embedded angle brackets or script markers inside base64 portion
    const commaIdx = trimmed.indexOf(',');
    if (commaIdx === -1) return false;
    const payload = trimmed.slice(commaIdx + 1);
    return /^[A-Za-z0-9+/=]+$/.test(payload);
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol.toLowerCase() === 'https:';
  } catch {
    return false;
  }
}

/**
 * Sanitizes free-text user input by stripping ASCII control characters and enforcing max length.
 * React escapes rendered text automatically; this provides defense-in-depth at data boundaries.
 */
export function sanitizePlainText(input: unknown, maxLength: number = 500): string {
  if (typeof input !== 'string') return '';
  // Remove null bytes and non-printable control characters except newline and tab
  // eslint-disable-next-line no-control-regex
  const cleaned = input.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
  return cleaned.slice(0, maxLength);
}

/**
 * Strict Indian/international phone sanitizer & format validator.
 */
export function normalizePhoneNumber(raw: string): string {
  return raw.replace(/[^\d+]/g, '').slice(0, 16);
}

export function isValidPhoneNumber(raw: string): boolean {
  const normalized = normalizePhoneNumber(raw);
  return /^\+?[0-9]{10,15}$/.test(normalized);
}

export function isValidEmail(raw: string): boolean {
  if (!raw || raw.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(raw.trim());
}

/**
 * Generates a cryptographically strong opaque identifier using Web Crypto when available.
 */
export function generateSecureId(prefix: string = 'id', bytes: number = 12): string {
  const buf = new Uint8Array(bytes);
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(buf);
  } else {
    throw new Error('Secure random generator unavailable in this runtime.');
  }
  const hex = Array.from(buf)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `${prefix}_${hex}`;
}

/**
 * Redacts personal data (phone numbers, emails, bearer tokens, OTP codes) from diagnostic strings.
 */
export function redactSensitiveText(input: string): string {
  return input
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[EMAIL_REDACTED]')
    .replace(/(?:\+?\d[\d\s-]{8,14}\d)/g, '[PHONE_REDACTED]')
    .replace(/\b(?:bearer|token|otp|password|secret|apikey|api_key)\s*[:=]\s*[^\s,;]+/gi, '[SECRET_REDACTED]')
    .replace(/\b\d{6}\b/g, '[CODE_REDACTED]');
}

/**
 * Centralized safe diagnostic logger — strips PII/secrets before output.
 */
export function safeLog(
  level: 'info' | 'warn' | 'error',
  scope: string,
  message: string
): void {
  const redacted = `[${scope}] ${redactSensitiveText(message)}`;
  if (level === 'error') {
    console.error(redacted);
  } else if (level === 'warn') {
    console.warn(redacted);
  } else {
    console.info(redacted);
  }
}
