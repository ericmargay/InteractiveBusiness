// Passphrase-based encryption for saved sessions that contain confidential client data.
// AES-GCM 256 with a PBKDF2-SHA256 derived key (310k iterations). WebCrypto only.
const enc = new TextEncoder();
const dec = new TextDecoder();
const b64 = (buf: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export interface EncryptedPayload {
  v: 1;
  alg: 'AES-GCM';
  kdf: 'PBKDF2-SHA256';
  iter: number;
  salt: string;
  iv: string;
  data: string;
}

async function deriveKey(passphrase: string, salt: Uint8Array, iter: number) {
  const base = await crypto.subtle.importKey('raw', enc.encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations: iter, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function encryptJSON(value: unknown, passphrase: string): Promise<EncryptedPayload> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const iter = 310_000;
  const key = await deriveKey(passphrase, salt, iter);
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv as BufferSource }, key, enc.encode(JSON.stringify(value)));
  return { v: 1, alg: 'AES-GCM', kdf: 'PBKDF2-SHA256', iter, salt: b64(salt), iv: b64(iv), data: b64(data) };
}

export async function decryptJSON<T = unknown>(payload: EncryptedPayload, passphrase: string): Promise<T> {
  const key = await deriveKey(passphrase, unb64(payload.salt), payload.iter);
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(payload.iv) as BufferSource }, key, unb64(payload.data) as BufferSource);
  return JSON.parse(dec.decode(plain)) as T;
}
