/**
 * Kryptografie-Bausteine (Web Crypto API, läuft im Browser und in Node ≥ 20).
 * – Passwörter: PBKDF2-SHA-256, 310 000 Runden, 16 Byte Salt (OWASP-Empfehlung)
 * – Zwei-Faktor: TOTP nach RFC 6238 (30 s, 6 Stellen, SHA-1) – kompatibel mit
 *   Google Authenticator, Authy, 1Password, Microsoft Authenticator usw.
 * – Wiederherstellungscodes: nur als SHA-256-Hash gespeichert
 *
 * In Produktion übernimmt Supabase Auth das Hashing (bcrypt) und die TOTP-Faktoren;
 * diese Funktionen sichern den Demo-Modus ab und werden in Tests geprüft.
 */

export const PBKDF2_ITERATIONS = 310_000;
const enc = new TextEncoder();
const subtle = () => globalThis.crypto.subtle;

export const randomBytes = (n: number) => globalThis.crypto.getRandomValues(new Uint8Array(n));

export const toB64 = (b: Uint8Array) => btoa(String.fromCharCode(...b));
export const fromB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const toHex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");

/** Vergleich in konstanter Zeit (keine Rückschlüsse über die Laufzeit) */
export function safeEqual(a: string, b: string) {
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

export async function hashPassword(password: string, saltB64?: string, iterations = PBKDF2_ITERATIONS) {
  const salt = saltB64 ? fromB64(saltB64) : randomBytes(16);
  const key = await subtle().importKey("raw", enc.encode(password.normalize("NFKC")), "PBKDF2", false, ["deriveBits"]);
  const bits = await subtle().deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256);
  return { salt: toB64(salt), hash: toB64(new Uint8Array(bits)), iterations };
}

export async function verifyPassword(password: string, stored: { salt: string; hash: string; iterations: number }) {
  const { hash } = await hashPassword(password, stored.salt, stored.iterations);
  return safeEqual(hash, stored.hash);
}

export async function sha256Hex(text: string) {
  return toHex(await subtle().digest("SHA-256", enc.encode(text)));
}

/* ───────────── Base32 (RFC 4648) ───────────── */
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export function base32Encode(bytes: Uint8Array) {
  let bits = 0, value = 0, out = "";
  for (const b of bytes) {
    value = (value << 8) | b;
    bits += 8;
    while (bits >= 5) {
      out += B32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  return out;
}
export function base32Decode(s: string) {
  const clean = s.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = 0, value = 0;
  const out: number[] = [];
  for (const c of clean) {
    value = (value << 5) | B32.indexOf(c);
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}

/* ───────────── TOTP (RFC 6238) ───────────── */
export const newTotpSecret = () => base32Encode(randomBytes(20));

export async function totp(secret: string, at = Date.now(), step = 30, digits = 6) {
  const counter = Math.floor(at / 1000 / step);
  const msg = new Uint8Array(8);
  new DataView(msg.buffer).setUint32(4, counter >>> 0);
  new DataView(msg.buffer).setUint32(0, Math.floor(counter / 2 ** 32));
  const key = await subtle().importKey("raw", base32Decode(secret), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const h = new Uint8Array(await subtle().sign("HMAC", key, msg));
  const o = h[h.length - 1] & 15;
  const code = (((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % 10 ** digits;
  return String(code).padStart(digits, "0");
}

/** Prüft einen Code mit ±1 Zeitfenster Toleranz (Uhr-Abweichung) */
export async function verifyTotp(secret: string, code: string, at = Date.now()) {
  const c = code.replace(/\s/g, "");
  if (!/^\d{6}$/.test(c)) return false;
  for (const d of [0, -1, 1]) if (safeEqual(await totp(secret, at + d * 30_000), c)) return true;
  return false;
}

export const otpauthUri = (secret: string, account: string, issuer = "Harem24") =>
  `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(account)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;

/** 10 Wiederherstellungscodes im Format xxxx-xxxx */
export function newRecoveryCodes(n = 10) {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  return Array.from({ length: n }, () => {
    const b = randomBytes(8);
    const s = [...b].map((x) => alphabet[x % alphabet.length]).join("");
    return `${s.slice(0, 4)}-${s.slice(4)}`;
  });
}
