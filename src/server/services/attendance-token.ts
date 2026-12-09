import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/** The QR code changes every 30 seconds so a photographed code stops working within about a minute. */
export const QR_WINDOW_SECONDS = 30;

export function newSessionSecret(): string {
  return randomBytes(32).toString("base64url");
}

export function windowOf(now: Date): number {
  return Math.floor(now.getTime() / 1000 / QR_WINDOW_SECONDS);
}

function sign(secret: string, sessionId: string, window: number): string {
  return createHmac("sha256", secret).update(`${sessionId}.${window}`).digest("base64url").slice(0, 22);
}

export function createQrToken(secret: string, sessionId: string, now: Date): { token: string; expiresAt: Date } {
  const window = windowOf(now);
  return { token: `${sessionId}.${window}.${sign(secret, sessionId, window)}`, expiresAt: new Date((window + 1) * QR_WINDOW_SECONDS * 1000) };
}

/** Splits the unauthenticated part of a token so the session can be loaded before the signature is checked. */
export function parseQrToken(token: string): { sessionId: string; window: number; signature: string } | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [sessionId, rawWindow, signature] = parts;
  const window = Number(rawWindow);
  if (!sessionId || !Number.isInteger(window) || !signature) return null;
  return { sessionId, window, signature };
}

/** Accepts the current and the previous window to tolerate scan delay and clock skew. */
export function verifyQrToken(secret: string, parsed: { sessionId: string; window: number; signature: string }, now: Date): boolean {
  const current = windowOf(now);
  if (parsed.window !== current && parsed.window !== current - 1) return false;
  const expected = Buffer.from(sign(secret, parsed.sessionId, parsed.window));
  const given = Buffer.from(parsed.signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
