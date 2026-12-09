import { describe, expect, it, vi } from "vitest";
import { buildEvent, parseDsn, SentryErrorReporter } from "./error-reporter";
import { scrubPath, scrubText } from "./scrub";

describe("scrubText", () => {
  it("removes emails, tokens, credentials and long numbers", () => {
    const input = "fail for budi@kampus.ac.id nim 2211010123 Bearer abc.def.ghi password=hunter2 postgresql://user:pass@host/db eyJhbGciOiJI.eyJzdWIiOiIx.sig123";
    const out = scrubText(input);
    for (const leak of ["budi@", "2211010123", "abc.def.ghi", "hunter2", "user:pass", "eyJhbGci"]) expect(out).not.toContain(leak);
  });

  it("drops query strings from paths", () => {
    expect(scrubPath("https://x.id/api/v1/tasks?email=a@b.id&token=zzz#frag")).toBe("/api/v1/tasks");
  });
});

describe("events", () => {
  it("contains no request, user, header or cookie data and scrubs the message", () => {
    const error = new Error("cannot reach db for budi@kampus.ac.id");
    const event = buildEvent(error, { route: "/api/v1/me?x=1", method: "GET", requestId: "r1" }, "production");
    const json = JSON.stringify(event);
    expect(json).not.toContain("budi@");
    expect(json).not.toContain("x=1");
    expect(event).not.toHaveProperty("request");
    expect(event).not.toHaveProperty("user");
    expect(event.tags).toMatchObject({ route: "/api/v1/me", method: "GET", request_id: "r1" });
  });

  it("strips absolute paths from stack frames", () => {
    const error = new Error("x");
    error.stack = "Error: x\n    at handler (C:\\Users\\Budi\\proj\\src\\server\\a.ts:10:5)";
    const frame = buildEvent(error, {}, "test").exception.values[0].stacktrace.frames[0];
    expect(frame.filename).not.toContain("Budi");
    expect(frame.filename).toContain("src/server/a.ts");
  });
});

describe("reporter", () => {
  it("parses https DSNs only", () => {
    expect(parseDsn("https://pub@o1.ingest.sentry.io/42")).toEqual({ key: "pub", endpoint: "https://o1.ingest.sentry.io/api/42/envelope/" });
    expect(parseDsn("http://pub@host/1")).toBeNull();
    expect(parseDsn("nonsense")).toBeNull();
  });

  it("posts an envelope and never throws on network failure", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response("", { status: 200 }));
    const dsn = parseDsn("https://pub@o1.ingest.sentry.io/42")!;
    await new SentryErrorReporter(dsn, "production", fetchImpl).capture(new Error("boom"), { route: "/a" });
    expect(fetchImpl.mock.calls[0][0]).toBe(dsn.endpoint);
    expect(fetchImpl.mock.calls[0][1].body.split("\n")).toHaveLength(3);
    await expect(new SentryErrorReporter(dsn, "production", vi.fn().mockRejectedValue(new Error("down"))).capture(new Error("x"))).resolves.toBeUndefined();
  });
});
