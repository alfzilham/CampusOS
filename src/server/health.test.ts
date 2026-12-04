import { describe, expect, it, vi } from "vitest";
import { createHealthHandlers } from "./health";

describe("health handlers", () => {
  it("returns liveness without pinging the database", async () => {
    const pingDatabase = vi.fn<() => Promise<void>>();
    const handlers = createHealthHandlers(pingDatabase);
    const response = handlers.liveness();

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual({ status: "ok" });
    expect(pingDatabase).not.toHaveBeenCalled();
  });

  it("returns readiness when the database ping succeeds", async () => {
    const pingDatabase = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
    const response = await createHealthHandlers(pingDatabase).readiness();

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual({ status: "ok" });
    expect(pingDatabase).toHaveBeenCalledOnce();
  });

  it("returns a generic 503 without database error details", async () => {
    const pingDatabase = vi.fn<() => Promise<void>>().mockRejectedValue(new Error("postgres://secret-user:password@private-host"));
    const response = await createHealthHandlers(pingDatabase).readiness();
    const body = await response.text();

    expect(response.status).toBe(503);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(body).toBe(JSON.stringify({ status: "unavailable" }));
    expect(body).not.toContain("password");
    expect(body).not.toContain("private-host");
  });
});
