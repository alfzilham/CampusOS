import { expect, test } from "@playwright/test";
import { apiUser, giveProfile, newId, ORIGIN, seedAcademic, sql, type ApiUser } from "./helpers";

type Json = { data: any }; // eslint-disable-line @typescript-eslint/no-explicit-any
const json = async (r: { json(): Promise<unknown> }) => (await r.json()) as Json;
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]);

test.describe.configure({ mode: "serial" });

let alice: ApiUser, bob: ApiUser, lecturer: ApiUser, rival: ApiUser, spammer: ApiUser, offeringId: string, taskId: string;

const upload = (user: ApiUser, file: { name: string; mimeType: string; buffer: Buffer }, purpose = "general") =>
  user.context.request.post("/api/v1/media", { multipart: { file, purpose }, headers: ORIGIN });

test.beforeAll(async ({ browser }) => {
  [alice, bob, lecturer, rival, spammer] = [await apiUser(browser, "alice"), await apiUser(browser, "bob"), await apiUser(browser, "dosen", "lecturer"), await apiUser(browser, "rival", "lecturer"), await apiUser(browser, "spam")];
  await giveProfile(alice);
  ({ offeringId } = await seedAcademic(lecturer.id));
  await alice.context.request.post("/api/v1/academic/enrollments", { data: { offeringId }, headers: ORIGIN });
  await lecturer.context.request.post(`/api/v1/lecturer/offerings/${offeringId}/assignments`, { data: { title: "Laporan", instructions: "Unggah laporan Anda.", category: "Tugas", allowLate: true, points: 100 }, headers: ORIGIN });
  taskId = (await json(await alice.context.request.get("/api/v1/tasks?limit=100"))).data.find((t: { source: string }) => t.source === "CampusOS").id;
});

test.afterAll(async () => { for (const u of [alice, bob, lecturer, rival, spammer]) await u?.context.close(); });

test("owners upload, list and download through short-lived signed URLs; strangers get 404", async () => {
  const response = await upload(alice, { name: "../../catatan.png", mimeType: "image/png", buffer: PNG });
  expect(response.status()).toBe(200);
  const media = (await json(response)).data;
  expect(media).toMatchObject({ name: "catatan.png", contentType: "image/png", size: PNG.length, purpose: "general" });

  expect((await json(await alice.context.request.get("/api/v1/media"))).data.map((m: { id: string }) => m.id)).toContain(media.id);
  expect((await json(await bob.context.request.get("/api/v1/media"))).data).toHaveLength(0);

  const signed = await json(await alice.context.request.get(`/api/v1/media/${media.id}/url`));
  expect(signed.data.url).toContain(`media/${alice.id}/`);
  expect(new Date(signed.data.expiresAt).getTime() - Date.now()).toBeLessThanOrEqual(300_000);

  expect((await bob.context.request.get(`/api/v1/media/${media.id}/url`)).status()).toBe(404);
  expect((await bob.context.request.delete(`/api/v1/media/${media.id}`, { headers: ORIGIN })).status()).toBe(404);
  expect((await rival.context.request.get(`/api/v1/media/${media.id}/url`)).status()).toBe(404);
  expect((await alice.context.request.delete(`/api/v1/media/${media.id}`, { headers: ORIGIN })).status()).toBe(200);
  expect((await alice.context.request.get(`/api/v1/media/${media.id}/url`)).status()).toBe(404);
});

test("abuse: oversized, disguised, disallowed and anonymous uploads are refused", async ({ playwright }) => {
  expect((await upload(alice, { name: "besar.png", mimeType: "image/png", buffer: Buffer.concat([PNG, Buffer.alloc(4 * 1024 * 1024)]) })).status()).toBe(413);
  expect((await upload(alice, { name: "palsu.png", mimeType: "image/png", buffer: Buffer.from("<script>alert(1)</script>") })).status()).toBe(400);
  expect((await upload(alice, { name: "virus.exe", mimeType: "application/x-msdownload", buffer: Buffer.from([0x4d, 0x5a, 0, 0]) })).status()).toBe(400);
  expect((await upload(alice, { name: "kosong.png", mimeType: "image/png", buffer: Buffer.alloc(0) })).status()).toBe(400);
  expect((await alice.context.request.post("/api/v1/media", { data: { x: 1 }, headers: ORIGIN })).status()).toBe(400);
  expect((await alice.context.request.post("/api/v1/media", { multipart: { file: { name: "a.png", mimeType: "image/png", buffer: PNG } } })).status()).toBeGreaterThanOrEqual(400);
  const anonymous = await playwright.request.newContext({ baseURL: "http://localhost:3000" });
  expect((await anonymous.post("/api/v1/media", { multipart: { file: { name: "a.png", mimeType: "image/png", buffer: PNG } }, headers: ORIGIN })).status()).toBe(401);
  expect((await anonymous.get("/api/v1/media")).status()).toBe(401);
  await anonymous.dispose();
});

test("abuse: upload bursts are rate limited and the library has a size cap", async () => {
  const codes: number[] = [];
  for (let i = 0; i < 12; i++) codes.push((await upload(spammer, { name: `n${i}.png`, mimeType: "image/png", buffer: PNG })).status());
  expect(codes.filter((c) => c === 200)).toHaveLength(10);
  expect(codes.slice(10)).toEqual([429, 429]);

  // Age the earlier uploads, then fill the library to the cap with old rows.
  await sql(`UPDATE "media_file" SET "createdAt" = now() - interval '1 hour' WHERE "ownerId" = $1`, [spammer.id]);
  for (let i = 0; i < 40; i++) {
    await sql(`INSERT INTO "media_file" (id, "ownerId", key, name, "contentType", size, purpose, "createdAt") VALUES ($1, $2, $3, 'x.png', 'image/png', 1, 'general', now() - interval '1 hour')`, [newId(), spammer.id, `media/${spammer.id}/${newId()}.png`]);
  }
  expect((await upload(spammer, { name: "cap.png", mimeType: "image/png", buffer: PNG })).status()).toBe(409);
});

test("submission attachments: the student attaches, the class lecturer can read, others cannot, and handed-in files stay", async () => {
  const media = (await json(await upload(alice, { name: "laporan.png", mimeType: "image/png", buffer: PNG }, "submission"))).data;
  const general = (await json(await upload(alice, { name: "lain.png", mimeType: "image/png", buffer: PNG }, "general"))).data;
  const bobs = (await json(await upload(bob, { name: "bob.png", mimeType: "image/png", buffer: PNG }, "submission"))).data;
  const put = (attachmentIds: string[]) => alice.context.request.put(`/api/v1/tasks/${taskId}/submission`, { data: { body: "Laporan terlampir.", attachmentIds }, headers: ORIGIN });

  expect((await put([bobs.id])).status()).toBe(400);
  expect((await put([general.id])).status()).toBe(400);
  expect((await put(["tidak-ada"])).status()).toBe(400);
  expect((await put([media.id, media.id])).status()).toBe(400);
  const saved = await json(await put([media.id]));
  expect(saved.data.attachments.map((a: { id: string }) => a.id)).toEqual([media.id]);

  expect((await json(await lecturer.context.request.get(`/api/v1/media/${media.id}/url`))).data.name).toBe("laporan.png");
  expect((await rival.context.request.get(`/api/v1/media/${media.id}/url`)).status()).toBe(404);
  expect((await bob.context.request.get(`/api/v1/media/${media.id}/url`)).status()).toBe(404);
  expect((await alice.context.request.delete(`/api/v1/media/${media.id}`, { headers: ORIGIN })).status()).toBe(409);
});
