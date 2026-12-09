import { describe, expect, it, vi } from "vitest";
import { createChatControllers } from "./chat-controllers";
import { InProcessRealtimeTransport } from "../services/realtime/realtime-transport";

function make(role: "student" | "admin" = "student", enabled = true, canAccess = true) {
  const repository = new Proxy({}, { get: (_t, n) => (n === "findConversation" ? vi.fn().mockResolvedValue({ id: "c1", kind: "class", offeringId: "o1", peerId: null }) : n === "canAccess" ? vi.fn().mockResolvedValue(canAccess) : n === "listMessages" || n === "listPeople" || n === "listBlocks" || n === "listConversations" ? vi.fn().mockResolvedValue([]) : n === "countRecentMessages" ? vi.fn().mockResolvedValue(0) : n === "hasRecentDuplicate" ? vi.fn().mockResolvedValue(false) : n === "createMessage" ? vi.fn().mockResolvedValue({ message: { seq: 1 }, notify: [] }) : n === "setHidden" ? vi.fn().mockResolvedValue({ conversationId: "c1", seq: 1 }) : vi.fn().mockResolvedValue(null)) });
  const getActor = vi.fn().mockResolvedValue({ id: "u1", role });
  const transport = new InProcessRealtimeTransport();
  return { getActor, transport, controllers: createChatControllers({ getActor, assertMutationOrigin: vi.fn() }, { repository: repository as never, audit: vi.fn().mockResolvedValue(undefined) }, transport, () => enabled) };
}
const post = (v: unknown) => new Request("http://local/x", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(v) });

describe("chat controllers", () => {
  it("uses academic scopes for the API, and a web-only scope for the stream and moderation", async () => {
    const { controllers, getActor } = make();
    await controllers.conversations(new Request("http://local/x"));
    expect(getActor).toHaveBeenLastCalledWith(expect.any(Request), ["academic:read"]);
    await controllers.send(post({ body: "Halo" }), { conversationId: "c1" });
    expect(getActor).toHaveBeenLastCalledWith(expect.any(Request), ["academic:write"]);
    await controllers.stream(new Request("http://local/x"), { conversationId: "c1" });
    expect(getActor).toHaveBeenLastCalledWith(expect.any(Request), ["staff:web"]);
    await controllers.hide(post({}), { messageId: "m1" });
    expect(getActor).toHaveBeenLastCalledWith(expect.any(Request), ["staff:web"]);
  });

  it("validates bodies and cursors", async () => {
    const { controllers } = make();
    const p = { conversationId: "c1" };
    expect((await controllers.send(post({ body: "" }), p)).status).toBe(400);
    expect((await controllers.send(post({ body: "x".repeat(2001) }), p)).status).toBe(400);
    expect((await controllers.send(post({ body: "x", admin: true }), p)).status).toBe(400);
    expect((await controllers.send(post({ body: "  Halo  " }), p)).status).toBe(200);
    expect((await controllers.messages(new Request("http://local/x?after=3&before=9"), p)).status).toBe(400);
    expect((await controllers.messages(new Request("http://local/x?limit=1000"), p)).status).toBe(400);
    expect((await controllers.messages(new Request("http://local/x?after=3"), p)).status).toBe(200);
    expect((await controllers.open(post({}), {})).status).toBe(400);
    expect((await controllers.send(post({ body: "x" }), { conversationId: "" })).status).toBe(400);
  });

  it("hides conversations from non-members and keeps admins out of chat and members-only streams", async () => {
    const stranger = make("student", true, false);
    expect((await stranger.controllers.messages(new Request("http://local/x"), { conversationId: "c1" })).status).toBe(404);
    expect((await stranger.controllers.stream(new Request("http://local/x"), { conversationId: "c1" })).status).toBe(404);
    expect((await make("admin").controllers.conversations(new Request("http://local/x"))).status).toBe(403);
    expect((await make("student").controllers.hide(post({}), { messageId: "m1" })).status).toBe(403);
    expect((await make("admin").controllers.hide(post({}), { messageId: "m1" })).status).toBe(200);
  });

  it("opens an event stream for members and delivers published messages", async () => {
    const { controllers, transport } = make();
    const abort = new AbortController();
    const response = await controllers.stream(new Request("http://local/x", { signal: abort.signal }), { conversationId: "c1" });
    expect(response.headers.get("Content-Type")).toBe("text/event-stream");
    const reader = response.body!.getReader();
    await reader.read();
    transport.publish("conversation:c1", { id: "5", type: "message", data: { body: "Halo" } });
    const chunk = new TextDecoder().decode((await reader.read()).value);
    expect(chunk).toContain("event: message");
    expect(chunk).toContain("Halo");
    abort.abort();
  });

  it("is invisible when the chat flag is off", async () => {
    const { controllers } = make("student", false);
    expect((await controllers.conversations(new Request("http://local/x"))).status).toBe(404);
    expect((await controllers.stream(new Request("http://local/x"), { conversationId: "c1" })).status).toBe(404);
  });
});
