import { expect, test } from "@playwright/test";
import { apiUser, giveProfile, ORIGIN, PASSWORD, sql, type ApiUser } from "./helpers";

type Json = { data: any }; // eslint-disable-line @typescript-eslint/no-explicit-any
const json = async (r: { json(): Promise<unknown> }) => (await r.json()) as Json;
const post = (user: ApiUser, type: string, csv: string, dryRun = true) =>
  user.context.request.post(`/api/v1/admin/imports/${type}?dryRun=${dryRun}`, { data: csv, headers: { ...ORIGIN, "Content-Type": "text/csv" } });

test.describe.configure({ mode: "serial" });

let admin: ApiUser, lecturer: ApiUser, alice: ApiUser, bob: ApiUser;
let aliceNpm: string, bobNpm: string;
const tag = Date.now().toString(36).toUpperCase();
const SEM = `IMP-${tag}`;
const COURSE = `IM${tag.slice(-4)}`;

test.beforeAll(async ({ browser }) => {
  admin = await apiUser(browser, "admin", "admin");
  lecturer = await apiUser(browser, "dosen", "lecturer");
  alice = await apiUser(browser, "alice");
  bob = await apiUser(browser, "bob");
  aliceNpm = await giveProfile(alice);
  bobNpm = await giveProfile(bob);
});

test.afterAll(async () => { for (const u of [admin, lecturer, alice, bob]) await u?.context.close(); });

test("only admins can import or download templates", async () => {
  for (const user of [lecturer, alice]) {
    expect((await post(user, "finance", "npm,description,amount_idr\n1,2,3\n")).status()).toBe(403);
    expect((await user.context.request.get("/api/v1/admin/imports/finance/template")).status()).toBe(403);
  }
  const template = await admin.context.request.get("/api/v1/admin/imports/offerings/template");
  expect(template.headers()["content-type"]).toContain("text/csv");
  expect(await template.text()).toContain("semester_code,course_code,title");
  expect((await post(admin, "users", "a,b\n1,2\n")).status()).toBe(400);
});

test("semesters, classes, enrollments, grades and finance import end to end with dry runs and error reporting", async () => {
  const semesters = `code,label,starts_on,ends_on,krs_opens_at,krs_closes_at,active\n${SEM},Uji Impor,2027-08-23,2027-12-17,2020-01-01T00:00:00+07:00,2099-01-01T00:00:00+07:00,true\n`;
  const dry = await json(await post(admin, "semesters", semesters));
  expect(dry.data).toMatchObject({ dryRun: true, committed: false, created: 1, errorCount: 0 });
  expect((await sql('SELECT 1 FROM "semester" WHERE code = $1', [SEM])).length).toBe(0);
  expect((await json(await post(admin, "semesters", semesters, false))).data).toMatchObject({ committed: true, created: 1 });
  expect((await json(await post(admin, "semesters", semesters, false))).data).toMatchObject({ committed: true, created: 0, updated: 1 });

  const badOfferings = `semester_code,course_code,title,section,sks,lecturer_email,meetings\n${SEM},${COURSE},Pemrograman,A,3,${lecturer.email},"1 08:00-09:40 R101 kuliah"\n${SEM},${COURSE}B,Basis Data,A,99,nobody@kampus.ac.id,\n${SEM},${COURSE}C,Jaringan,A,3,${lecturer.email},"9 08:00-09:40"\n`;
  const rejected = (await json(await post(admin, "offerings", badOfferings, false))).data;
  expect(rejected).toMatchObject({ committed: false, errorCount: 2 });
  expect(rejected.errors.map((e: { row: number }) => e.row)).toEqual([3, 4]);
  expect((await sql('SELECT 1 FROM "class_offering" WHERE code = $1', [COURSE])).length).toBe(0);

  const offerings = `semester_code,course_code,title,section,sks,lecturer_email,room,capacity,meetings\n${SEM},${COURSE},Pemrograman,A,3,${lecturer.email},R101,1,"1 08:00-09:40 R101 kuliah; 3 10:00-12:00 Lab2 praktikum"\n`;
  expect((await json(await post(admin, "offerings", offerings, false))).data).toMatchObject({ committed: true, created: 1 });
  const mine = (await json(await lecturer.context.request.get("/api/v1/lecturer/offerings"))).data.find((o: { code: string }) => o.code === COURSE);
  expect(mine.meetings).toHaveLength(2);
  expect(mine.capacity).toBe(1);

  const enroll = `semester_code,course_code,section,npm\n${SEM},${COURSE},A,${aliceNpm}\n${SEM},${COURSE},A,${bobNpm}\n`;
  const full = (await json(await post(admin, "enrollments", enroll, false))).data;
  expect(full).toMatchObject({ committed: false, errors: [{ row: 3, message: "kelas sudah penuh" }] });
  expect((await sql('SELECT 1 FROM "enrollment" e JOIN "class_offering" o ON o.id = e."offeringId" WHERE o.code = $1', [COURSE])).length).toBe(0);
  await sql('UPDATE "class_offering" SET capacity = 5 WHERE code = $1', [COURSE]);
  expect((await json(await post(admin, "enrollments", enroll, false))).data).toMatchObject({ committed: true, created: 2 });
  expect((await json(await post(admin, "enrollments", enroll, false))).data).toMatchObject({ committed: true, created: 0 });

  const grades = `semester_code,course_code,section,npm,score,published\n${SEM},${COURSE},A,${aliceNpm},91,true\n${SEM},${COURSE},A,${bobNpm},72,false\n`;
  expect((await json(await post(admin, "grades", grades, false))).data).toMatchObject({ committed: true, created: 2 });
  const khs = (await json(await alice.context.request.get("/api/v1/academic/grades"))).data;
  expect(khs.ipk).toBe(4);
  expect((await json(await bob.context.request.get("/api/v1/academic/grades"))).data.semesters).toEqual([]);

  const finance = `npm,description,amount_idr,status,due_on,reference\n${aliceNpm},UKT Uji,2500000,billed,2027-09-15,UKT-${tag}\n`;
  await post(admin, "finance", finance, false);
  const again = (await json(await post(admin, "finance", finance.replace("2500000", "3000000"), false))).data;
  expect(again).toMatchObject({ created: 0, updated: 1 });
  expect((await json(await alice.context.request.get("/api/v1/me/finance"))).data.outstandingIdr).toBe(3000000);
  expect((await json(await bob.context.request.get("/api/v1/me/finance"))).data.outstandingIdr).toBe(0);
  const audit = (await json(await admin.context.request.get("/api/v1/admin/audit-logs?action=import.&limit=20"))).data;
  expect(audit.length).toBeGreaterThanOrEqual(5);
});

test("the UI reports row errors, then imports after a clean dry run", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email atau NIM").fill(admin.email);
  await page.getByLabel("Kata sandi", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/staff$/);
  await page.goto("/staff/impor");
  await page.getByRole("radio", { name: /Keuangan/ }).check();

  await page.getByLabel("File CSV").setInputFiles({ name: "keuangan.csv", mimeType: "text/csv", buffer: Buffer.from(`npm,description,amount_idr\n${aliceNpm},UKT,abc\n`) });
  await page.getByRole("button", { name: "Periksa (simulasi)" }).click();
  await expect(page.getByText(/1 baris bermasalah/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Impor sekarang" })).toBeDisabled();

  await page.getByLabel("File CSV").setInputFiles({ name: "keuangan.csv", mimeType: "text/csv", buffer: Buffer.from(`npm,description,amount_idr,reference\n${aliceNpm},Biaya Praktikum,150000,PRK-${tag}\n`) });
  await page.getByRole("button", { name: "Periksa (simulasi)" }).click();
  await expect(page.getByText("Simulasi berhasil")).toBeVisible();
  await page.getByRole("button", { name: "Impor sekarang" }).click();
  await expect(page.getByText("Impor selesai")).toBeVisible();
  const records = (await json(await alice.context.request.get("/api/v1/me/finance"))).data.records;
  expect(records.some((r: { description: string }) => r.description === "Biaya Praktikum")).toBe(true);
});
