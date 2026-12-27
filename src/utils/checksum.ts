/**
 * THE ALERTER — Checksum & Packet Verification Utilities
 *
 * Implements Adler-32 and CRC-32 checksum algorithms used by the
 * BitChat peer-to-peer transport protocol and image chunk transfer layer.
 */

/**
 * Calculates an Adler-32 checksum for a Uint8Array or string.
 * Used for fast integrity checks across BLE MTU-fragmented packets.
 */
export function calculateAdler32(data: Uint8Array | string): number {
  const MOD_ADLER = 65521;
  let a = 1;
  let b = 0;

  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data;

  for (let i = 0; i < bytes.length; i++) {
    a = (a + bytes[i]) % MOD_ADLER;
    b = (b + a) % MOD_ADLER;
  }

  return ((b << 16) | a) >>> 0;
}

/**
 * Calculates a CRC-32 checksum for binary data
 */
export function calculateCrc32(data: Uint8Array): number {
  let crc = 0 ^ -1;

  for (let i = 0; i < data.length; i++) {
    let byte = data[i];
    for (let j = 0; j < 8; j++) {
      const bit = (byte ^ crc) & 1;
      crc >>>= 1;
      if (bit) {
        crc ^= 0xedb88320;
      }
      byte >>>= 1;
    }
  }

  return (crc ^ -1) >>> 0;
}

/**
 * Verifies if incoming packet payload matches expected checksum
 */
export function verifyPacketChecksum(payload: Uint8Array, expectedChecksum: number): boolean {
  return calculateAdler32(payload) === expectedChecksum;
}
