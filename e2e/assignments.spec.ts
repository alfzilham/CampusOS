import { expect, test } from "@playwright/test";
import { apiUser, giveProfile, ORIGIN, PASSWORD, seedAcademic, sql, type ApiUser } from "./helpers";

type Json = { data: any }; // eslint-disable-line @typescript-eslint/no-explicit-any
const json = async (r: { json(): Promise<unknown> }) => (await r.json()) as Json;

test.describe.configure({ mode: "serial" });

let lecturer: ApiUser, rival: ApiUser, alice: ApiUser, bob: ApiUser, carol: ApiUser;
let offeringId: string, assignmentId: string, aliceTaskId: string;

const taskFor = async (user: ApiUser) => (await json(await user.context.request.get("/api/v1/tasks?limit=100"))).data.find((t: { source: string }) => t.source === "CampusOS");

test.beforeAll(async ({ browser }) => {
  lecturer = await apiUser(browser, "dosen", "lecturer");
  rival = await apiUser(browser, "rival", "lecturer");
  alice = await apiUser(browser, "alice");
  bob = await apiUser(browser, "bob");
  carol = await apiUser(browser, "carol");
  for (const s of [alice, bob, carol]) await giveProfile(s);
  ({ offeringId } = await seedAcademic(lecturer.id));
  expect((await alice.context.request.post("/api/v1/academic/enrollments", { data: { offeringId }, headers: ORIGIN })).status()).toBe(200);
});

test.afterAll(async () => { for (const u of [lecturer, rival, alice, bob, carol]) await u?.context.close(); });

test("a lecturer creates an assignment in the UI; students receive a task and a notification, including late joiners", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email atau NIM").fill(lecturer.email);
  await page.getByLabel("Kata sandi", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/staff$/);
  await page.goto(`/staff/kelas/${offeringId}`);
  await page.getByRole("tab", { name: "Tugas" }).click();
  await page.getByLabel("Judul").fill("Latihan Algoritma 1");
  await page.getByLabel("Instruksi").fill("Kerjakan soal 1 sampai 5 pada modul.");
  await page.getByRole("button", { name: "Buat tugas" }).click();
  await expect(page.getByText("Latihan Algoritma 1").first()).toBeVisible();

  const task = await taskFor(alice);
  expect(task).toMatchObject({ title: "Latihan Algoritma 1", points: 100, status: "assigned" });
  aliceTaskId = task.id;
  expect(JSON.stringify((await json(await alice.context.request.get("/api/v1/notifications"))).data)).toContain("Tugas baru");
  expect(await taskFor(bob)).toBeUndefined();

  expect((await bob.context.request.post("/api/v1/academic/enrollments", { data: { offeringId }, headers: ORIGIN })).status()).toBe(200);
  expect((await taskFor(bob)).title).toBe("Latihan Algoritma 1");

  assignmentId = (await json(await lecturer.context.request.get(`/api/v1/lecturer/offerings/${offeringId}/assignments`))).data[0].id;
});

test("a student submits in the UI and sees the status; others cannot touch the submission", async ({ browser }) => {
  const context = await browser.newContext({ baseURL: "http://localhost:3000" });
  const page = await context.newPage();
  await page.goto("/login");
  await page.getByLabel("Email atau NIM").fill(alice.email);
  await page.getByLabel("Kata sandi", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Masuk" }).click();
  await page.waitForURL(/\/app/);
  await page.goto(`/app/tugas/${aliceTaskId}`);
  await page.getByLabel("Jawaban").fill("Jawaban saya untuk soal 1 sampai 5.");
  await page.getByRole("button", { name: "Kumpulkan" }).click();
  await expect(page.getByText("Terkumpul").first()).toBeVisible();
  await context.close();

  expect((await taskFor(alice)).status).toBe("done");
  const mine = await json(await alice.context.request.get(`/api/v1/tasks/${aliceTaskId}/submission`));
  expect(mine.data.body).toContain("Jawaban saya");
  expect((await bob.context.request.get(`/api/v1/tasks/${aliceTaskId}/submission`)).status()).toBe(404);
  expect((await bob.context.request.put(`/api/v1/tasks/${aliceTaskId}/submission`, { data: { body: "curang" }, headers: ORIGIN })).status()).toBe(404);
  expect((await lecturer.context.request.put(`/api/v1/tasks/${aliceTaskId}/submission`, { data: { body: "x" }, headers: ORIGIN })).status()).toBe(403);
});

test("grading: only the class lecturer, within max points, and graded work is locked", async ({ page }) => {
  expect((await rival.context.request.get(`/api/v1/lecturer/assignments/${assignmentId}`)).status()).toBe(404);
  expect((await alice.context.request.get(`/api/v1/lecturer/assignments/${assignmentId}`)).status()).toBe(403);
  expect((await rival.context.request.put(`/api/v1/lecturer/assignments/${assignmentId}/submissions/${alice.id}/grade`, { data: { score: 90 }, headers: ORIGIN })).status()).toBe(404);
  expect((await lecturer.context.request.put(`/api/v1/lecturer/assignments/${assignmentId}/submissions/${bob.id}/grade`, { data: { score: 90 }, headers: ORIGIN })).status()).toBe(409);
  expect((await lecturer.context.request.put(`/api/v1/lecturer/assignments/${assignmentId}/submissions/${alice.id}/grade`, { data: { score: 101 }, headers: ORIGIN })).status()).toBe(400);

  await page.goto("/login");
  await page.getByLabel("Email atau NIM").fill(lecturer.email);
  await page.getByLabel("Kata sandi", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/staff$/);
  await page.goto(`/staff/kelas/${offeringId}`);
  await page.getByRole("tab", { name: "Tugas" }).click();
  await page.getByRole("button", { name: /Latihan Algoritma 1/ }).click();
  await page.getByLabel(/^Nilai/).first().fill("90");
  await page.getByLabel("Masukan").first().fill("Bagus, perhatikan kompleksitas.");
  await page.getByRole("button", { name: "Simpan nilai" }).click();
  await expect(page.getByText("Dinilai").first()).toBeVisible();

  const graded = (await json(await alice.context.request.get(`/api/v1/tasks/${aliceTaskId}/submission`))).data;
  expect(graded).toMatchObject({ score: 90, feedback: "Bagus, perhatikan kompleksitas." });
  expect((await alice.context.request.put(`/api/v1/tasks/${aliceTaskId}/submission`, { data: { body: "ubah" }, headers: ORIGIN })).status()).toBe(409);
  expect(JSON.stringify((await json(await alice.context.request.get("/api/v1/notifications"))).data)).toContain("dinilai");
});

test("deadlines: late work needs permission and is flagged; past due dates cannot be created", async () => {
  const past = await lecturer.context.request.post(`/api/v1/lecturer/offerings/${offeringId}/assignments`, { data: { title: "Terlambat", instructions: "Uji tenggat", dueAt: "2020-01-01T00:00:00.000Z" }, headers: ORIGIN });
  expect(past.status()).toBe(400);
  const created = await json(await lecturer.context.request.post(`/api/v1/lecturer/offerings/${offeringId}/assignments`, { data: { title: "Tenggat singkat", instructions: "Uji tenggat", dueAt: new Date(Date.now() + 3_600_000).toISOString() }, headers: ORIGIN }));
  const task = (await json(await alice.context.request.get("/api/v1/tasks?limit=100"))).data.find((t: { title: string }) => t.title === "Tenggat singkat");
  await sql('UPDATE "Task" SET "dueAt" = now() - interval \'1 hour\' WHERE id = $1', [task.id]);
  expect((await alice.context.request.put(`/api/v1/tasks/${task.id}/submission`, { data: { body: "terlambat" }, headers: ORIGIN })).status()).toBe(409);
  await sql('UPDATE "Task" SET "allowLate" = true WHERE id = $1', [task.id]);
  const late = await json(await alice.context.request.put(`/api/v1/tasks/${task.id}/submission`, { data: { body: "terlambat" }, headers: ORIGIN }));
  expect(late.data.late).toBe(true);
  expect(created.data.id).toBeTruthy();
});

test("legacy tasks without an assignment do not accept submissions; non-members never get tasks", async () => {
  const legacyId = "legacy-" + Date.now();
  await sql('INSERT INTO "Task" (id, "ownerId", "courseId", title, instructions, category, "postedAt", source, status, "allowLate", "updatedAt") VALUES ($1, $2, \'x\', \'Lama\', \'Tugas lama\', \'Tugas\', now(), \'Classroom\', \'ASSIGNED\', false, now())', [legacyId, alice.id]);
  expect((await alice.context.request.get(`/api/v1/tasks/${legacyId}/submission`)).status()).toBe(404);
  expect((await alice.context.request.put(`/api/v1/tasks/${legacyId}/submission`, { data: { body: "x" }, headers: ORIGIN })).status()).toBe(404);
  expect(await taskFor(carol)).toBeUndefined();
});
