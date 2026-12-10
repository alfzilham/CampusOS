import { expect, test } from "@playwright/test";
import { apiUser, giveProfile, newId, ORIGIN, seedAcademic, sql, type ApiUser } from "./helpers";

type Json = { data: any }; // eslint-disable-line @typescript-eslint/no-explicit-any
const json = async (r: { json(): Promise<unknown> }) => (await r.json()) as Json;

let alice: ApiUser, bob: ApiUser, lecturer: ApiUser, semesterId: string, offeringId: string;

test.beforeAll(async ({ browser }) => {
  [alice, bob, lecturer] = [await apiUser(browser, "alice"), await apiUser(browser, "bob"), await apiUser(browser, "dosen", "lecturer")];
  await giveProfile(alice);
  ({ semesterId, offeringId } = await seedAcademic(lecturer.id));
  // Monday 08:00-09:40 lecture and Wednesday 13:00-15:00 lab, campus time.
  await sql(`INSERT INTO "class_meeting" (id, "offeringId", weekday, "startMinute", "endMinute", room, kind) VALUES ($1, $2, 1, 480, 580, 'A1', 'KULIAH'), ($3, $2, 3, 780, 900, 'Lab 2', 'PRAKTIKUM')`, [newId(), offeringId, newId()]);
  expect((await alice.context.request.post("/api/v1/academic/enrollments", { data: { offeringId }, headers: ORIGIN })).status()).toBe(200);
});

test.afterAll(async () => { for (const u of [alice, bob, lecturer]) await u?.context.close(); });

test("class and schedule endpoints read the shared model for students and lecturers, and nobody else", async () => {
  const classes = (await json(await alice.context.request.get("/api/v1/classes?limit=50"))).data;
  const mine = classes.find((c: { id: string }) => c.id === offeringId);
  expect(mine).toMatchObject({ courseId: offeringId, termId: semesterId, source: "CampusOS", archived: false });
  expect(mine.events.length).toBeGreaterThan(0);
  expect(mine.events[0].startsAt).toMatch(/T(01|06):00:00\.000Z$/); // 08:00 or 13:00 in UTC+7

  expect((await json(await alice.context.request.get(`/api/v1/classes/${offeringId}`))).data.id).toBe(offeringId);
  expect((await bob.context.request.get(`/api/v1/classes/${offeringId}`)).status()).toBe(404);
  expect((await json(await lecturer.context.request.get("/api/v1/classes?limit=50"))).data.map((c: { id: string }) => c.id)).toContain(offeringId);

  expect((await json(await alice.context.request.get("/api/v1/schedule/terms"))).data.map((t: { id: string }) => t.id)).toContain(semesterId);
  const courses = (await json(await alice.context.request.get(`/api/v1/schedule/courses?termId=${semesterId}`))).data;
  expect(courses.map((c: { id: string }) => c.id)).toEqual([offeringId]);

  const from = new Date(); const to = new Date(Date.now() + 14 * 86_400_000);
  const events = (await json(await alice.context.request.get(`/api/v1/schedule/events?from=${from.toISOString()}&to=${to.toISOString()}&limit=100`))).data;
  expect(events.filter((e: { courseId: string }) => e.courseId === offeringId).length).toBeGreaterThanOrEqual(2);
  expect(new Set(events.map((e: { kind: string }) => e.kind))).toEqual(new Set(["kuliah", "praktikum"]));
  expect((await json(await bob.context.request.get(`/api/v1/schedule/events?from=${from.toISOString()}&to=${to.toISOString()}`))).data).toHaveLength(0);

  // Dropping the class removes it from the schedule.
  const enrollmentId = (await sql<{ id: string }>('SELECT id FROM "enrollment" WHERE "studentId" = $1 AND "offeringId" = $2', [alice.id, offeringId]))[0].id;
  expect((await alice.context.request.delete(`/api/v1/academic/enrollments/${enrollmentId}`, { headers: ORIGIN })).status()).toBe(200);
  expect((await alice.context.request.get(`/api/v1/classes/${offeringId}`)).status()).toBe(404);
});
