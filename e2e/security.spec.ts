import { expect, test } from "@playwright/test";
import { apiUser, giveProfile, type ApiUser } from "./helpers";

let alice: ApiUser;
test.beforeAll(async ({ browser }) => { alice = await apiUser(browser, "alice"); await giveProfile(alice); });
test.afterAll(async () => { await alice?.context.close(); });

test("security headers are enforced and the main pages raise no CSP violations", async ({ page, request }) => {
  const response = await request.get("/login");
  const headers = response.headers();
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["content-security-policy-report-only"]).toBeUndefined();
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-frame-options"]).toBe("DENY");

  const violations: string[] = [];
  const watch = (p: typeof page) => p.on("console", (m) => { if (/Content Security Policy|Refused to/i.test(m.text())) violations.push(m.text()); });
  watch(page);
  for (const path of ["/", "/login", "/register", "/forgot-password"]) { await page.goto(path, { waitUntil: "domcontentloaded" }); await page.waitForTimeout(700); }

  const signedIn = await alice.context.newPage();
  watch(signedIn);
  for (const path of ["/app", "/app/jadwal", "/app/tugas", "/app/obrolan", "/app/media", "/app/jelajah", "/app/akun"]) { await signedIn.goto(path, { waitUntil: "domcontentloaded" }); await signedIn.waitForTimeout(700); }
  expect(violations).toEqual([]);
});

test("API responses are never cached and unauthenticated calls are refused", async ({ playwright }) => {
  const anonymous = await playwright.request.newContext({ baseURL: "http://localhost:3000" });
  for (const path of ["/api/v1/me", "/api/v1/tasks", "/api/v1/chat/conversations", "/api/v1/media", "/api/v1/academic/enrollments"]) {
    const response = await anonymous.get(path);
    expect(response.status(), path).toBe(401);
    expect(response.headers()["cache-control"]).toContain("no-store");
  }
  await anonymous.dispose();
});
