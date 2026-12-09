import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import pg from "pg";
import type { APIRequestContext } from "@playwright/test";

export const EMAIL_SINK = process.env.CAMPUSOS_EMAIL_SINK_FILE ?? "test-results/emails.jsonl";
export const PASSWORD = "e2e-Password-12345";
export const NEW_PASSWORD = "e2e-NewPassword-67890";

export function uniqueEmail(prefix = "mhs") {
  return `${prefix}.${randomUUID().slice(0, 8)}@student.ui.ac.id`;
}

interface SunkEmail { to: string; subject: string; text: string }

/** Polls the file sink until a message for `to` whose subject contains `subject` arrives, then returns its first link. */
export async function waitForEmailLink(to: string, subject: string): Promise<string> {
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    const raw = await readFile(EMAIL_SINK, "utf8").catch(() => "");
    const messages = raw.split("\n").filter(Boolean).map((line) => JSON.parse(line) as SunkEmail);
    const match = [...messages].reverse().find((m) => m.to === to && m.subject.includes(subject));
    if (match) {
      const link = /https?:\/\/\S+/.exec(match.text)?.[0];
      if (link) return link;
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  throw new Error(`No "${subject}" email for ${to} arrived.`);
}

export async function emailCount(to: string): Promise<number> {
  const raw = await readFile(EMAIL_SINK, "utf8").catch(() => "");
  return raw.split("\n").filter(Boolean).map((line) => JSON.parse(line) as SunkEmail).filter((m) => m.to === to).length;
}

export async function withDb<T>(fn: (client: pg.Client) => Promise<T>): Promise<T> {
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try { return await fn(client); } finally { await client.end(); }
}

export async function setRole(email: string, role: string) {
  await withDb((db) => db.query('UPDATE "user" SET role = $1 WHERE email = $2', [role, email]));
}

export async function signUpViaApi(request: APIRequestContext, email: string, password = PASSWORD) {
  const response = await request.post("/api/v1/auth/sign-up/email", { data: { name: "Budi Santoso", email, password }, headers: { Origin: "http://localhost:3000" } });
  if (!response.ok()) throw new Error(`Sign-up failed: ${response.status()}`);
}

/** Signs up, follows the verification link (which also signs the browser context in), and returns. */
export async function createVerifiedUser(request: APIRequestContext, email: string) {
  await signUpViaApi(request, email);
  const link = await waitForEmailLink(email, "Verifikasi");
  await request.get(link, { maxRedirects: 0 }).catch(() => undefined);
}
