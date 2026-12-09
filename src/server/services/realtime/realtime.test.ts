import { describe, expect, it, vi } from "vitest";
import { createSseResponse, formatSseEvent, InProcessRealtimeTransport } from "./realtime-transport";

describe("in-process transport", () => {
  it("delivers to subscribers of the channel only and supports unsubscribe", () => {
    const transport = new InProcessRealtimeTransport();
    const a = vi.fn(); const b = vi.fn();
    const stopA = transport.subscribe("room:1", a);
    transport.subscribe("room:2", b);
    transport.publish("room:1", { id: "1", type: "message", data: { t: "hi" } });
    expect(a).toHaveBeenCalledTimes(1);
    expect(b).not.toHaveBeenCalled();
    stopA();
    transport.publish("room:1", { id: "2", type: "message", data: {} });
    expect(a).toHaveBeenCalledTimes(1);
  });

  it("isolates failing subscribers", () => {
    const transport = new InProcessRealtimeTransport();
    const good = vi.fn();
    transport.subscribe("c", () => { throw new Error("boom"); });
    transport.subscribe("c", good);
    transport.publish("c", { id: "1", type: "x", data: 1 });
    expect(good).toHaveBeenCalled();
  });
});

describe("sse", () => {
  it("formats events without allowing field injection", () => {
    const out = formatSseEvent({ id: "5\nevent: evil", type: "m\r\nx", data: { a: "line1\nline2" } });
    expect(out.split("\n").filter((line) => line.startsWith("event:"))).toHaveLength(1);
    expect(out.endsWith("\n\n")).toBe(true);
    expect(out).not.toContain("line1\nline2");
  });

  it("streams published events and stops on abort", async () => {
    const transport = new InProcessRealtimeTransport();
    const controller = new AbortController();
    const response = createSseResponse({ transport, channel: "c", signal: controller.signal, heartbeatMs: 60000 });
    expect(response.headers.get("Content-Type")).toBe("text/event-stream");
    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    expect(decoder.decode((await reader.read()).value)).toContain(": connected");
    transport.publish("c", { id: "9", type: "message", data: { ok: true } });
    expect(decoder.decode((await reader.read()).value)).toContain("id: 9");
    controller.abort();
    expect((await reader.read()).done).toBe(true);
    const spy = vi.fn();
    transport.subscribe("c", spy);
    transport.publish("c", { id: "10", type: "m", data: 1 });
    expect(spy).toHaveBeenCalledTimes(1);
  });
});
