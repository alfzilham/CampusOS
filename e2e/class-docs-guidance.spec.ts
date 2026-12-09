import { expect, test } from "@playwright/test";
import { apiUser, giveProfile, ORIGIN, PASSWORD, seedAcademic, type ApiUser } from "./helpers";

type Json = { data: any }; // eslint-disable-line @typescript-eslint/no-explicit-any
const json = async (r: { json(): Promise<unknown> }) => (await r.json()) as Json;

test.describe.configure({ mode: "serial" });

let lecturer: ApiUser, admin: ApiUser, alice: ApiUser, bob: ApiUser;
let offeringId: string;

async function loginAs(page: import("@playwright/test").Page, user: ApiUser, expectUrl: RegExp) {
  await page.goto("/login");
  await page.getByLabel("Email atau NIM").fill(user.email);
  await page.getByLabel("Kata sandi", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Masuk" }).click();
  await page.waitForURL(expectUrl);
}

test.beforeAll(async ({ browser }) => {
  lecturer = await apiUser(browser, "dosen", "lecturer");
  admin = await apiUser(browser, "admin", "admin");
  alice = await apiUser(browser, "alice");
  bob = await apiUser(browser, "bob");
  await giveProfile(alice);
  await giveProfile(bob);
  ({ offeringId } = await seedAcademic(lecturer.id));
  expect((await alice.context.request.post("/api/v1/academic/enrollments", { data: { offeringId }, headers: ORIGIN })).status()).toBe(200);
});

test.afterAll(async () => { for (const u of [lecturer, admin, alice, bob]) await u?.context.close(); });

test("a lecturer publishes RPS and contract in the UI; the enrolled student reads them; others cannot", async ({ page, browser }) => {
  await loginAs(page, lecturer, /\/staff$/);
  await page.goto(`/staff/kelas/${offeringId}`);

  await page.getByRole("tab", { name: "RPS" }).click();
  await page.getByLabel("Capaian pembelajaran").fill("Mahasiswa mampu merancang algoritma dasar.");
  await page.getByLabel("Topik").first().fill("Pengantar algoritma");
  await page.getByRole("button", { name: "Simpan RPS" }).click();
  await expect(page.getByText("RPS tersimpan")).toBeVisible();

  await page.getByRole("tab", { name: "Kontrak" }).click();
  await page.getByLabel("Isi kontrak").fill("Kehadiran wajib dan tugas dikumpulkan tepat waktu.");
  await page.getByRole("button", { name: "Simpan kontrak" }).click();
  await expect(page.getByText("Kontrak tersimpan")).toBeVisible();

  await page.getByRole("tab", { name: "Kontrak" }).click();
  await page.getByLabel("Bobot (%)").first().fill("40");
  await page.getByRole("button", { name: "Simpan kontrak" }).click();
  await expect(page.getByText("Total bobot harus 100")).toBeVisible();

  const student = await browser.newContext({ baseURL: "http://localhost:3000" });
  const sp = await student.newPage();
  await loginAs(sp, alice, /\/app/);
  await sp.goto("/app/rps");
  await sp.getByRole("button", { name: /IF.*Kelas IF/ }).first().click();
  await expect(sp.getByText("Pengantar algoritma")).toBeVisible();
  await sp.goto("/app/kontrak-kuliah");
  await sp.getByRole("button", { name: /IF.*Kelas IF/ }).first().click();
  await expect(sp.getByText("Kehadiran wajib dan tugas dikumpulkan tepat waktu.")).toBeVisible();
  await student.close();

  expect((await bob.context.request.get(`/api/v1/academic/offerings/${offeringId}/rps`)).status()).toBe(404);
  expect((await bob.context.request.get(`/api/v1/academic/offerings/${offeringId}/contract`)).status()).toBe(404);
});

test("consultation: student requests, the advisor schedules in the UI, the student sees it", async ({ page, browser }) => {
  expect((await admin.context.request.put(`/api/v1/admin/students/${alice.id}/advisor`, { data: { advisorId: lecturer.id }, headers: ORIGIN })).status()).toBe(200);

  const student = await browser.newContext({ baseURL: "http://localhost:3000" });
  const sp = await student.newPage();
  await loginAs(sp, alice, /\/app/);
  await sp.goto("/app/bimbingan");
  await sp.getByLabel("Topik").fill("Rencana KRS semester depan");
  await sp.getByLabel("Pesan").fill("Mohon arahan memilih mata kuliah pilihan semester depan.");
  await sp.getByRole("button", { name: "Kirim" }).click();
  await expect(sp.getByRole("heading", { name: "Rencana KRS semester depan" })).toBeVisible();

  await loginAs(page, lecturer, /\/staff$/);
  await page.goto("/staff/bimbingan");
  await expect(page.getByRole("heading", { name: /Rencana KRS semester depan/ })).toBeVisible();
  const future = new Date(Date.now() + 2 * 86_400_000);
  const local = new Date(future.getTime() - future.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
  await page.getByLabel("Jadwal").first().fill(local);
  await page.getByRole("button", { name: "Jadwalkan" }).first().click();
  await expect(page.getByText(/Jadwal:/)).toBeVisible();

  await sp.reload();
  await expect(sp.getByText(/Jadwal:/)).toBeVisible();
  await expect(sp.getByText("Terjadwal")).toBeVisible();
  await student.close();

  expect((await json(await bob.context.request.get("/api/v1/academic/consultations"))).data).toEqual([]);
});

test("final project: propose in the UI, the supervisor approves, the student logs guidance", async ({ page, browser }) => {
  const student = await browser.newContext({ baseURL: "http://localhost:3000" });
  const sp = await student.newPage();
  await loginAs(sp, alice, /\/app/);
  await sp.goto("/app/bimbingan");
  await sp.getByRole("tab", { name: "Tugas akhir" }).click();
  await sp.getByLabel("Judul").fill("Sistem absensi QR berputar");
  await sp.getByLabel("Abstrak").fill("Penelitian ini membangun sistem absensi QR berputar untuk perkuliahan kampus.");
  await sp.getByRole("button", { name: "Ajukan usulan" }).click();
  await expect(sp.getByText("Diusulkan")).toBeVisible();

  await loginAs(page, lecturer, /\/staff$/);
  await page.goto("/staff/bimbingan");
  await page.getByRole("tab", { name: /Tugas akhir/ }).click();
  await page.getByRole("button", { name: "Setujui" }).click();
  await expect(page.getByText("approved")).toBeVisible();

  await sp.reload();
  await sp.getByRole("tab", { name: "Tugas akhir" }).click();
  await sp.getByLabel("Tambah catatan bimbingan").fill("Bimbingan bab 1 selesai.");
  await sp.getByRole("button", { name: "Simpan catatan" }).click();
  await expect(sp.getByText("Bimbingan bab 1 selesai.")).toBeVisible();
  await student.close();
});
