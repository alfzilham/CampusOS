import { expect, test } from "@playwright/test";
import { apiUser, giveProfile, newId, ORIGIN, PASSWORD, seedAcademic, setRole, sql, type ApiUser } from "./helpers";

type Json = { data: any }; // eslint-disable-line @typescript-eslint/no-explicit-any
const json = async (r: { json(): Promise<unknown> }) => (await r.json()) as Json;

test.describe.configure({ mode: "serial" });

let lecturer: ApiUser, assistant: ApiUser, otherAssistant: ApiUser, alice: ApiUser, bob: ApiUser, bob2: ApiUser;
let offeringId: string, assistantNpm: string, aliceNpm: string;

test.beforeAll(async ({ browser }) => {
  lecturer = await apiUser(browser, "dosen", "lecturer");
  assistant = await apiUser(browser, "asisten");
  otherAssistant = await apiUser(browser, "asisten2");
  alice = await apiUser(browser, "alice");
  bob = await apiUser(browser, "bob");
  bob2 = await apiUser(browser, "luar");
  assistantNpm = await giveProfile(assistant);
  await giveProfile(otherAssistant);
  aliceNpm = await giveProfile(alice);
  await giveProfile(bob);
  await setRole(assistant.email, "assistant");
  await setRole(otherAssistant.email, "assistant");
  ({ offeringId } = await seedAcademic(lecturer.id));
  await sql('INSERT INTO "class_meeting" (id, "offeringId", weekday, "startMinute", "endMinute", room, kind) VALUES ($1, $2, 3, 600, 720, \'Lab 2\', \'PRAKTIKUM\')', [newId(), offeringId]);
  for (const s of [alice, bob]) expect((await s.context.request.post("/api/v1/academic/enrollments", { data: { offeringId }, headers: ORIGIN })).status()).toBe(200);
});

test.afterAll(async () => { for (const u of [lecturer, assistant, otherAssistant, alice, bob, bob2]) await u?.context.close(); });

test("lab assistants only work on classes they are assigned to", async () => {
  expect((await assistant.context.request.get(`/api/v1/lecturer/offerings/${offeringId}/attendance-sessions`)).status()).toBe(404);
  expect((await json(await assistant.context.request.get("/api/v1/assistant/offerings"))).data).toEqual([]);

  expect((await assistant.context.request.post(`/api/v1/lecturer/offerings/${offeringId}/assistants`, { data: { npm: assistantNpm }, headers: ORIGIN })).status()).toBe(403);
  expect((await alice.context.request.post(`/api/v1/lecturer/offerings/${offeringId}/assistants`, { data: { npm: assistantNpm }, headers: ORIGIN })).status()).toBe(403);
  expect((await lecturer.context.request.post(`/api/v1/lecturer/offerings/${offeringId}/assistants`, { data: { npm: aliceNpm }, headers: ORIGIN })).status()).toBe(404);
  expect((await lecturer.context.request.post(`/api/v1/lecturer/offerings/${offeringId}/assistants`, { data: { npm: assistantNpm }, headers: ORIGIN })).status()).toBe(200);
  expect((await lecturer.context.request.post(`/api/v1/lecturer/offerings/${offeringId}/assistants`, { data: { npm: assistantNpm }, headers: ORIGIN })).status()).toBe(409);

  const mine = await json(await assistant.context.request.get("/api/v1/assistant/offerings"));
  expect(mine.data).toHaveLength(1);
  expect((await json(await assistant.context.request.get("/api/v1/assistant/schedule"))).data[0]).toMatchObject({ weekday: 3, startMinute: 600, kind: "praktikum", room: "Lab 2" });
  expect((await json(await otherAssistant.context.request.get("/api/v1/assistant/offerings"))).data).toEqual([]);
  expect((await otherAssistant.context.request.get(`/api/v1/lecturer/offerings/${offeringId}/attendance-sessions`)).status()).toBe(404);
  expect((await lecturer.context.request.get("/api/v1/assistant/offerings")).status()).toBe(403);
});

test("an assigned assistant runs a session; students check in; staff see the roster and mark manually", async () => {
  const opened = await assistant.context.request.post(`/api/v1/lecturer/offerings/${offeringId}/attendance-sessions`, { data: { meetingNumber: 1, durationMinutes: 30 }, headers: ORIGIN });
  expect(opened.status()).toBe(200);
  const sessionId = (await json(opened)).data.id as string;
  const token = (await json(await assistant.context.request.get(`/api/v1/lecturer/attendance-sessions/${sessionId}/qr`))).data.token as string;
  expect((await alice.context.request.post("/api/v1/academic/attendance/check-in", { data: { token }, headers: ORIGIN })).status()).toBe(200);

  const roster = (await json(await lecturer.context.request.get(`/api/v1/lecturer/attendance-sessions/${sessionId}`))).data;
  const byName = Object.fromEntries(roster.entries.map((e: { student: { id: string }; status: string | null }) => [e.student.id, e.status]));
  expect(byName[alice.id]).toBe("present");
  expect(byName[bob.id]).toBeNull();
  expect(JSON.stringify(roster)).not.toMatch(/qrSecret|lecturerId/);

  expect((await lecturer.context.request.put(`/api/v1/lecturer/attendance-sessions/${sessionId}/records/${bob.id}`, { data: { status: "sick" }, headers: ORIGIN })).status()).toBe(200);
  expect((await otherAssistant.context.request.put(`/api/v1/lecturer/attendance-sessions/${sessionId}/records/${bob.id}`, { data: { status: "present" }, headers: ORIGIN })).status()).toBe(404);
  expect((await alice.context.request.put(`/api/v1/lecturer/attendance-sessions/${sessionId}/records/${bob.id}`, { data: { status: "present" }, headers: ORIGIN })).status()).toBe(403);
  const outsider = bob2;
  expect((await lecturer.context.request.put(`/api/v1/lecturer/attendance-sessions/${sessionId}/records/${outsider.id}`, { data: { status: "present" }, headers: ORIGIN })).status()).toBe(404);

  const bobSummary = await json(await bob.context.request.get(`/api/v1/academic/attendance?offeringId=${offeringId}`));
  expect(bobSummary.data[0].records[0].status).toBe("sick");
  const list = await json(await lecturer.context.request.get(`/api/v1/lecturer/offerings/${offeringId}/attendance-sessions`));
  expect(list.data[0]).toMatchObject({ meetingNumber: 1, enrolled: 2, present: 1 });
});

test("removing the assignment revokes the assistant's access", async () => {
  expect((await lecturer.context.request.delete(`/api/v1/lecturer/offerings/${offeringId}/assistants/${assistant.id}`, { headers: ORIGIN })).status()).toBe(200);
  expect((await assistant.context.request.get(`/api/v1/lecturer/offerings/${offeringId}/attendance-sessions`)).status()).toBe(404);
  expect((await lecturer.context.request.delete(`/api/v1/lecturer/offerings/${offeringId}/assistants/${assistant.id}`, { headers: ORIGIN })).status()).toBe(404);
});

test("lecturer UI: open a session, show the QR code and correct a student's status", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email atau NIM").fill(lecturer.email);
  await page.getByLabel("Kata sandi", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/staff$/);
  await page.goto(`/staff/kelas/${offeringId}`);
  await page.getByRole("tab", { name: "Absensi" }).click();
  await page.getByLabel("Pertemuan ke").fill("2");
  await page.getByRole("button", { name: "Buka sesi" }).click();
  await expect(page.getByRole("img", { name: /Kode QR absensi/ })).toBeVisible();
  const select = page.getByLabel(/Status .*alice/i).or(page.getByLabel(/^Status /).first());
  await select.first().selectOption("permitted");
  await expect(page.getByText("manual").first()).toBeVisible();
  await page.getByRole("button", { name: "Tutup sesi" }).click();
  await expect(page.getByText("Ditutup").first()).toBeVisible();
});

test("assistant UI: the staff area lists assigned classes and the weekly schedule", async ({ page }) => {
  await lecturer.context.request.post(`/api/v1/lecturer/offerings/${offeringId}/assistants`, { data: { npm: assistantNpm }, headers: ORIGIN });
  await page.goto("/login");
  await page.getByLabel("Email atau NIM").fill(assistant.email);
  await page.getByLabel("Kata sandi", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Masuk" }).click();
  await page.waitForURL(/\/app/);
  await page.goto("/staff/asisten");
  await expect(page.getByRole("link", { name: /IF.*Kelas IF/ }).first()).toBeVisible();
  await page.goto("/staff/asisten/jadwal");
  await expect(page.getByRole("cell", { name: "Rabu" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Lab 2" })).toBeVisible();
});
