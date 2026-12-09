import { expect, test } from "@playwright/test";
import { apiUser, giveProfile, ORIGIN, seedAcademic, sql, type ApiUser } from "./helpers";

type Json = { data: any }; // eslint-disable-line @typescript-eslint/no-explicit-any
const json = async (r: { json(): Promise<unknown> }) => (await r.json()) as Json;
const thread = (page: import("@playwright/test").Page) => page.getByRole("list", { name: /^Pesan di / });
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]);

test.describe.configure({ mode: "serial" });

let lecturer: ApiUser, admin: ApiUser, alice: ApiUser, bayu: ApiUser, offeringId: string, otherOfferingId: string, otherCode: string, tag: string;

test.beforeAll(async ({ browser }) => {
  [lecturer, admin, alice, bayu] = [await apiUser(browser, "dosen", "lecturer"), await apiUser(browser, "admin", "admin"), await apiUser(browser, "alice"), await apiUser(browser, "bayu")];
  for (const s of [alice, bayu]) await giveProfile(s);
  tag = Date.now().toString(36);
  await sql('UPDATE "user" SET name = $1 WHERE id = $2', [`Alice Pratama ${tag}`, alice.id]);
  await sql('UPDATE "user" SET name = $1 WHERE id = $2', [`Bayu Santoso ${tag}`, bayu.id]);
  ({ offeringId, otherOfferingId } = await seedAcademic(lecturer.id));
  otherCode = (await sql<{ joinCode: string }>('SELECT "joinCode" FROM "class_offering" WHERE id = $1', [otherOfferingId]))[0].joinCode;
  expect((await bayu.context.request.post("/api/v1/academic/enrollments", { data: { offeringId }, headers: ORIGIN })).status()).toBe(200);
});

test.afterAll(async () => { for (const u of [lecturer, admin, alice, bayu]) await u?.context.close(); });

test("Jelajah: search the catalog, enrol, and join another class by code", async () => {
  const page = await alice.context.newPage();
  await page.goto("/app/jelajah");
  await expect(page.getByRole("heading", { name: "Jelajah" })).toBeVisible();
  const code = (await sql<{ code: string }>('SELECT code FROM "class_offering" WHERE id = $1', [offeringId]))[0].code;
  await page.getByLabel("Cari kelas").fill(code);
  const card = page.getByRole("listitem").filter({ hasText: code });
  await expect(card).toHaveCount(1);
  await card.getByRole("button", { name: /Ikuti kelas/ }).click();
  await expect(card.getByText("Sudah terdaftar").first()).toBeVisible();

  await page.getByLabel("Punya kode kelas?").fill("SALAH123");
  await page.getByRole("button", { name: "Gabung" }).click();
  await expect(page.getByText("Kelas atau kode tidak ditemukan.")).toBeVisible();
  await page.getByLabel("Punya kode kelas?").fill(otherCode);
  await page.getByRole("button", { name: "Gabung" }).click();
  await expect(page.getByText("Kelas ditambahkan ke KRS Anda.")).toBeVisible();
  await page.close();
});

test("Media: upload, list, download link and delete", async () => {
  const page = await alice.context.newPage();
  await page.goto("/app/media");
  await expect(page.getByText("Belum ada berkas")).toBeVisible();
  await page.getByLabel("Pilih berkas untuk diunggah").setInputFiles({ name: "catatan-kuliah.png", mimeType: "image/png", buffer: PNG });
  await expect(page.getByRole("list", { name: "Daftar berkas" }).getByRole("button", { name: /^catatan-kuliah\.png/ })).toBeVisible();

  await page.getByLabel("Pilih berkas untuk diunggah").setInputFiles({ name: "palsu.png", mimeType: "image/png", buffer: Buffer.from("bukan gambar") });
  await expect(page.getByRole("alert").filter({ hasText: "tidak sesuai" })).toBeVisible();

  await page.getByRole("button", { name: /Hapus catatan-kuliah.png/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Hapus", exact: true }).click();
  await expect(page.getByText("Belum ada berkas")).toBeVisible();
  await page.close();
});

test("Chat: start a direct chat, exchange messages live, report, moderate, block", async () => {
  const alicePage = await alice.context.newPage();
  const bayuPage = await bayu.context.newPage();
  await alicePage.goto("/app/obrolan");
  await alicePage.getByRole("button", { name: "Mulai obrolan" }).first().click();
  await alicePage.getByRole("dialog").getByLabel("Cari nama").fill(`Bayu Santoso ${tag}`);
  await alicePage.getByRole("dialog").getByRole("button", { name: new RegExp(`Bayu Santoso ${tag}`) }).click();
  await expect(alicePage).toHaveURL(/\/app\/obrolan\/.+/);
  const url = alicePage.url();

  await alicePage.getByLabel(`Tulis pesan untuk Bayu Santoso ${tag}`).fill("Halo Bayu, sudah baca modul?");
  await alicePage.getByRole("button", { name: "Kirim", exact: true }).click();
  await expect(thread(alicePage).getByText("Halo Bayu, sudah baca modul?")).toBeVisible();

  await bayuPage.goto(url);
  await expect(thread(bayuPage).getByText("Halo Bayu, sudah baca modul?")).toBeVisible();
  await bayuPage.getByLabel(`Tulis pesan untuk Alice Pratama ${tag}`).fill("Sudah, ayo diskusi nanti.");
  await bayuPage.getByRole("button", { name: "Kirim", exact: true }).click();
  // Alice sees the reply without reloading (live stream, with polling as fallback).
  await expect(thread(alicePage).getByText("Sudah, ayo diskusi nanti.")).toBeVisible({ timeout: 15_000 });

  // Class group exists for both and carries the lecturer.
  await alicePage.goto("/app/obrolan");
  await expect(alicePage.getByRole("list", { name: "Daftar percakapan" }).getByText(/Grup kelas/).first()).toBeVisible();

  // Report Alice's message from Bayu's side; an admin hides it from the moderation queue.
  await bayuPage.getByRole("button", { name: new RegExp(`Laporkan pesan dari Alice Pratama ${tag}`) }).click();
  await bayuPage.getByRole("dialog").getByLabel("Alasan").selectOption("abuse");
  await bayuPage.getByRole("dialog").getByRole("button", { name: "Kirim laporan" }).click();
  await expect(bayuPage.getByText("Laporan terkirim. Terima kasih.")).toBeVisible();

  const adminPage = await admin.context.newPage();
  await adminPage.goto("/staff/laporan");
  const item = adminPage.getByRole("listitem").filter({ hasText: "Halo Bayu, sudah baca modul?" });
  await expect(item).toHaveCount(1);
  await item.getByRole("button", { name: "Sembunyikan pesan" }).click();
  await expect(adminPage.getByRole("listitem").filter({ hasText: "Halo Bayu, sudah baca modul?" })).toHaveCount(0);
  await alicePage.goto(url);
  await expect(alicePage.getByText("Pesan ini disembunyikan oleh moderator.")).toBeVisible();
  await expect(thread(alicePage).getByText("Halo Bayu, sudah baca modul?")).toHaveCount(0);
  await adminPage.close();

  // Bayu blocks Alice from the thread header; the conversation leaves his list and Alice can no longer write.
  await bayuPage.getByRole("button", { name: "Blokir", exact: true }).click();
  await bayuPage.getByRole("dialog").getByRole("button", { name: "Blokir", exact: true }).click();
  await expect(bayuPage.getByText("Pengguna diblokir.")).toBeVisible();
  const conversation = url.split("/").pop();
  expect((await alice.context.request.post(`/api/v1/chat/conversations/${conversation}/messages`, { data: { body: "Halo?" }, headers: ORIGIN })).status()).toBe(403);
  expect((await json(await bayu.context.request.get("/api/v1/chat/blocks"))).data.map((p: { id: string }) => p.id)).toEqual([alice.id]);
  await alicePage.close();
  await bayuPage.close();
});

test("Task submission: attach a file in the UI and the class lecturer can open it", async () => {
  const created = await lecturer.context.request.post(`/api/v1/lecturer/offerings/${offeringId}/assignments`, { data: { title: "Laporan Praktikum", instructions: "Unggah laporan Anda.", category: "Tugas", allowLate: true, points: 100 }, headers: ORIGIN });
  expect(created.status()).toBe(200);
  const tasks = (await json(await bayu.context.request.get("/api/v1/tasks?limit=100"))).data as { id: string; title: string }[];
  const task = tasks.find((t) => t.title === "Laporan Praktikum")!;
  const page = await bayu.context.newPage();
  await page.goto(`/app/tugas/${task.id}`);
  await page.getByLabel("Jawaban").fill("Laporan saya terlampir.");
  await page.getByLabel("Tambah lampiran").setInputFiles({ name: "laporan.png", mimeType: "image/png", buffer: PNG });
  await expect(page.getByRole("list", { name: "Lampiran" }).getByText("laporan.png")).toBeVisible();
  await page.getByRole("button", { name: "Kumpulkan" }).click();
  await expect(page.getByText("Terkumpul").first()).toBeVisible();
  await page.reload();
  await expect(page.getByRole("list", { name: "Lampiran" }).getByText("laporan.png")).toBeVisible();
  await page.close();

  const submission = (await json(await bayu.context.request.get(`/api/v1/tasks/${task.id}/submission`))).data;
  expect((await lecturer.context.request.get(`/api/v1/media/${submission.attachments[0].id}/url`)).status()).toBe(200);
  expect((await alice.context.request.get(`/api/v1/media/${submission.attachments[0].id}/url`)).status()).toBe(404);
});
