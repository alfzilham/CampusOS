import { defineConfig, devices } from "@playwright/test";

const emailSink = process.env.CAMPUSOS_EMAIL_SINK_FILE ?? "test-results/emails.jsonl";

export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL: "http://localhost:3000", trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000/api/v1/health",
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env: {
      CAMPUSOS_DEMO_MODE: "false",
      NEXT_PUBLIC_CAMPUSOS_DEMO_MODE: "false",
      CAMPUSOS_E2E: "true",
      CAMPUSOS_FLAGS: "*",
      CAMPUSOS_EMAIL_SINK_FILE: emailSink,
      BETTER_AUTH_URL: "http://localhost:3000",
      NEXT_PUBLIC_TURNSTILE_SITE_KEY: "",
      TURNSTILE_SECRET_KEY: "",
    },
  },
});
