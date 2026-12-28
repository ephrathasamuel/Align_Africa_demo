// The parts of security a browser can really do: a fingerprint, a sealed list, a six digit code and a locked file.
// The official system keeps the keys on a server. Here everything runs in this browser.
const K = Uint32Array.from({ length: 64 }, (_, i) => { let n = 2, c = -1; for (;; n++) { let p = true; for (let d = 2; d * d <= n; d++) if (n % d === 0) { p = false; break } if (p && ++c === i) break } return (Math.cbrt(n) % 1) * 2 ** 32 })
const utf = (s: string) => new TextEncoder().encode(s)
export const hex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
/** SHA-256, written out so that a rule can use it without waiting. Checked against the published test values. */
export function sha(m: Uint8Array): Uint8Array {
  const H = Uint32Array.of(0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19), len = ((m.length + 8) >> 6) * 64 + 64, b = new Uint8Array(len), v = new DataView(b.buffer), w = new Uint32Array(64), r = (x: number, n: number) => (x >>> n) | (x << (32 - n))
  b.set(m); b[m.length] = 0x80; v.setUint32(len - 8, Math.floor(m.length / 2 ** 29)); v.setUint32(len - 4, m.length << 3)
  for (let o = 0; o < len; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = v.getUint32(o + i * 4)
    for (let i = 16; i < 64; i++) { const x = w[i - 15], y = w[i - 2]; w[i] = w[i - 16] + (r(x, 7) ^ r(x, 18) ^ (x >>> 3)) + w[i - 7] + (r(y, 17) ^ r(y, 19) ^ (y >>> 10)) }
    let [a, c, d, e, f, g, h, k] = H
    for (let i = 0; i < 64; i++) { const t = (k + (r(f, 6) ^ r(f, 11) ^ r(f, 25)) + ((f & g) ^ (~f & h)) + K[i] + w[i]) | 0, u = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & c) ^ (a & d) ^ (c & d))) | 0; k = h; h = g; g = f; f = (e + t) | 0; e = d; d = c; c = a; a = (t + u) | 0 }
    ;[a, c, d, e, f, g, h, k].forEach((x, i) => { H[i] += x })
  }
  const out = new Uint8Array(32), q = new DataView(out.buffer); H.forEach((x, i) => q.setUint32(i * 4, x)); return out
}
export const print = (s: string) => hex(sha(utf(s)))
export function hmac(key: Uint8Array, msg: Uint8Array) {
  const k = new Uint8Array(64); k.set(key.length > 64 ? sha(key) : key)
  const pad = (x: number, m: Uint8Array) => { const o = new Uint8Array(64 + m.length); o.set(k.map((y) => y ^ x)); o.set(m, 64); return sha(o) }
  return pad(0x5c, pad(0x36, msg))
}
export const sign = (key: string, msg: string) => hex(hmac(utf(key), utf(msg)))

// ---- the six digits that change every 30 seconds (RFC 6238 with SHA-256)
export const STEP = 30
export function code(secret: string, ms: number) {
  const n = new Uint8Array(8); new DataView(n.buffer).setUint32(4, Math.floor(ms / 1000 / STEP)); const h = hmac(utf(secret), n), o = h[31] & 15
  return String((((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % 1e6).padStart(6, '0')
}
/** The code of now, and the one before it for a slow hand. */
export const codeFits = (secret: string, ms: number, typed: string) => [0, 1].some((n) => code(secret, ms - n * STEP * 1000) === typed.replace(/\s/g, ''))

// ---- a list nobody can change unseen: each seal holds the line and the seal before it
export const seal = (before: string, line: unknown) => print(before + JSON.stringify(line))
export function firstBroken(lines: unknown[], seals: string[]) { let p = ''; for (let i = 0; i < seals.length; i++) { if (i >= lines.length) return i; p = seal(p, lines[i]); if (p !== seals[i]) return i } return -1 }

// ---- a locked file: the password becomes a key (PBKDF2), the key locks the text (AES-GCM, 256 bit)
export const ROUNDS = 600000
const b64 = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s) }, un64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
export interface Locked { file: 'alignAfrica locked copy'; v: 1; key: string; rounds: number; salt: string; iv: string; data: string }
const keyOf = async (password: string, salt: Uint8Array, rounds: number) => crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations: rounds }, await crypto.subtle.importKey('raw', utf(password) as BufferSource, 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
export async function lock(text: string, password: string): Promise<Locked> {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), k = await keyOf(password, salt, ROUNDS)
  return { file: 'alignAfrica locked copy', v: 1, key: 'PBKDF2 SHA-256, AES-GCM 256', rounds: ROUNDS, salt: b64(salt), iv: b64(iv), data: b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv as BufferSource }, k, utf(text) as BufferSource))) }
}
/** Gives null when the password is wrong or one letter of the file was changed. */
export async function unlock(f: Locked, password: string): Promise<string | null> {
  try { if (f.file !== 'alignAfrica locked copy' || !(f.rounds >= 1e5 && f.rounds <= 5e6)) return null; return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(f.iv) as BufferSource }, await keyOf(password, un64(f.salt), f.rounds), un64(f.data) as BufferSource)) } catch { return null }
}
/** One line of text as it would lie in a stolen database. The key is made for this moment and thrown away. */
export async function scramble(text: string) {
  const k = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt']), iv = crypto.getRandomValues(new Uint8Array(12)); return b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv as BufferSource }, k, utf(text) as BufferSource)))
}
