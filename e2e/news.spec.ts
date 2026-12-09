import { expect, test } from "@playwright/test";
import { apiUser, giveProfile, ORIGIN, PASSWORD, type ApiUser } from "./helpers";

type Json = { data: any }; // eslint-disable-line @typescript-eslint/no-explicit-any
const json = async (r: { json(): Promise<unknown> }) => (await r.json()) as Json;

test.describe.configure({ mode: "serial" });

let admin: ApiUser, lecturer: ApiUser, alice: ApiUser, bob: ApiUser;
const title = "Pengumuman Libur Semester " + Date.now().toString(36);
let slug = "";
let newsId = "";

test.beforeAll(async ({ browser }) => {
  admin = await apiUser(browser, "admin", "admin");
  lecturer = await apiUser(browser, "dosen", "lecturer");
  alice = await apiUser(browser, "alice");
  bob = await apiUser(browser, "bob");
  await giveProfile(alice);
});

test.afterAll(async () => { for (const u of [admin, lecturer, alice, bob]) await u?.context.close(); });

async function login(page: import("@playwright/test").Page, user: ApiUser, url: RegExp) {
  await page.goto("/login");
  await page.getByLabel("Email atau NIM").fill(user.email);
  await page.getByLabel("Kata sandi", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Masuk" }).click();
  await page.waitForURL(url);
}

test("an admin writes a draft and publishes it in the CMS; students only see it once published", async ({ page }) => {
  await login(page, admin, /\/staff$/);
  await page.goto("/staff/berita");
  await page.getByLabel("Judul").first().fill(title);
  await page.getByLabel("Ringkasan").first().fill("Jadwal libur akhir semester ganjil.");
  await page.getByLabel("Isi berita").first().fill("Libur semester dimulai 20 Desember.\n\nPerkuliahan dimulai kembali 6 Januari. <script>alert(1)</script>");
  await page.getByRole("button", { name: "Simpan draf" }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();

  const draft = (await json(await admin.context.request.get("/api/v1/admin/news?status=draft"))).data.find((n: { title: string }) => n.title === title);
  newsId = draft.id; slug = draft.slug;
  expect(slug).toMatch(/^pengumuman-libur-semester-/);
  expect((await alice.context.request.get(`/api/v1/news/${slug}`)).status()).toBe(404);
  expect((await json(await alice.context.request.get("/api/v1/news"))).data.some((n: { slug: string }) => n.slug === slug)).toBe(false);

  await page.getByRole("button", { name: `Terbitkan ${title}` }).click();
  await expect(page.getByRole("button", { name: `Tarik ${title}` })).toBeVisible();
  const article = (await json(await alice.context.request.get(`/api/v1/news/${slug}`))).data;
  expect(article).toMatchObject({ title, category: "kampus" });
  expect((await json(await bob.context.request.get("/api/v1/news?category=kampus&q=libur"))).data.some((n: { slug: string }) => n.slug === slug)).toBe(true);
  expect((await json(await bob.context.request.get("/api/v1/news?category=beasiswa"))).data.some((n: { slug: string }) => n.slug === slug)).toBe(false);
});

test("students read published news in the app as plain text and can report it", async ({ browser }) => {
  const context = await browser.newContext({ baseURL: "http://localhost:3000" });
  const page = await context.newPage();
  await login(page, alice, /\/app/);
  await page.goto("/app/berita");
  await page.getByRole("link", { name: new RegExp(title) }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(page.getByText("<script>alert(1)</script>", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Laporkan berita ini" }).click();
  await page.getByRole("button", { name: "Kirim laporan" }).click();
  await expect(page.getByText("Laporan terkirim")).toBeVisible();
  await context.close();
});

test("moderation: reports are admin-only, duplicates are harmless, takedown unpublishes the article", async ({ page }) => {
  expect((await alice.context.request.post("/api/v1/reports", { data: { targetType: "news", targetId: newsId, reason: "spam" }, headers: ORIGIN })).status()).toBe(200);
  const again = await json(await alice.context.request.post("/api/v1/reports", { data: { targetType: "news", targetId: newsId, reason: "spam" }, headers: ORIGIN }));
  expect(again.data.duplicate).toBe(true);
  expect((await bob.context.request.post("/api/v1/reports", { data: { targetType: "news", targetId: "no-such-id", reason: "spam" }, headers: ORIGIN })).status()).toBe(404);
  expect((await bob.context.request.post("/api/v1/reports", { data: { targetType: "user", targetId: bob.id, reason: "abuse" }, headers: ORIGIN })).status()).toBe(400);
  for (const user of [alice, lecturer]) {
    expect((await user.context.request.get("/api/v1/admin/reports")).status()).toBe(403);
    expect((await user.context.request.get("/api/v1/admin/news")).status()).toBe(403);
    expect((await user.context.request.post("/api/v1/admin/news", { data: { title: "Berita palsu 1", summary: "Ringkasan palsu", body: "Isi berita palsu yang cukup panjang.", category: "kampus" }, headers: ORIGIN })).status()).toBe(403);
    expect((await user.context.request.post(`/api/v1/admin/news/${newsId}/unpublish`, { headers: ORIGIN })).status()).toBe(403);
  }

  await login(page, admin, /\/staff$/);
  await page.goto("/staff/laporan");
  await expect(page.getByRole("heading", { name: new RegExp(title) }).first()).toBeVisible();
  await page.getByRole("button", { name: "Turunkan berita" }).first().click();
  await expect(page.getByRole("heading", { name: new RegExp(title) })).toHaveCount(0);
  expect((await alice.context.request.get(`/api/v1/news/${slug}`)).status()).toBe(404);
  const audit = (await json(await admin.context.request.get("/api/v1/admin/audit-logs?action=news.&limit=20"))).data;
  expect(audit.map((e: { action: string }) => e.action)).toEqual(expect.arrayContaining(["news.created", "news.published", "news.unpublished"]));
  const handled = await json(await admin.context.request.get("/api/v1/admin/reports?status=resolved"));
  expect(handled.data.length).toBeGreaterThanOrEqual(1);
});
