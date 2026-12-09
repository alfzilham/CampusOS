import { expect, test } from "@playwright/test";
import { apiUser, giveProfile, ORIGIN, seedAcademic, type ApiUser } from "./helpers";

type Json = { data: any }; // eslint-disable-line @typescript-eslint/no-explicit-any
const json = async (r: { json(): Promise<unknown> }) => (await r.json()) as Json;
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]);

test.describe.configure({ mode: "serial" });

let lecturer: ApiUser, alice: ApiUser, bob: ApiUser, carol: ApiUser, dave: ApiUser, erin: ApiUser, admin: ApiUser, offeringId: string, semesterId: string, dm: string, classChat: string;

const send = (user: ApiUser, conversationId: string, body: string, attachmentId?: string) =>
  user.context.request.post(`/api/v1/chat/conversations/${conversationId}/messages`, { data: { body, ...(attachmentId ? { attachmentId } : {}) }, headers: ORIGIN });
const messages = async (user: ApiUser, conversationId: string, query = "") => (await json(await user.context.request.get(`/api/v1/chat/conversations/${conversationId}/messages${query}`))).data as { id: string; seq: number; body: string | null; hidden: boolean; attachment: { id: string } | null }[];
const conversations = async (user: ApiUser) => (await json(await user.context.request.get("/api/v1/chat/conversations"))).data as { id: string; kind: string; unread: number; title: string; last: { body: string } | null }[];

test.beforeAll(async ({ browser }) => {
  [lecturer, alice, bob, carol, dave, erin, admin] = [await apiUser(browser, "dosen", "lecturer"), await apiUser(browser, "alice"), await apiUser(browser, "bob"), await apiUser(browser, "carol"), await apiUser(browser, "dave"), await apiUser(browser, "erin"), await apiUser(browser, "admin", "admin")];
  for (const s of [alice, bob, carol, erin]) await giveProfile(s);
  ({ offeringId, semesterId } = await seedAcademic(lecturer.id));
  for (const s of [alice, bob, carol, erin]) expect((await s.context.request.post("/api/v1/academic/enrollments", { data: { offeringId }, headers: ORIGIN })).status()).toBe(200);
});

test.afterAll(async () => { for (const u of [lecturer, alice, bob, carol, dave, erin, admin]) await u?.context.close(); });

test("direct chats need a shared class; only the two members can read; unread counts and the polling cursor work", async () => {
  expect((await alice.context.request.post("/api/v1/chat/conversations", { data: { userId: dave.id }, headers: ORIGIN })).status()).toBe(404);
  expect((await alice.context.request.post("/api/v1/chat/conversations", { data: { userId: "no-such-user" }, headers: ORIGIN })).status()).toBe(404);
  expect((await alice.context.request.post("/api/v1/chat/conversations", { data: { userId: alice.id }, headers: ORIGIN })).status()).toBe(400);
  expect((await alice.context.request.post("/api/v1/chat/conversations", { data: { userId: admin.id }, headers: ORIGIN })).status()).toBe(404);

  dm = (await json(await alice.context.request.post("/api/v1/chat/conversations", { data: { userId: bob.id }, headers: ORIGIN }))).data.id;
  expect((await json(await bob.context.request.post("/api/v1/chat/conversations", { data: { userId: alice.id }, headers: ORIGIN }))).data.id).toBe(dm);

  const people = (await json(await alice.context.request.get("/api/v1/chat/people?q=" + encodeURIComponent(bob.name.split(" ")[0])))).data;
  expect(people.map((p: { id: string }) => p.id)).toContain(bob.id);
  expect(people.map((p: { id: string }) => p.id)).not.toContain(dave.id);
  expect(people.map((p: { id: string }) => p.id)).not.toContain(alice.id);

  const first = await json(await send(alice, dm, "Halo Bob, sudah kerjakan tugas?"));
  expect(first.data).toMatchObject({ body: "Halo Bob, sudah kerjakan tugas?", sender: { id: alice.id }, hidden: false });
  await send(alice, dm, "Kita kerjakan bareng besok.");

  expect((await conversations(bob)).find((c) => c.id === dm)).toMatchObject({ kind: "direct", unread: 2, title: alice.name });
  expect(await messages(bob, dm)).toHaveLength(2);
  const cursor = first.data.seq;
  expect((await messages(bob, dm, `?after=${cursor}`)).map((m) => m.body)).toEqual(["Kita kerjakan bareng besok."]);
  expect((await bob.context.request.post(`/api/v1/chat/conversations/${dm}/read`, { data: {}, headers: ORIGIN })).status()).toBe(200);
  expect((await conversations(bob)).find((c) => c.id === dm)?.unread).toBe(0);
  const notes = JSON.stringify((await json(await bob.context.request.get("/api/v1/notifications"))).data);
  expect(notes).toContain(`Pesan baru dari ${alice.name}`);

  for (const stranger of [carol, dave, lecturer, admin]) {
    expect((await stranger.context.request.get(`/api/v1/chat/conversations/${dm}/messages`)).status()).toBeGreaterThanOrEqual(403);
    expect((await send(stranger, dm, "intip")).status()).toBeGreaterThanOrEqual(403);
  }
  expect((await carol.context.request.get(`/api/v1/chat/conversations/${dm}/messages`)).status()).toBe(404);
  expect((await carol.context.request.post(`/api/v1/chat/conversations/${dm}/read`, { data: {}, headers: ORIGIN })).status()).toBe(404);
  expect((await carol.context.request.get(`/api/v1/chat/conversations/${dm}/stream`)).status()).toBe(404);
});

test("class groups include enrolled students and the lecturer, nobody else", async () => {
  const mine = (await conversations(alice)).find((c) => c.kind === "class");
  expect(mine).toBeTruthy();
  classChat = mine!.id;
  expect((await conversations(lecturer)).find((c) => c.id === classChat)).toBeTruthy();
  expect((await conversations(dave)).filter((c) => c.kind === "class")).toHaveLength(0);

  expect((await send(carol, classChat, "Kapan UTS?")).status()).toBe(200);
  expect((await send(lecturer, classChat, "UTS pekan depan.")).status()).toBe(200);
  expect((await messages(alice, classChat)).map((m) => m.body)).toEqual(expect.arrayContaining(["Kapan UTS?", "UTS pekan depan."]));
  expect((await dave.context.request.get(`/api/v1/chat/conversations/${classChat}/messages`)).status()).toBe(404);
  expect((await send(dave, classChat, "numpang lewat")).status()).toBe(404);
  expect((await admin.context.request.get(`/api/v1/chat/conversations/${classChat}/messages`)).status()).toBe(403);

  // Leaving the class ends access.
  expect((await send(erin, classChat, "Saya akan keluar dari kelas ini")).status()).toBe(200);
  const enrollments = (await json(await erin.context.request.get(`/api/v1/academic/enrollments?semesterId=${semesterId}`))).data;
  expect((await erin.context.request.delete(`/api/v1/academic/enrollments/${enrollments[0].id}`, { headers: ORIGIN })).status()).toBe(200);
  expect((await erin.context.request.get(`/api/v1/chat/conversations/${classChat}/messages`)).status()).toBe(404);
  expect((await send(erin, classChat, "Masih bisa?")).status()).toBe(404);
});

test("abuse: invalid, oversized and repeated messages are refused; bursts hit a rate limit", async () => {
  expect((await send(alice, dm, "   ")).status()).toBe(400);
  expect((await send(alice, dm, "x".repeat(2001))).status()).toBe(400);
  expect((await alice.context.request.post(`/api/v1/chat/conversations/${dm}/messages`, { data: { body: "x", sender: "bob" }, headers: ORIGIN })).status()).toBe(400);
  expect((await alice.context.request.post(`/api/v1/chat/conversations/${dm}/messages`, { data: { body: "hi" } })).status()).toBeGreaterThanOrEqual(400);

  expect((await send(alice, dm, "Pesan unik pertama")).status()).toBe(200);
  const repeat = await send(alice, dm, "Pesan unik pertama");
  expect(repeat.status()).toBe(429);
  expect(repeat.headers()["retry-after"]).toBeTruthy();

  const codes: number[] = [];
  for (let i = 0; i < 20; i++) codes.push((await send(carol, classChat, `Spam nomor ${i}`)).status());
  expect(codes.filter((c) => c === 200).length).toBeLessThanOrEqual(15);
  expect(codes.at(-1)).toBe(429);
});

test("blocking stops delivery both ways and hides the blocked person's messages", async () => {
  expect((await bob.context.request.post("/api/v1/chat/blocks", { data: { userId: alice.id }, headers: ORIGIN })).status()).toBe(200);
  expect((await send(alice, dm, "Kenapa tidak dibalas?")).status()).toBe(403);
  expect((await send(bob, dm, "Jangan hubungi saya")).status()).toBe(403);
  expect((await alice.context.request.post("/api/v1/chat/conversations", { data: { userId: bob.id }, headers: ORIGIN })).status()).toBe(403);
  expect((await messages(bob, dm)).filter((m) => m.body)).toHaveLength(0);
  expect((await conversations(bob)).find((c) => c.id === dm)).toBeUndefined();
  expect((await json(await alice.context.request.get(`/api/v1/chat/people?q=${encodeURIComponent(bob.name.split(" ")[0])}`))).data.map((p: { id: string }) => p.id)).not.toContain(bob.id);
  expect((await json(await bob.context.request.get("/api/v1/chat/blocks"))).data.map((p: { id: string }) => p.id)).toEqual([alice.id]);
  expect((await bob.context.request.post("/api/v1/chat/blocks", { data: { userId: bob.id }, headers: ORIGIN })).status()).toBe(400);

  expect((await bob.context.request.delete(`/api/v1/chat/blocks/${alice.id}`, { headers: ORIGIN })).status()).toBe(200);
  expect((await messages(bob, dm)).length).toBeGreaterThan(0);
  expect((await send(alice, dm, "Terima kasih sudah membuka blokir")).status()).toBe(200);
});

test("attachments: only participants can open a file sent in a chat, and a file is sent once", async () => {
  const upload = async (user: ApiUser) => (await json(await user.context.request.post("/api/v1/media", { multipart: { file: { name: "catatan.png", mimeType: "image/png", buffer: PNG }, purpose: "message" }, headers: ORIGIN }))).data;
  const file = await upload(alice);
  expect((await send(bob, dm, "pakai file orang lain", file.id)).status()).toBe(400);
  expect((await send(alice, dm, "Ini catatannya", file.id)).status()).toBe(200);
  expect((await send(alice, dm, "Kirim ulang file yang sama", file.id)).status()).toBe(400);
  expect((await messages(bob, dm)).at(-1)?.attachment?.id).toBe(file.id);
  expect((await bob.context.request.get(`/api/v1/media/${file.id}/url`)).status()).toBe(200);
  for (const stranger of [carol, dave, lecturer]) expect((await stranger.context.request.get(`/api/v1/media/${file.id}/url`)).status()).toBe(404);
});

test("reports and moderation: only readers can report, an admin hides the message, and everyone sees it removed", async () => {
  const bad = (await messages(alice, classChat)).find((m) => m.body === "Kapan UTS?")!;
  expect((await dave.context.request.post("/api/v1/reports", { data: { targetType: "message", targetId: bad.id, reason: "spam" }, headers: ORIGIN })).status()).toBe(404);
  expect((await carol.context.request.post("/api/v1/reports", { data: { targetType: "message", targetId: bad.id, reason: "spam" }, headers: ORIGIN })).status()).toBe(400);
  expect((await bob.context.request.post("/api/v1/reports", { data: { targetType: "message", targetId: bad.id, reason: "spam" }, headers: ORIGIN })).status()).toBe(200);
  expect((await alice.context.request.post("/api/v1/reports", { data: { targetType: "message", targetId: bad.id, reason: "abuse", details: "Kasar" }, headers: ORIGIN })).status()).toBe(200);

  const open = (await json(await admin.context.request.get("/api/v1/admin/reports?status=open&limit=100"))).data;
  const report = open.find((r: { targetId: string }) => r.targetId === bad.id);
  expect(report.targetLabel).toContain("Kapan UTS?");
  expect((await alice.context.request.post(`/api/v1/admin/messages/${bad.id}/hide`, { headers: ORIGIN })).status()).toBe(403);
  expect((await admin.context.request.post(`/api/v1/admin/reports/${report.id}/resolve`, { data: { action: "takedown", note: "Spam" }, headers: ORIGIN })).status()).toBe(200);

  const after = (await messages(bob, classChat)).find((m) => m.id === bad.id)!;
  expect(after).toMatchObject({ hidden: true, body: null });
  const audit = (await json(await admin.context.request.get("/api/v1/admin/audit-logs?action=message.&limit=20"))).data;
  expect(audit.map((e: { action: string }) => e.action)).toContain("message.hidden");
  expect((await admin.context.request.post(`/api/v1/admin/messages/${bad.id}/restore`, { headers: ORIGIN })).status()).toBe(200);
  expect((await messages(bob, classChat)).find((m) => m.id === bad.id)?.body).toBe("Kapan UTS?");
});

test("live stream: a member receives a new message over SSE; anonymous callers are refused", async ({ playwright }) => {
  const anonymous = await playwright.request.newContext({ baseURL: "http://localhost:3000" });
  expect((await anonymous.get(`/api/v1/chat/conversations/${dm}/stream`)).status()).toBe(401);
  await anonymous.dispose();

  const page = await bob.context.newPage();
  await page.goto("/api/health");
  const received = page.evaluate((url) => new Promise<string>((resolve, reject) => {
    const source = new EventSource(url);
    source.onopen = () => { (window as unknown as { __open: boolean }).__open = true; };
    source.addEventListener("message", (event) => { resolve((event as MessageEvent).data as string); source.close(); });
    setTimeout(() => reject(new Error("no event")), 20_000);
  }), `/api/v1/chat/conversations/${dm}/stream`);
  await page.waitForFunction(() => (window as unknown as { __open?: boolean }).__open === true);
  expect((await send(alice, dm, "Pesan lewat SSE")).status()).toBe(200);
  expect(JSON.parse(await received)).toMatchObject({ body: "Pesan lewat SSE", sender: { id: alice.id } });
  await page.close();
});
