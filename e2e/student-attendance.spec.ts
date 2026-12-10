import { expect, test } from "@playwright/test";
import { apiUser, giveProfile, ORIGIN, seedAcademic, type ApiUser } from "./helpers";

type Json = { data: any }; // eslint-disable-line @typescript-eslint/no-explicit-any
const json = async (r: { json(): Promise<unknown> }) => (await r.json()) as Json;

let lecturer: ApiUser, alice: ApiUser, bob: ApiUser, offeringId: string, sessionId: string;

test.beforeAll(async ({ browser }) => {
  [lecturer, alice, bob] = [await apiUser(browser, "dosen", "lecturer"), await apiUser(browser, "alice"), await apiUser(browser, "bob")];
  for (const s of [alice, bob]) await giveProfile(s);
  ({ offeringId } = await seedAcademic(lecturer.id));
  expect((await alice.context.request.post("/api/v1/academic/enrollments", { data: { offeringId }, headers: ORIGIN })).status()).toBe(200);
  const opened = await lecturer.context.request.post(`/api/v1/lecturer/offerings/${offeringId}/attendance-sessions`, { data: { meetingNumber: 1, durationMinutes: 30 }, headers: ORIGIN });
  sessionId = (await json(opened)).data.id;
});

test.afterAll(async () => { for (const u of [lecturer, alice, bob]) await u?.context.close(); });

test("the classroom QR link checks the student in and the summary and class history show it", async () => {
  const token = (await json(await lecturer.context.request.get(`/api/v1/lecturer/attendance-sessions/${sessionId}/qr`))).data.token as string;
  const page = await alice.context.newPage();
  await page.goto(`/app/absensi#t=${encodeURIComponent(token)}`);
  await expect(page.getByText("Kehadiran Anda tercatat.")).toBeVisible();
  expect(page.url()).not.toContain(token);
  const row = page.getByRole("list", { name: "Kehadiran per kelas" }).getByRole("listitem").first();
  await expect(row.getByText("Hadir 1")).toBeVisible();
  await expect(row.getByText("100%")).toBeVisible();

  await page.goto(`/app/kelas/${offeringId}/presensi`);
  await expect(page.getByRole("cell", { name: "Hadir" })).toBeVisible();
  await page.close();

  // A student outside the class cannot use the same code.
  const other = await bob.context.newPage();
  await other.goto(`/app/absensi#t=${encodeURIComponent(token)}`);
  await expect(other.getByText("Absen belum berhasil")).toBeVisible();
  await other.close();
});

test("old assistant pages send assistants to the staff area", async ({ browser }) => {
  const assistant = await apiUser(browser, "asisten");
  await giveProfile(assistant);
  const { sql } = await import("./helpers");
  await sql('UPDATE "user" SET role = $1 WHERE id = $2', ["assistant", assistant.id]);
  const page = await assistant.context.newPage();
  await page.goto("/app/asisten-lab/jadwal");
  await expect(page).toHaveURL(/\/staff\/asisten/);
  await assistant.context.close();
});
