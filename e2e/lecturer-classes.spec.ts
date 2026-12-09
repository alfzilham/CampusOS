import { expect, test } from "@playwright/test";
import { apiUser, giveProfile, ORIGIN, PASSWORD, seedAcademic, type ApiUser } from "./helpers";

test.describe.configure({ mode: "serial" });

let lecturer: ApiUser, rival: ApiUser, student: ApiUser, outsider: ApiUser;
let offeringId: string, studentNpm: string;

test.beforeAll(async ({ browser }) => {
  lecturer = await apiUser(browser, "dosen", "lecturer");
  rival = await apiUser(browser, "rival", "lecturer");
  student = await apiUser(browser, "mhs");
  outsider = await apiUser(browser, "luar");
  studentNpm = await giveProfile(student);
  await giveProfile(outsider);
  ({ offeringId } = await seedAcademic(lecturer.id));
});

test.afterAll(async () => { for (const u of [lecturer, rival, student, outsider]) await u?.context.close(); });

test("a lecturer manages the class in the staff UI: join code, capacity, roster and announcements", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email atau NIM").fill(lecturer.email);
  await page.getByLabel("Kata sandi", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/staff$/);

  await page.getByRole("navigation", { name: "Menu staf" }).getByRole("link", { name: "Kelas" }).click();
  await page.getByRole("link", { name: /Kelas IF/ }).first().click();
  await expect(page.getByRole("tab", { name: /Peserta/ })).toBeVisible();

  const before = await page.getByLabel("Kode gabung").textContent();
  await page.getByRole("button", { name: "Buat kode baru" }).click();
  await expect(page.getByLabel("Kode gabung")).not.toHaveText(before!);

  await page.getByLabel("Kapasitas").fill("40");
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByText("Pengaturan kelas diperbarui.")).toBeVisible();

  await page.getByRole("tab", { name: /Peserta/ }).click();
  await page.getByLabel("NPM").fill("000000");
  await page.getByRole("button", { name: "Tambah" }).click();
  await expect(page.getByText("tidak ditemukan")).toBeVisible();
  await page.getByLabel("NPM").fill(studentNpm);
  await page.getByRole("button", { name: "Tambah" }).click();
  await expect(page.getByRole("cell", { name: studentNpm })).toBeVisible();

  await page.getByRole("tab", { name: "Pengumuman" }).click();
  await page.getByLabel("Judul").fill("Kuis minggu depan");
  await page.getByLabel("Isi", { exact: true }).fill("Materi bab 1 sampai 3, dibawa kalkulator.");
  await page.getByRole("button", { name: "Kirim pengumuman" }).click();
  await expect(page.getByRole("heading", { name: "Kuis minggu depan" })).toBeVisible();
});

test("students see announcements and notifications; outsiders and rival lecturers do not", async () => {
  const seen = await (await student.context.request.get(`/api/v1/academic/offerings/${offeringId}/announcements`)).json();
  expect(seen.data.map((a: { title: string }) => a.title)).toContain("Kuis minggu depan");
  const notifications = await (await student.context.request.get("/api/v1/notifications")).json();
  expect(JSON.stringify(notifications.data)).toContain("Pengumuman");
  expect((await outsider.context.request.get(`/api/v1/academic/offerings/${offeringId}/announcements`)).status()).toBe(404);
  expect((await rival.context.request.get(`/api/v1/academic/offerings/${offeringId}/announcements`)).status()).toBe(404);
});

test("another lecturer and students cannot manage the class", async () => {
  for (const user of [rival, student]) {
    const expected = user === rival ? 404 : 403;
    expect((await user.context.request.get(`/api/v1/lecturer/offerings/${offeringId}`)).status()).toBe(expected);
    expect((await user.context.request.get(`/api/v1/lecturer/offerings/${offeringId}/roster`)).status()).toBe(expected);
    expect((await user.context.request.post(`/api/v1/lecturer/offerings/${offeringId}/join-code`, { headers: ORIGIN })).status()).toBe(expected);
  }
  expect((await (await rival.context.request.get("/api/v1/lecturer/offerings")).json()).data).toEqual([]);
});

test("the old join code stops working after rotation and the roster rules hold", async () => {
  const detail = await (await lecturer.context.request.get(`/api/v1/lecturer/offerings/${offeringId}`)).json();
  const current = detail.data.joinCode as string;
  const rotated = await (await lecturer.context.request.post(`/api/v1/lecturer/offerings/${offeringId}/join-code`, { headers: ORIGIN })).json();
  expect(rotated.data.joinCode).not.toBe(current);
  expect((await outsider.context.request.post("/api/v1/academic/enrollments", { data: { joinCode: current }, headers: ORIGIN })).status()).toBe(404);
  expect((await outsider.context.request.post("/api/v1/academic/enrollments", { data: { joinCode: rotated.data.joinCode }, headers: ORIGIN })).status()).toBe(200);

  const duplicate = await lecturer.context.request.post(`/api/v1/lecturer/offerings/${offeringId}/roster`, { data: { npm: studentNpm }, headers: ORIGIN });
  expect(duplicate.status()).toBe(409);
  const tooSmall = await lecturer.context.request.patch(`/api/v1/lecturer/offerings/${offeringId}`, { data: { capacity: 1 }, headers: ORIGIN });
  expect(tooSmall.status()).toBe(409);
});
