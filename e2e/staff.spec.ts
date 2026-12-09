import { expect, test } from "@playwright/test";
import { createVerifiedUser, ORIGIN, PASSWORD, setRole, sql, uniqueEmail } from "./helpers";

test.describe("staff shell", () => {
  test("a lecturer signs in to the staff area and a student is kept out", async ({ page, request, browser }) => {
    const lecturer = uniqueEmail("dosen");
    await createVerifiedUser(request, lecturer);
    await setRole(lecturer, "lecturer");

    await page.goto("/login");
    await page.getByLabel("Email atau NIM").fill(lecturer);
    await page.getByLabel("Kata sandi", { exact: true }).fill(PASSWORD);
    await page.getByRole("button", { name: "Masuk" }).click();
    await expect(page).toHaveURL(/\/staff$/);
    await expect(page.getByRole("navigation", { name: "Menu staf" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Menu staf" }).getByRole("link", { name: "Akun saya" })).toBeVisible();

    const studentContext = await browser.newContext({ baseURL: "http://localhost:3000" });
    const student = uniqueEmail("mhs");
    await createVerifiedUser(studentContext.request, student);
    const studentPage = await studentContext.newPage();
    await studentPage.goto("/staff");
    await expect(studentPage).toHaveURL(/\/app/);
    await studentContext.close();
  });

  test("anonymous visitors are sent to login", async ({ page }) => {
    await page.goto("/staff");
    await expect(page).toHaveURL(/\/login\?next=%2Fstaff/);
  });

  test("a disabled account loses access immediately and cannot sign in again", async ({ browser }) => {
    const context = await browser.newContext({ baseURL: "http://localhost:3000" });
    const email = uniqueEmail("nonaktif");
    await createVerifiedUser(context.request, email);
    expect((await context.request.get("/api/v1/me")).status()).toBe(200);

    await sql('UPDATE "user" SET "disabledAt" = now() WHERE email = $1', [email]);
    expect((await context.request.get("/api/v1/me")).status()).toBe(401);
    const signIn = await context.request.post("/api/v1/auth/sign-in/email", { data: { email, password: PASSWORD }, headers: ORIGIN });
    expect(signIn.status()).toBe(403);

    await sql('UPDATE "user" SET "disabledAt" = NULL WHERE email = $1', [email]);
    expect((await context.request.post("/api/v1/auth/sign-in/email", { data: { email, password: PASSWORD }, headers: ORIGIN })).ok()).toBe(true);
    await context.close();
  });
});
