import { describe, expect, it } from "vitest";
import { createQrToken, newSessionSecret, parseQrToken, QR_WINDOW_SECONDS, verifyQrToken } from "./attendance-token";

const secret = newSessionSecret();
const t0 = new Date("2026-12-10T05:00:10.000Z");
const verify = (token: string, at: Date, s = secret) => { const p = parseQrToken(token); return p ? verifyQrToken(s, p, at) : false; };

describe("rotating QR token", () => {
  it("verifies in its own and the next window and expires after that", () => {
    const { token, expiresAt } = createQrToken(secret, "sess1", t0);
    expect(expiresAt.getTime() - t0.getTime()).toBeLessThanOrEqual(QR_WINDOW_SECONDS * 1000);
    expect(verify(token, t0)).toBe(true);
    expect(verify(token, new Date(t0.getTime() + QR_WINDOW_SECONDS * 1000))).toBe(true);
    expect(verify(token, new Date(t0.getTime() + 2 * QR_WINDOW_SECONDS * 1000))).toBe(false);
  });

  it("rejects tokens from the future, tampered signatures and other secrets", () => {
    const future = createQrToken(secret, "sess1", new Date(t0.getTime() + 5 * 60_000)).token;
    expect(verify(future, t0)).toBe(false);
    const { token } = createQrToken(secret, "sess1", t0);
    expect(verify(token.slice(0, -2) + "xx", t0)).toBe(false);
    expect(verify(token, t0, newSessionSecret())).toBe(false);
    expect(verify(token.replace("sess1", "sess2"), t0)).toBe(false);
  });

  it("parses only well-formed tokens", () => {
    for (const bad of ["", "a.b", "a.b.c.d", ".1.sig", "a.x.sig", "a.1."]) expect(parseQrToken(bad)).toBeNull();
    expect(parseQrToken("s.5.sig")).toEqual({ sessionId: "s", window: 5, signature: "sig" });
  });
});
