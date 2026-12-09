import { expect, test } from "@playwright/test";
import { apiUser, giveProfile, NEW_PASSWORD, ORIGIN, PASSWORD, uniqueEmail, waitForEmailLink, type ApiUser } from "./helpers";

type Json = { data: any }; // eslint-disable-line @typescript-eslint/no-explicit-any
const json = async (r: { json(): Promise<unknown> }) => (await r.json()) as Json;

test.describe.configure({ mode: "serial" });

let admin: ApiUser, otherAdmin: ApiUser, lecturer: ApiUser, student: ApiUser, requester: ApiUser;

test.beforeAll(async ({ browser }) => {
  admin = await apiUser(browser, "admin", "admin");
  otherAdmin = await apiUser(browser, "admin2", "admin");
  lecturer = await apiUser(browser, "dosen", "lecturer");
  student = await apiUser(browser, "mhsadmin");
  requester = await apiUser(browser, "pemohon");
  await giveProfile(student);
});

test.afterAll(async () => { for (const u of [admin, otherAdmin, lecturer, student, requester]) await u?.context.close(); });

async function loginAdmin(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.getByLabel("Email atau NIM").fill(admin.email);
  await page.getByLabel("Kata sandi", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/staff$/);
}

test("admin navigation is limited to admins and every admin API refuses other roles", async ({ page }) => {
  await loginAdmin(page);
  const nav = page.getByRole("navigation", { name: "Menu staf" });
  for (const label of ["Pengguna", "Persetujuan peran", "Log audit", "Kalender akademik"]) await expect(nav.getByRole("link", { name: label })).toBeVisible();

  for (const user of [lecturer, student]) {
    for (const path of ["/api/v1/admin/users", "/api/v1/admin/audit-logs", "/api/v1/admin/final-projects", "/api/v1/admin/role-requests"]) {
      expect((await user.context.request.get(path)).status(), path).toBe(403);
    }
    expect((await user.context.request.patch(`/api/v1/admin/users/${student.id}`, { data: { disabled: true }, headers: ORIGIN })).status()).toBe(403);
    expect((await user.context.request.post("/api/v1/admin/users", { data: { name: "X Y", email: "x@y.id", role: "student" }, headers: ORIGIN })).status()).toBe(403);
  }
});

test("admins change roles and disable accounts in the UI; sessions end; self and peers are protected", async ({ page }) => {
  await loginAdmin(page);
  await page.goto("/staff/pengguna");
  await page.getByLabel("Cari nama, email, atau NPM").fill(student.email);
  await page.getByRole("button", { name: "Cari" }).click();
  await expect(page.getByRole("cell", { name: new RegExp(student.email) })).toBeVisible();

  const row = page.getByRole("row", { name: new RegExp(student.email) });
  await expect(row).toHaveCount(1);
  await row.getByLabel(/^Peran /).selectOption("assistant");
  await expect.poll(async () => (await json(await student.context.request.get("/api/v1/me"))).data.role).toBe("assistant");

  await row.getByRole("button", { name: /^Nonaktifkan / }).click();
  await expect(row.getByRole("button", { name: /^Aktifkan / })).toBeVisible();
  await expect.poll(async () => (await student.context.request.get("/api/v1/me")).status()).toBe(401);
  const blocked = await student.context.request.post("/api/v1/auth/sign-in/email", { data: { email: student.email, password: PASSWORD }, headers: ORIGIN });
  expect(blocked.status()).toBe(403);
  await row.getByRole("button", { name: /^Aktifkan / }).click();
  await expect(row.getByRole("button", { name: /^Nonaktifkan / })).toBeVisible();
  expect((await student.context.request.post("/api/v1/auth/sign-in/email", { data: { email: student.email, password: PASSWORD }, headers: ORIGIN })).ok()).toBe(true);

  expect((await admin.context.request.patch(`/api/v1/admin/users/${admin.id}`, { data: { disabled: true }, headers: ORIGIN })).status()).toBe(403);
  expect((await admin.context.request.patch(`/api/v1/admin/users/${otherAdmin.id}`, { data: { role: "student" }, headers: ORIGIN })).status()).toBe(403);
  expect((await admin.context.request.patch(`/api/v1/admin/users/${lecturer.id}`, { data: { role: "admin" }, headers: ORIGIN })).status()).toBe(400);
});

test("advisor assignment in the UI", async ({ page }) => {
  await loginAdmin(page);
  await page.goto("/staff/pengguna");
  await page.getByLabel("Cari nama, email, atau NPM").fill(student.email);
  await page.getByRole("button", { name: "Cari" }).click();
  const row = page.getByRole("row", { name: new RegExp(student.email) });
  await expect(row).toHaveCount(1);
  await row.getByLabel(/^Dosen PA /).selectOption({ label: lecturer.name });
  await expect.poll(async () => (await json(await admin.context.request.get(`/api/v1/admin/users?q=${encodeURIComponent(student.email)}`))).data[0].advisorId).toBe(lecturer.id);
});

test("role requests are approved in the UI and the audit log records the decisions", async ({ page }) => {
  const created = await requester.context.request.post("/api/v1/me/role-requests", { data: { role: "lecturer", reason: "Dosen pengampu mata kuliah jaringan komputer" }, headers: ORIGIN });
  expect(created.status()).toBe(200);
  await loginAdmin(page);
  await page.goto("/staff/persetujuan");
  await expect(page.getByText("Dosen pengampu mata kuliah jaringan komputer")).toBeVisible();
  await page.getByRole("button", { name: "Setujui" }).first().click();
  await expect(page.getByText("Dosen pengampu mata kuliah jaringan komputer")).toHaveCount(0);
  await expect.poll(async () => (await json(await requester.context.request.get("/api/v1/me"))).data.role).toBe("lecturer");

  await page.goto("/staff/audit");
  await page.getByLabel("Tindakan diawali").fill("role_request.");
  await page.getByRole("button", { name: "Terapkan" }).click();
  await expect(page.getByRole("cell", { name: "role_request.approved" }).first()).toBeVisible();
  const log = await json(await admin.context.request.get("/api/v1/admin/audit-logs?action=user.&limit=50"));
  expect(log.data.some((e: { action: string }) => e.action === "user.role_changed")).toBe(true);
  expect(JSON.stringify(log.data)).not.toMatch(/password|token|secret/i);
});

test("inviting an account for someone without a campus email: they set their own password and sign in", async ({ page, request }) => {
  const invitee = uniqueEmail("tamu").replace("@student.ui.ac.id", "@gmail.com");
  await loginAdmin(page);
  await page.goto("/staff/pengguna");
  await page.getByLabel("Nama lengkap").fill("Dosen Tamu");
  await page.getByLabel("Email", { exact: true }).fill(invitee);
  await page.getByRole("button", { name: "Buat akun" }).click();
  await expect(page.getByText(/menerima email untuk memilih kata sandi/).first()).toBeVisible();
  await waitForEmailLink(invitee, "Akun CampusOS");

  const duplicate = await admin.context.request.post("/api/v1/admin/users", { data: { name: "Dosen Tamu", email: invitee, role: "lecturer" }, headers: ORIGIN });
  expect(duplicate.status()).toBe(409);

  expect((await request.post("/api/v1/auth/request-password-reset", { data: { email: invitee, redirectTo: "http://localhost:3000/atur-ulang-kata-sandi" }, headers: ORIGIN })).ok()).toBe(true);
  const link = await waitForEmailLink(invitee, "Atur ulang");
  const redirected = await request.get(link, { maxRedirects: 0 });
  const token = new URL(redirected.headers().location, "http://localhost:3000").searchParams.get("token");
  expect(token).toBeTruthy();
  expect((await request.post("/api/v1/auth/reset-password", { data: { newPassword: NEW_PASSWORD, token }, headers: ORIGIN })).ok()).toBe(true);
  const signIn = await request.post("/api/v1/auth/sign-in/email", { data: { email: invitee, password: NEW_PASSWORD }, headers: ORIGIN });
  expect(signIn.ok()).toBe(true);
  expect((await json(await request.get("/api/v1/me"))).data.role).toBe("lecturer");
});

test("calendar management in the UI is visible to everyone", async ({ page }) => {
  await loginAdmin(page);
  await page.goto("/staff/kalender");
  const title = "Ujian E2E " + Date.now();
  await page.getByLabel("Judul").fill(title);
  await page.getByLabel("Mulai").fill("2027-01-11");
  await page.getByRole("button", { name: "Tambah kegiatan" }).click();
  await expect(page.getByText(title)).toBeVisible();
  const seen = await json(await student.context.request.get("/api/v1/academic/calendar"));
  expect(seen.data.some((e: { title: string }) => e.title === title)).toBe(true);
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: `Hapus ${title}` }).click();
  await expect(page.getByText(title)).toHaveCount(0);
});
