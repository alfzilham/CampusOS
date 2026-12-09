import { expect, test } from "@playwright/test";
import { createVerifiedUser, emailCount, NEW_PASSWORD, PASSWORD, setRole, signUpViaApi, uniqueEmail, waitForEmailLink } from "./helpers";

test.describe("sign-up, verification and onboarding", () => {
  test("a new student signs up, verifies, completes onboarding and signs in", async ({ page }) => {
    const email = uniqueEmail();
    await page.goto("/daftar");
    await page.getByLabel("Nama lengkap").fill("Budi Santoso");
    await page.getByLabel("Email kampus").fill(email);
    await page.getByLabel("Kata sandi", { exact: true }).fill(PASSWORD);
    await page.getByRole("button", { name: "Daftar" }).click();
    await expect(page.getByRole("heading", { name: "Periksa email Anda" })).toBeVisible();

    // Sign-in is refused until the address is verified.
    const early = await page.request.post("/api/v1/auth/sign-in/email", { data: { email, password: PASSWORD }, headers: { Origin: "http://localhost:3000" } });
    expect(early.status()).toBe(403);

    await page.goto(await waitForEmailLink(email, "Verifikasi"));
    await page.goto("/app/onboarding");
    await expect(page.getByRole("heading", { name: "Lengkapi profil" })).toBeVisible();
    const npm = String(Date.now()).slice(-10);
    await page.getByLabel("NPM").fill(npm);
    await page.getByLabel("Program studi").fill("Informatika");
    await page.getByLabel("Angkatan").fill("2024");
    await page.getByRole("button", { name: "Simpan dan lanjut" }).click();
    await expect(page).toHaveURL(/\/app$/);

    const profile = await page.request.get("/api/v1/me/profile");
    expect((await profile.json()).data).toMatchObject({ npm, studyProgram: "Informatika", cohort: 2024 });
    const me = await page.request.get("/api/v1/me");
    expect((await me.json()).data).toMatchObject({ email, role: "student" });
  });

  test("a verified student signs in from the login page", async ({ page, request }) => {
    const email = uniqueEmail();
    await createVerifiedUser(request, email);
    await page.goto("/login");
    await page.getByLabel("Email atau NIM").fill(email);
    await page.getByLabel("Kata sandi", { exact: true }).fill(PASSWORD);
    await page.getByRole("button", { name: "Masuk" }).click();
    await expect(page).toHaveURL(/\/app\/onboarding$/);
  });

  test("rejects non-campus email domains and unverified sign-in shows guidance", async ({ page }) => {
    await page.goto("/daftar");
    await page.getByLabel("Nama lengkap").fill("Budi");
    await page.getByLabel("Email kampus").fill("budi@gmail.com");
    await page.getByLabel("Kata sandi", { exact: true }).fill(PASSWORD);
    await page.getByRole("button", { name: "Daftar" }).click();
    await expect(page.getByText(/Gunakan email kampus/).first()).toBeVisible();

    const email = uniqueEmail();
    await signUpViaApi(page.request, email);
    await page.goto("/login");
    await page.getByLabel("Email atau NIM").fill(email);
    await page.getByLabel("Kata sandi", { exact: true }).fill(PASSWORD);
    await page.getByRole("button", { name: "Masuk" }).click();
    await expect(page.getByText("Email belum terverifikasi")).toBeVisible();
  });

  test("a duplicate sign-up looks the same and sends no second email", async ({ page, request }) => {
    const email = uniqueEmail();
    await signUpViaApi(request, email);
    await waitForEmailLink(email, "Verifikasi");
    const before = await emailCount(email);
    await page.goto("/daftar");
    await page.getByLabel("Nama lengkap").fill("Orang Lain");
    await page.getByLabel("Email kampus").fill(email);
    await page.getByLabel("Kata sandi", { exact: true }).fill("another-Password-1234");
    await page.getByRole("button", { name: "Daftar" }).click();
    await expect(page.getByRole("heading", { name: "Periksa email Anda" })).toBeVisible();
    await page.waitForTimeout(1500);
    expect(await emailCount(email)).toBe(before);
  });
});

test.describe("password recovery", () => {
  test("reset password with the emailed link, revoking old sessions", async ({ page, request }) => {
    const email = uniqueEmail();
    await createVerifiedUser(request, email);
    await page.goto("/lupa-kata-sandi");
    await page.getByLabel("Email").fill(email);
    await page.getByRole("button", { name: "Kirim tautan" }).click();
    await expect(page.getByRole("heading", { name: "Periksa email Anda" })).toBeVisible();

    await page.goto(await waitForEmailLink(email, "Atur ulang"));
    await expect(page.getByRole("heading", { name: "Atur ulang kata sandi" })).toBeVisible();
    await page.getByLabel("Kata sandi baru", { exact: true }).fill(NEW_PASSWORD);
    await page.getByLabel("Ulangi kata sandi baru", { exact: true }).fill(NEW_PASSWORD);
    await page.getByRole("button", { name: "Simpan kata sandi" }).click();
    await expect(page.getByRole("heading", { name: "Kata sandi diperbarui" })).toBeVisible();

    const oldPassword = await page.request.post("/api/v1/auth/sign-in/email", { data: { email, password: PASSWORD }, headers: { Origin: "http://localhost:3000" } });
    expect(oldPassword.status()).toBe(401);
    const fresh = await page.request.post("/api/v1/auth/sign-in/email", { data: { email, password: NEW_PASSWORD }, headers: { Origin: "http://localhost:3000" } });
    expect(fresh.ok()).toBe(true);
  });

  test("an unknown address gets the same confirmation and no email", async ({ page }) => {
    const email = uniqueEmail("ghost");
    await page.goto("/lupa-kata-sandi");
    await page.getByLabel("Email").fill(email);
    await page.getByRole("button", { name: "Kirim tautan" }).click();
    await expect(page.getByRole("heading", { name: "Periksa email Anda" })).toBeVisible();
    await page.waitForTimeout(1500);
    expect(await emailCount(email)).toBe(0);
  });

  test("an invalid reset link explains itself", async ({ page }) => {
    await page.goto("/atur-ulang-kata-sandi?error=INVALID_TOKEN");
    await expect(page.getByText("Tautan tidak valid atau kedaluwarsa")).toBeVisible();
  });
});

test.describe("role request and admin approval", () => {
  test("a student requests a role and an admin approves it", async ({ browser }) => {
    const origin = { Origin: "http://localhost:3000" };
    const studentEmail = uniqueEmail("dosen");
    const adminEmail = uniqueEmail("admin");

    const student = await browser.newContext({ baseURL: "http://localhost:3000" });
    await createVerifiedUser(student.request, studentEmail);
    const created = await student.request.post("/api/v1/me/role-requests", { data: { role: "lecturer", reason: "Dosen pengampu Pemrograman Web" }, headers: origin });
    expect(created.status()).toBe(200);
    const requestId = (await created.json()).data.id as string;
    const duplicate = await student.request.post("/api/v1/me/role-requests", { data: { role: "assistant", reason: "Juga ingin jadi asisten" }, headers: origin });
    expect(duplicate.status()).toBe(409);
    const asStudent = await student.request.post(`/api/v1/admin/role-requests/${requestId}/decision`, { data: { decision: "approve" }, headers: origin });
    expect(asStudent.status()).toBe(403);

    const admin = await browser.newContext({ baseURL: "http://localhost:3000" });
    await createVerifiedUser(admin.request, adminEmail);
    await setRole(adminEmail, "admin");
    const list = await admin.request.get("/api/v1/admin/role-requests?status=pending");
    expect(list.status()).toBe(200);
    expect((await list.json()).data.some((r: { id: string }) => r.id === requestId)).toBe(true);
    const decided = await admin.request.post(`/api/v1/admin/role-requests/${requestId}/decision`, { data: { decision: "approve", note: "Terverifikasi" }, headers: origin });
    expect(decided.status()).toBe(200);
    expect((await decided.json()).data.status).toBe("approved");
    const again = await admin.request.post(`/api/v1/admin/role-requests/${requestId}/decision`, { data: { decision: "reject" }, headers: origin });
    expect(again.status()).toBe(409);

    await waitForEmailLinkSubject(studentEmail);
    const me = await student.request.get("/api/v1/me");
    expect((await me.json()).data.role).toBe("lecturer");
    await student.close();
    await admin.close();
  });
});

async function waitForEmailLinkSubject(to: string) {
  const { readFile } = await import("node:fs/promises");
  const { EMAIL_SINK } = await import("./helpers");
  const deadline = Date.now() + 15_000;
  while (Date.now() < deadline) {
    const raw = await readFile(EMAIL_SINK, "utf8").catch(() => "");
    if (raw.split("\n").some((line) => line.includes(`"to":"${to}"`) && line.includes("peran"))) return;
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  throw new Error("Role decision email did not arrive.");
}
