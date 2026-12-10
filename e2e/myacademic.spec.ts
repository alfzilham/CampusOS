import { expect, test } from "@playwright/test";
import { apiUser, giveProfile, ORIGIN, seedAcademic, type ApiUser } from "./helpers";

let alice: ApiUser, lecturer: ApiUser, npm: string, offeringId: string;

test.beforeAll(async ({ browser }) => {
  [alice, lecturer] = [await apiUser(browser, "alice"), await apiUser(browser, "dosen", "lecturer")];
  npm = await giveProfile(alice);
  ({ offeringId } = await seedAcademic(lecturer.id));
  expect((await alice.context.request.post("/api/v1/academic/enrollments", { data: { offeringId }, headers: ORIGIN })).status()).toBe(200);
});
test.afterAll(async () => { for (const u of [alice, lecturer]) await u?.context.close(); });

test("MyAcademic modules show real KRS, KHS, card, finance and calendar, and link to attendance and guidance", async () => {
  const page = await alice.context.newPage();
  await page.goto("/app/akademik");
  await expect(page.getByRole("link", { name: /KRS/ })).toBeVisible();
  await expect(page.getByText("Belum tersedia")).toHaveCount(0);

  await page.goto("/app/akademik/krs");
  await expect(page.getByRole("list", { name: "Kelas di KRS" }).getByRole("listitem")).toHaveCount(1);
  await expect(page.getByText(/SKS terambil/)).toContainText("3");

  await page.goto("/app/akademik/kartu-mahasiswa");
  await expect(page.getByText(npm)).toBeVisible();

  await page.goto("/app/akademik/khs");
  await expect(page.getByText("Belum ada nilai")).toBeVisible();
  await page.goto("/app/akademik/keuangan");
  await expect(page.getByText(/Sisa tagihan/)).toBeVisible();
  await page.goto("/app/akademik/kalender-akademik");
  await expect(page.getByRole("heading", { name: "Kalender Akademik" })).toBeVisible();

  await page.goto("/app/akademik/presensi-qr");
  await expect(page).toHaveURL(/\/app\/absensi/);
  await page.goto("/app/akademik/konsultasi");
  await expect(page).toHaveURL(/\/app\/bimbingan/);
  await page.goto("/app/akademik/tidak-ada");
  await expect(page.getByText("Modul ini tidak ada di MyAcademic")).toBeVisible();

  // Dropping from KRS via the module.
  await page.goto("/app/akademik/krs");
  await page.getByRole("button", { name: /^Hapus/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Hapus", exact: true }).click();
  await expect(page.getByText("KRS masih kosong")).toBeVisible();
  await page.close();
});
