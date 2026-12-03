/**
 * The admin session: one signed cookie, no database, no library.
 *
 * The payload is a JSON body with an expiry; the signature is HMAC-SHA256 over
 * that body keyed with AUTH_SECRET. Web Crypto is used on purpose: the same code
 * runs in middleware (edge) and in server actions (node).
 */
export const SESSION_COOKIE = "ll_admin";
export const SESSION_TTL_SECONDS = 8 * 60 * 60;

interface SessionPayload {
  /** Expiry, seconds since epoch. */
  exp: number;
}

function b64url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function unb64url(value: string): Uint8Array {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(padded + "=".repeat((4 - (padded.length % 4)) % 4));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function key(): Promise<CryptoKey> {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is not set");
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

export async function createSessionToken(now = Date.now()): Promise<string> {
  const payload: SessionPayload = { exp: Math.floor(now / 1000) + SESSION_TTL_SECONDS };
  const body = b64url(new TextEncoder().encode(JSON.stringify(payload)));
  const signature = await crypto.subtle.sign("HMAC", await key(), new TextEncoder().encode(body));
  return `${body}.${b64url(new Uint8Array(signature))}`;
}

export async function verifySessionToken(
  token: string | undefined,
  now = Date.now(),
): Promise<boolean> {
  if (!token) return false;
  const [body, signature] = token.split(".");
  if (!body || !signature) return false;
  try {
    const sig = unb64url(signature);
    const ok = await crypto.subtle.verify(
      "HMAC",
      await key(),
      sig.buffer as ArrayBuffer,
      new TextEncoder().encode(body),
    );
    if (!ok) return false;
    const payload = JSON.parse(new TextDecoder().decode(unb64url(body))) as SessionPayload;
    return typeof payload.exp === "number" && payload.exp * 1000 > now;
  } catch {
    return false;
  }
}
