import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { apiUser, giveProfile, seedAcademic, type ApiUser } from "./helpers";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
let alice: ApiUser, lecturer: ApiUser, admin: ApiUser;

test.beforeAll(async ({ browser }) => {
  [alice, lecturer, admin] = [await apiUser(browser, "alice"), await apiUser(browser, "dosen", "lecturer"), await apiUser(browser, "admin", "admin")];
  await giveProfile(alice);
  await seedAcademic(lecturer.id);
});
test.afterAll(async () => { for (const u of [alice, lecturer, admin]) await u?.context.close(); });

async function scan(page: Page, path: string) {
  await page.goto(path, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1000);
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  return violations.map((v) => `${path}: ${v.id} (${v.impact}) ${v.nodes.slice(0, 2).map((n) => n.target.join(" ")).join(" | ")}`);
}

test("public pages have no WCAG 2.1 A/AA violations", async ({ page }) => {
  const found: string[] = [];
  for (const path of ["/", "/login", "/register", "/forgot-password", "/docs", "/terms", "/privacy", "/changelog"]) found.push(...(await scan(page, path)));
  expect(found).toEqual([]);
});

test("student screens have no WCAG 2.1 A/AA violations", async () => {
  const page = await alice.context.newPage();
  const found: string[] = [];
  for (const path of ["/app", "/app/jadwal", "/app/kalender", "/app/tugas", "/app/obrolan", "/app/media", "/app/jelajah", "/app/akun", "/app/notifikasi", "/app/berita", "/app/akademik", "/app/bimbingan"]) found.push(...(await scan(page, path)));
  expect(found).toEqual([]);
});

test("staff and admin screens have no WCAG 2.1 A/AA violations", async () => {
  const found: string[] = [];
  const staff = await lecturer.context.newPage();
  for (const path of ["/staff", "/staff/kelas", "/staff/bimbingan", "/staff/akun"]) found.push(...(await scan(staff, path)));
  const adminPage = await admin.context.newPage();
  for (const path of ["/staff/pengguna", "/staff/persetujuan", "/staff/audit", "/staff/kalender", "/staff/impor", "/staff/berita", "/staff/laporan"]) found.push(...(await scan(adminPage, path)));
  expect(found).toEqual([]);
});
