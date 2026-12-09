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

import { randomUUID as uuid } from "node:crypto";
import type { Browser, BrowserContext } from "@playwright/test";

export const ORIGIN = { Origin: "http://localhost:3000" };

export interface ApiUser { context: BrowserContext; email: string; id: string; name: string }

/** Creates a verified, signed-in user in its own browser context (cookie jar). */
export async function apiUser(browser: Browser, prefix: string, role?: "lecturer" | "admin"): Promise<ApiUser> {
  const context = await browser.newContext({ baseURL: "http://localhost:3000" });
  const email = uniqueEmail(prefix);
  await createVerifiedUser(context.request, email);
  if (role) await setRole(email, role);
  const me = await (await context.request.get("/api/v1/me")).json();
  return { context, email, id: me.data.id as string, name: me.data.name as string };
}

export async function giveProfile(user: ApiUser) {
  const npm = String(Date.now()).slice(-9) + String(Math.floor(Math.random() * 90) + 10);
  const response = await user.context.request.put("/api/v1/me/profile", { data: { npm, studyProgram: "Informatika", cohort: 2024 }, headers: ORIGIN });
  if (!response.ok()) throw new Error(`Profile failed: ${response.status()}`);
  return npm;
}

export interface Seed { semesterId: string; offeringId: string; otherOfferingId: string }

/** One open-KRS semester with two classes taught by `lecturerId`. Uses unique codes so reruns never collide. */
export async function seedAcademic(lecturerId: string): Promise<Seed> {
  const tag = uuid().slice(0, 6).toUpperCase();
  const semesterId = `sem-${tag}`;
  const offeringId = `off-${tag}-1`;
  const otherOfferingId = `off-${tag}-2`;
  await withDb(async (db) => {
    await db.query('UPDATE "semester" SET active = false');
    await db.query(
      `INSERT INTO "semester" (id, code, label, "startsOn", "endsOn", "krsOpensAt", "krsClosesAt", active)
       VALUES ($1, $2, $3, now() - interval '30 days', now() + interval '120 days', now() - interval '10 days', now() + interval '10 days', true)`,
      [semesterId, `E2E-${tag}`, `E2E ${tag}`],
    );
    for (const [id, code, join] of [[offeringId, `IF${tag}1`, `JOIN${tag}1`], [otherOfferingId, `IF${tag}2`, `JOIN${tag}2`]]) {
      await db.query(
        `INSERT INTO "class_offering" (id, "semesterId", code, title, section, sks, "lecturerId", "joinCode", "updatedAt")
         VALUES ($1, $2, $3, $4, 'A', 3, $5, $6, now())`,
        [id, semesterId, code, `Kelas ${code}`, lecturerId, join],
      );
    }
  });
  return { semesterId, offeringId, otherOfferingId };
}

export async function sql<T = unknown>(text: string, values: unknown[] = []): Promise<T[]> {
  return withDb(async (db) => (await db.query(text, values)).rows as T[]);
}

export function newId() { return uuid(); }
