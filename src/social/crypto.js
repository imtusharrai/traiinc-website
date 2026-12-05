/**
 * src/social/crypto.js
 *
 * AES-256-GCM encryption/decryption for social API credentials stored in D1,
 * plus PKCE S256 & HMAC-SHA256 webhook signing helpers using Web Crypto.
 */

const TEST_ONLY_KEY_B64 = "dHJhaWluYy10ZXN0LW9ubHktMzJieXRlLWtleS0wMQ==";

function bytesToBase64(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function base64ToBytes(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

export function bytesToBase64Url(bytes) {
  return bytesToBase64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function importAesKey(env) {
  let rawSecret = env?.SOCIAL_ENCRYPTION_KEY;
  if (!rawSecret) {
    if (env?.ENVIRONMENT === "test") {
      rawSecret = TEST_ONLY_KEY_B64;
    } else {
      throw new Error("SOCIAL_ENCRYPTION_KEY Worker secret is not configured");
    }
  }

  let keyBytes;
  if (/^[0-9a-f]{64}$/i.test(rawSecret.trim())) {
    const hex = rawSecret.trim();
    keyBytes = new Uint8Array(32);
    for (let i = 0; i < 32; i++) {
      keyBytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    }
  } else {
    try {
      const decoded = base64ToBytes(rawSecret.trim());
      if (decoded.length === 32) {
        keyBytes = decoded;
      }
    } catch (_) {}
  }

  if (!keyBytes) {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(rawSecret));
    keyBytes = new Uint8Array(digest);
  }

  return crypto.subtle.importKey("raw", keyBytes, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}

export async function encryptCredentials(env, obj) {
  const key = await importAesKey(env);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plaintext = new TextEncoder().encode(JSON.stringify(obj || {}));
  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plaintext);
  return `v1.${bytesToBase64Url(iv)}.${bytesToBase64Url(new Uint8Array(ciphertext))}`;
}

export async function decryptCredentials(env, encoded) {
  if (!encoded) return {};
  const parts = String(encoded).split(".");
  if (parts.length !== 3 || parts[0] !== "v1") {
    throw new Error("Unsupported encrypted credentials envelope");
  }
  const b64 = s => s.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (s.length % 4)) % 4);
  const iv = base64ToBytes(b64(parts[1]));
  const ciphertext = base64ToBytes(b64(parts[2]));
  const key = await importAesKey(env);
  const plainBuf = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ciphertext);
  return JSON.parse(new TextDecoder().decode(plainBuf));
}

export async function generatePkcePair() {
  const verifier = bytesToBase64Url(crypto.getRandomValues(new Uint8Array(32)));
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  const challenge = bytesToBase64Url(new Uint8Array(digest));
  return { verifier, challenge };
}

export async function signHmacSha256Hex(secret, payload) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(String(secret)),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(String(payload)));
  return Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, "0")).join("");
}
