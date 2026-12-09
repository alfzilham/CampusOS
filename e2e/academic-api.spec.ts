import { expect, test } from "@playwright/test";
import { apiUser, giveProfile, newId, ORIGIN, seedAcademic, sql, type ApiUser } from "./helpers";

type Json = { data: any; error?: { code: string }; meta?: any }; // eslint-disable-line @typescript-eslint/no-explicit-any
const json = async (response: { json(): Promise<unknown> }) => (await response.json()) as Json;

test.describe.configure({ mode: "serial" });

let lecturer: ApiUser, otherLecturer: ApiUser, admin: ApiUser, alice: ApiUser, bob: ApiUser;
let semesterId: string, offeringId: string, otherOfferingId: string;
let aliceEnrollmentId: string;

test.beforeAll(async ({ browser }) => {
  lecturer = await apiUser(browser, "dosen", "lecturer");
  otherLecturer = await apiUser(browser, "dosen2", "lecturer");
  admin = await apiUser(browser, "admin", "admin");
  alice = await apiUser(browser, "alice");
  bob = await apiUser(browser, "bob");
  await giveProfile(alice);
  await giveProfile(bob);
  ({ semesterId, offeringId, otherOfferingId } = await seedAcademic(lecturer.id));
});

test.afterAll(async () => {
  for (const user of [lecturer, otherLecturer, admin, alice, bob]) await user?.context.close();
});

test("KRS: a student enrolls, rules apply, and nobody else sees or drops the enrollment", async () => {
  const enrolled = await alice.context.request.post("/api/v1/academic/enrollments", { data: { offeringId }, headers: ORIGIN });
  expect(enrolled.status()).toBe(200);
  aliceEnrollmentId = (await json(enrolled)).data.id;

  const again = await alice.context.request.post("/api/v1/academic/enrollments", { data: { offeringId }, headers: ORIGIN });
  expect(again.status()).toBe(409);

  const aliceKrs = await json(await alice.context.request.get(`/api/v1/academic/enrollments?semesterId=${semesterId}`));
  expect(aliceKrs.data.totalSks).toBe(3);
  expect(aliceKrs.data.enrollments.map((e: { id: string }) => e.id)).toContain(aliceEnrollmentId);

  const bobKrs = await json(await bob.context.request.get(`/api/v1/academic/enrollments?semesterId=${semesterId}`));
  expect(bobKrs.data.enrollments).toEqual([]);
  expect((await bob.context.request.delete(`/api/v1/academic/enrollments/${aliceEnrollmentId}`, { headers: ORIGIN })).status()).toBe(404);
  const stillThere = await json(await alice.context.request.get(`/api/v1/academic/enrollments?semesterId=${semesterId}`));
  expect(stillThere.data.enrollments).toHaveLength(1);

  const join = await bob.context.request.post("/api/v1/academic/enrollments", { data: { joinCode: "WRONG-CODE" }, headers: ORIGIN });
  expect(join.status()).toBe(404);
});

test("catalog never exposes join codes and lecturers cannot enroll", async () => {
  const list = await alice.context.request.get(`/api/v1/academic/offerings?semesterId=${semesterId}`);
  expect(JSON.stringify(await list.json())).not.toMatch(/joinCode|JOIN[0-9A-F]{6}/i);
  const asLecturer = await lecturer.context.request.post("/api/v1/academic/enrollments", { data: { offeringId: otherOfferingId }, headers: ORIGIN });
  expect(asLecturer.status()).toBe(403);
  expect((await lecturer.context.request.get("/api/v1/academic/enrollments")).status()).toBe(403);
});

test("RPS and contract: only enrolled students, the class lecturer and admins can read; only the class lecturer or admin can write", async () => {
  const rps = { objectives: "Memahami dasar algoritma dan pemrograman", weeks: [{ week: 1, topic: "Pengantar algoritma" }], references: ["Cormen, Introduction to Algorithms"] };
  expect((await lecturer.context.request.put(`/api/v1/lecturer/offerings/${offeringId}/rps`, { data: rps, headers: ORIGIN })).status()).toBe(200);
  expect((await otherLecturer.context.request.put(`/api/v1/lecturer/offerings/${offeringId}/rps`, { data: rps, headers: ORIGIN })).status()).toBe(404);
  expect((await alice.context.request.put(`/api/v1/lecturer/offerings/${offeringId}/rps`, { data: rps, headers: ORIGIN })).status()).toBe(403);

  expect((await json(await alice.context.request.get(`/api/v1/academic/offerings/${offeringId}/rps`))).data.weeks).toHaveLength(1);
  expect((await bob.context.request.get(`/api/v1/academic/offerings/${offeringId}/rps`)).status()).toBe(404);
  expect((await otherLecturer.context.request.get(`/api/v1/academic/offerings/${offeringId}/contract`)).status()).toBe(404);
  expect((await admin.context.request.get(`/api/v1/academic/offerings/${offeringId}/contract`)).status()).toBe(200);
});

test("grades, finance and student card are strictly per student and hide unpublished grades", async () => {
  const gradeId = newId();
  await sql('INSERT INTO "grade" (id, "enrollmentId", score, letter, points, published, "updatedAt") VALUES ($1, $2, 88, \'A\', 4.0, true, now())', [gradeId, aliceEnrollmentId]);
  await sql('INSERT INTO "finance_record" (id, "studentId", description, "amountIdr", status) VALUES ($1, $2, \'UKT Semester\', 2500000, \'BILLED\')', [newId(), alice.id]);

  const aliceKhs = await json(await alice.context.request.get("/api/v1/academic/grades"));
  expect(aliceKhs.data.ipk).toBe(4);
  expect(aliceKhs.data.semesters.flatMap((s: { items: unknown[] }) => s.items)).toHaveLength(1);
  const bobKhs = await json(await bob.context.request.get("/api/v1/academic/grades"));
  expect(bobKhs.data).toEqual({ semesters: [], ipk: null, totalSks: 0 });

  await sql('UPDATE "grade" SET published = false WHERE id = $1', [gradeId]);
  expect((await json(await alice.context.request.get("/api/v1/academic/grades"))).data.semesters).toEqual([]);

  expect((await json(await alice.context.request.get("/api/v1/me/finance"))).data.outstandingIdr).toBe(2500000);
  const bobFinance = await json(await bob.context.request.get("/api/v1/me/finance"));
  expect(bobFinance.data).toEqual({ outstandingIdr: 0, records: [] });

  const card = await json(await alice.context.request.get("/api/v1/me/student-card"));
  expect(card.data).toMatchObject({ studyProgram: "Informatika", cohort: 2024, status: "active" });
  expect((await json(await bob.context.request.get("/api/v1/me/student-card"))).data.status).toBe("inactive");
  expect((await lecturer.context.request.get("/api/v1/me/finance")).status()).toBe(403);
});

test("attendance: rotating QR, enrolled-only check-in, idempotency and isolation", async () => {
  const opened = await lecturer.context.request.post(`/api/v1/lecturer/offerings/${offeringId}/attendance-sessions`, { data: { meetingNumber: 1, durationMinutes: 30 }, headers: ORIGIN });
  expect(opened.status()).toBe(200);
  const sessionId = (await json(opened)).data.id;
  expect((await lecturer.context.request.post(`/api/v1/lecturer/offerings/${offeringId}/attendance-sessions`, { data: { meetingNumber: 1 }, headers: ORIGIN })).status()).toBe(409);
  expect((await otherLecturer.context.request.post(`/api/v1/lecturer/offerings/${offeringId}/attendance-sessions`, { data: { meetingNumber: 2 }, headers: ORIGIN })).status()).toBe(404);

  expect((await otherLecturer.context.request.get(`/api/v1/lecturer/attendance-sessions/${sessionId}/qr`)).status()).toBe(404);
  expect((await alice.context.request.get(`/api/v1/lecturer/attendance-sessions/${sessionId}/qr`)).status()).toBe(403);
  const qr = await json(await lecturer.context.request.get(`/api/v1/lecturer/attendance-sessions/${sessionId}/qr`));
  const token = qr.data.token as string;

  expect((await bob.context.request.post("/api/v1/academic/attendance/check-in", { data: { token }, headers: ORIGIN })).status()).toBe(403);
  expect((await alice.context.request.post("/api/v1/academic/attendance/check-in", { data: { token: token.slice(0, -3) + "AAA" }, headers: ORIGIN })).status()).toBe(400);
  const first = await json(await alice.context.request.post("/api/v1/academic/attendance/check-in", { data: { token }, headers: ORIGIN }));
  expect(first.data).toMatchObject({ status: "present", alreadyChecked: false });
  const second = await json(await alice.context.request.post("/api/v1/academic/attendance/check-in", { data: { token }, headers: ORIGIN }));
  expect(second.data.alreadyChecked).toBe(true);

  const summary = await json(await alice.context.request.get(`/api/v1/academic/attendance?offeringId=${offeringId}`));
  expect(summary.data[0]).toMatchObject({ sessionsHeld: 1, present: 1, percentage: 100 });
  expect((await json(await bob.context.request.get(`/api/v1/academic/attendance?offeringId=${offeringId}`))).data).toEqual([]);

  expect((await lecturer.context.request.post(`/api/v1/lecturer/attendance-sessions/${sessionId}/close`, { headers: ORIGIN })).status()).toBe(200);
  expect((await alice.context.request.post("/api/v1/academic/attendance/check-in", { data: { token }, headers: ORIGIN })).status()).toBe(409);
  expect((await lecturer.context.request.get(`/api/v1/lecturer/attendance-sessions/${sessionId}/qr`)).status()).toBe(409);
});

test("consultations and final project stay between the student and their advisor", async () => {
  const request = { topic: "Pemilihan mata kuliah", message: "Mohon arahan memilih mata kuliah semester depan" };
  expect((await alice.context.request.post("/api/v1/academic/consultations", { data: request, headers: ORIGIN })).status()).toBe(409);

  expect((await alice.context.request.put(`/api/v1/admin/students/${alice.id}/advisor`, { data: { advisorId: lecturer.id }, headers: ORIGIN })).status()).toBe(403);
  expect((await admin.context.request.put(`/api/v1/admin/students/${alice.id}/advisor`, { data: { advisorId: bob.id }, headers: ORIGIN })).status()).toBe(400);
  expect((await admin.context.request.put(`/api/v1/admin/students/${alice.id}/advisor`, { data: { advisorId: lecturer.id }, headers: ORIGIN })).status()).toBe(200);

  const created = await json(await alice.context.request.post("/api/v1/academic/consultations", { data: request, headers: ORIGIN }));
  const consultationId = created.data.id as string;
  expect((await json(await bob.context.request.get("/api/v1/academic/consultations"))).data).toEqual([]);
  expect((await bob.context.request.post(`/api/v1/academic/consultations/${consultationId}/cancel`, { headers: ORIGIN })).status()).toBe(404);

  const inbox = await json(await lecturer.context.request.get("/api/v1/lecturer/consultations?status=requested"));
  expect(inbox.data.map((c: { id: string }) => c.id)).toContain(consultationId);
  expect((await json(await otherLecturer.context.request.get("/api/v1/lecturer/consultations"))).data).toEqual([]);
  expect((await otherLecturer.context.request.patch(`/api/v1/lecturer/consultations/${consultationId}`, { data: { status: "cancelled" }, headers: ORIGIN })).status()).toBe(404);
  const when = new Date(Date.now() + 86_400_000).toISOString();
  expect((await lecturer.context.request.patch(`/api/v1/lecturer/consultations/${consultationId}`, { data: { status: "scheduled", scheduledAt: when }, headers: ORIGIN })).status()).toBe(200);

  const proposal = { title: "Sistem Absensi QR Berputar", abstract: "Penelitian ini merancang sistem absensi berbasis QR berputar untuk kelas perkuliahan." };
  const project = await json(await alice.context.request.post("/api/v1/academic/final-project", { data: proposal, headers: ORIGIN }));
  expect(project.data.status).toBe("proposed");
  expect((await json(await bob.context.request.get("/api/v1/academic/final-project"))).data).toBeNull();
  expect((await alice.context.request.post("/api/v1/academic/final-project/logs", { data: { summary: "Bimbingan awal" }, headers: ORIGIN })).status()).toBe(409);
  const projectId = project.data.id as string;
  expect((await otherLecturer.context.request.post(`/api/v1/lecturer/final-projects/${projectId}/decision`, { data: { decision: "approve" }, headers: ORIGIN })).status()).toBe(404);
  expect((await lecturer.context.request.post(`/api/v1/lecturer/final-projects/${projectId}/decision`, { data: { decision: "approve" }, headers: ORIGIN })).status()).toBe(200);
  expect((await alice.context.request.post("/api/v1/academic/final-project/logs", { data: { summary: "Bimbingan bab 1" }, headers: ORIGIN })).status()).toBe(200);
  expect((await json(await alice.context.request.get("/api/v1/academic/final-project"))).data.logs).toHaveLength(1);
});

test("calendar is shared but only admins write", async () => {
  const event = { title: "Ujian Tengah Semester", kind: "exam", startsOn: "2026-12-14", endsOn: "2026-12-18", semesterId };
  expect((await lecturer.context.request.post("/api/v1/admin/calendar-events", { data: event, headers: ORIGIN })).status()).toBe(403);
  const created = await json(await admin.context.request.post("/api/v1/admin/calendar-events", { data: event, headers: ORIGIN }));
  const listed = await json(await bob.context.request.get(`/api/v1/academic/calendar?semesterId=${semesterId}`));
  expect(listed.data.map((e: { id: string }) => e.id)).toContain(created.data.id);
  expect((await bob.context.request.delete(`/api/v1/admin/calendar-events/${created.data.id}`, { headers: ORIGIN })).status()).toBe(403);
});

test("unauthenticated requests and cross-origin writes are refused", async ({ request }) => {
  for (const path of ["/api/v1/academic/enrollments", "/api/v1/academic/grades", "/api/v1/me/finance", "/api/v1/academic/attendance", "/api/v1/academic/final-project"]) {
    expect((await request.get(path)).status(), path).toBe(401);
  }
  const crossOrigin = await alice.context.request.post("/api/v1/academic/enrollments", { data: { offeringId: otherOfferingId }, headers: { Origin: "https://evil.example" } });
  expect(crossOrigin.status()).toBe(403);
});
