import { describe, expect, it, vi } from "vitest";
import * as c from "./chat-service";

const alice = { id: "a", role: "student" as const };
const admin = { id: "adm", role: "admin" as const };
const now = new Date("2026-12-12T05:00:00.000Z");
const message = { id: "m1", seq: 7, conversationId: "c1", sender: { id: "a", name: "Alice" }, body: "Halo", hidden: false, attachment: null, createdAt: "x" };

function deps(over: Partial<c.ChatRepository> = {}) {
  const repository: c.ChatRepository = {
    listConversations: vi.fn().mockResolvedValue([]),
    findConversation: vi.fn().mockResolvedValue({ id: "c1", kind: "direct", offeringId: null, peerId: "b" }),
    canAccess: vi.fn().mockResolvedValue(true),
    findPerson: vi.fn().mockResolvedValue({ id: "b", name: "Budi", role: "student", disabled: false }),
    shareClass: vi.fn().mockResolvedValue(true), isBlocked: vi.fn().mockResolvedValue(false), openDirect: vi.fn().mockResolvedValue("c1"),
    listPeople: vi.fn().mockResolvedValue([]), listMessages: vi.fn().mockResolvedValue([message]),
    countRecentMessages: vi.fn().mockResolvedValue(0), hasRecentDuplicate: vi.fn().mockResolvedValue(false), attachmentUsable: vi.fn().mockResolvedValue(true),
    createMessage: vi.fn().mockResolvedValue({ message, notify: ["b"] }), notify: vi.fn().mockResolvedValue(undefined), markRead: vi.fn().mockResolvedValue(undefined),
    listBlocks: vi.fn().mockResolvedValue([]), addBlock: vi.fn().mockResolvedValue(undefined), removeBlock: vi.fn().mockResolvedValue(undefined),
    setHidden: vi.fn().mockResolvedValue({ conversationId: "c1", seq: 7 }), purgeMessagesBefore: vi.fn().mockResolvedValue({ deleted: 3, mediaKeys: ["k"] }), ...over,
  };
  return { repository, audit: vi.fn().mockResolvedValue(undefined), publish: vi.fn(), now: () => now };
}

describe("who may chat", () => {
  it("is limited to students, assistants and lecturers", async () => {
    await expect(c.listConversations(admin, deps())).rejects.toMatchObject({ status: 403 });
    await expect(c.sendMessage(admin, "c1", { body: "x" }, deps())).rejects.toMatchObject({ status: 403 });
    await expect(c.listConversations(alice, deps())).resolves.toEqual([]);
  });
});

describe("opening a direct chat", () => {
  it("needs a shared class and treats unknown, disabled, admin and unrelated people the same", async () => {
    await expect(c.openDirect(alice, "b", deps())).resolves.toEqual({ id: "c1" });
    for (const over of [
      { findPerson: vi.fn().mockResolvedValue(null) },
      { findPerson: vi.fn().mockResolvedValue({ id: "b", name: "B", role: "student", disabled: true }) },
      { findPerson: vi.fn().mockResolvedValue({ id: "b", name: "B", role: "admin", disabled: false }) },
      { shareClass: vi.fn().mockResolvedValue(false) },
    ]) await expect(c.openDirect(alice, "b", deps(over))).rejects.toMatchObject({ status: 404 });
  });

  it("refuses yourself and blocked people", async () => {
    await expect(c.openDirect(alice, "a", deps())).rejects.toMatchObject({ status: 400 });
    await expect(c.openDirect(alice, "b", deps({ isBlocked: vi.fn().mockResolvedValue(true) }))).rejects.toMatchObject({ status: 403 });
  });
});

describe("reading", () => {
  it("returns 404 for conversations you cannot access, whether missing or private", async () => {
    await expect(c.listMessages(alice, "c1", { limit: 50 }, deps({ canAccess: vi.fn().mockResolvedValue(false) }))).rejects.toMatchObject({ status: 404 });
    await expect(c.listMessages(alice, "c1", { limit: 50 }, deps({ findConversation: vi.fn().mockResolvedValue(null) }))).rejects.toMatchObject({ status: 404 });
    await expect(c.assertCanStream(alice, "c1", deps({ canAccess: vi.fn().mockResolvedValue(false) }))).rejects.toMatchObject({ status: 404 });
    await expect(c.markRead(alice, "c1", null, deps({ canAccess: vi.fn().mockResolvedValue(false) }))).rejects.toMatchObject({ status: 404 });
  });
});

describe("sending", () => {
  it("stores, publishes to the conversation channel and notifies people with nothing unread", async () => {
    const d = deps();
    await expect(c.sendMessage(alice, "c1", { body: "Halo" }, d)).resolves.toBe(message);
    expect(d.publish).toHaveBeenCalledWith("conversation:c1", { id: "7", type: "message", data: message });
    expect(d.repository.notify).toHaveBeenCalledWith(["b"], "Pesan baru dari Alice", "c1");
  });

  it("does not notify when everyone already has unread messages, and survives notification failures", async () => {
    const quiet = deps({ createMessage: vi.fn().mockResolvedValue({ message, notify: [] }) });
    await c.sendMessage(alice, "c1", { body: "Halo" }, quiet);
    expect(quiet.repository.notify).not.toHaveBeenCalled();
    const failing = deps({ notify: vi.fn().mockRejectedValue(new Error("db")) });
    await expect(c.sendMessage(alice, "c1", { body: "Halo" }, failing)).resolves.toBe(message);
  });

  it("blocks sending to blocked, disabled or vanished peers in direct chats with a neutral message", async () => {
    for (const over of [
      { isBlocked: vi.fn().mockResolvedValue(true) },
      { findPerson: vi.fn().mockResolvedValue({ id: "b", name: "B", role: "student", disabled: true }) },
      { findPerson: vi.fn().mockResolvedValue(null) },
    ]) await expect(c.sendMessage(alice, "c1", { body: "x" }, deps(over))).rejects.toMatchObject({ status: 403 });
  });

  it("does not check blocks in class groups", async () => {
    const d = deps({ findConversation: vi.fn().mockResolvedValue({ id: "c1", kind: "class", offeringId: "o1", peerId: null }) });
    await c.sendMessage(alice, "c1", { body: "Halo kelas" }, d);
    expect(d.repository.isBlocked).not.toHaveBeenCalled();
  });

  it("rate limits bursts and repeated identical messages", async () => {
    const burst = deps({ countRecentMessages: vi.fn().mockResolvedValue(c.MAX_MESSAGES_PER_MINUTE) });
    await expect(c.sendMessage(alice, "c1", { body: "x" }, burst)).rejects.toMatchObject({ status: 429 });
    expect(burst.repository.createMessage).not.toHaveBeenCalled();
    await expect(c.sendMessage(alice, "c1", { body: "x" }, deps({ hasRecentDuplicate: vi.fn().mockResolvedValue(true) }))).rejects.toMatchObject({ status: 429 });
  });

  it("only accepts attachments the sender owns and has not used", async () => {
    await expect(c.sendMessage(alice, "c1", { body: "x", attachmentId: "f1" }, deps({ attachmentUsable: vi.fn().mockResolvedValue(false) }))).rejects.toMatchObject({ status: 400 });
    const d = deps(); await c.sendMessage(alice, "c1", { body: "x", attachmentId: "f1" }, d);
    expect(d.repository.createMessage).toHaveBeenCalledWith(expect.objectContaining({ attachmentId: "f1" }));
  });
});

describe("blocking", () => {
  it("blocks others, never yourself, and unblocking is idempotent", async () => {
    const d = deps();
    await c.blockUser(alice, "b", d);
    expect(d.repository.addBlock).toHaveBeenCalledWith("a", "b");
    await expect(c.blockUser(alice, "a", d)).rejects.toMatchObject({ status: 400 });
    await expect(c.blockUser(alice, "x", deps({ findPerson: vi.fn().mockResolvedValue(null) }))).rejects.toMatchObject({ status: 404 });
    await c.unblockUser(alice, "b", d);
    expect(d.repository.removeBlock).toHaveBeenCalledWith("a", "b");
  });
});

describe("moderation and retention", () => {
  it("lets only admins hide messages, tells the room and audits it", async () => {
    await expect(c.setMessageHidden(alice, "m1", true, deps())).rejects.toMatchObject({ status: 403 });
    const d = deps(); await c.setMessageHidden(admin, "m1", true, d);
    expect(d.publish).toHaveBeenCalledWith("conversation:c1", { id: "7", type: "hidden", data: { id: "m1" } });
    expect(d.audit).toHaveBeenCalledWith(expect.objectContaining({ action: "message.hidden", targetId: "m1" }));
    await expect(c.setMessageHidden(admin, "m1", true, deps({ setHidden: vi.fn().mockResolvedValue(null) }))).rejects.toMatchObject({ status: 404 });
  });

  it("purges messages older than twelve months", async () => {
    const d = deps();
    const result = await c.purgeExpiredMessages(now, d);
    expect(result.cutoff.toISOString()).toBe("2025-12-12T05:00:00.000Z");
    expect(result).toMatchObject({ deleted: 3, mediaKeys: ["k"] });
    expect(d.repository.purgeMessagesBefore).toHaveBeenCalledWith(result.cutoff);
  });
});
