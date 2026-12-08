// totp: a small reference implementation of time-based one-time passwords (RFC 6238).
// Part of unslop-kit by Athul Iyju Jacob (https://github.com/aijacob). MIT.
// Node 20+, node:crypto only. Tested against the RFC 6238 test vectors.
// In production prefer a maintained library or your identity provider; use this to
// understand what a correct one does: window, replay guard and constant-time compare.
import crypto from "node:crypto";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function base32Encode(buffer) {
  let bits = 0, value = 0, out = "";
  for (const byte of buffer) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
      value &= (1 << bits) - 1; // keep only the bits not yet written
    }
  }
  if (bits > 0) out += ALPHABET[(value << (5 - bits)) & 31];
  return out;
}

export function base32Decode(text) {
  const clean = String(text).toUpperCase().replace(/[\s=-]/g, "");
  let bits = 0, value = 0;
  const out = [];
  for (const char of clean) {
    const index = ALPHABET.indexOf(char);
    if (index === -1) throw new Error("secret is not base32");
    value = (value << 5) | index;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
      value &= (1 << bits) - 1;
    }
  }
  return Buffer.from(out);
}

// 20 random bytes (160 bits), the size RFC 4226 recommends. Encrypt it before you store it.
export function generateSecret(bytes = 20) {
  return base32Encode(crypto.randomBytes(bytes));
}

// The URI an authenticator app reads from a QR code.
export function otpauthUri({ issuer, account, secret }) {
  const label = `${encodeURIComponent(issuer)}:${encodeURIComponent(account)}`;
  return `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
}

function hotp(key, counter, digits = 6, algorithm = "sha1") {
  const message = Buffer.alloc(8);
  message.writeBigUInt64BE(BigInt(counter));
  const mac = crypto.createHmac(algorithm, key).update(message).digest();
  const offset = mac[mac.length - 1] & 0x0f;
  const code = (mac.readUInt32BE(offset) & 0x7fffffff) % 10 ** digits;
  return String(code).padStart(digits, "0");
}

export function totp(secret, { time = Date.now(), step = 30, digits = 6, algorithm = "sha1" } = {}) {
  return hotp(base32Decode(secret), Math.floor(time / 1000 / step), digits, algorithm);
}

// Checks a 6-digit code. Accepts the current 30-second step and `window` steps either side
// to allow for clock drift. `lastUsedStep` is the step of the last code this account used:
// pass it in, and store the returned `step`, so a code can never be accepted twice.
// Rate-limit calls to this per account (see rate-limits.md).
export function verify(token, secret, { time = Date.now(), step = 30, window = 1, lastUsedStep = -1 } = {}) {
  const code = String(token).replace(/\s/g, "");
  if (!/^\d{6}$/.test(code)) return { ok: false };
  const key = base32Decode(secret);
  const current = Math.floor(time / 1000 / step);
  let matched = null;
  for (let drift = -window; drift <= window; drift++) {
    const candidate = hotp(key, current + drift);
    // Compare every candidate in constant time, without stopping at the first match.
    if (crypto.timingSafeEqual(Buffer.from(candidate), Buffer.from(code)) && matched === null) matched = current + drift;
  }
  if (matched === null || matched <= lastUsedStep) return { ok: false };
  return { ok: true, step: matched };
}

// Ten single-use recovery codes. Show them once, store only their hashes,
// and delete a hash when its code is used.
export function generateRecoveryCodes(count = 10) {
  return Array.from({ length: count }, () => {
    const raw = base32Encode(crypto.randomBytes(10)); // 80 bits
    return `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}-${raw.slice(12, 16)}`;
  });
}

export function hashRecoveryCode(code) {
  return crypto.createHash("sha256").update(String(code).toUpperCase().replace(/[\s-]/g, "")).digest("hex");
}
