import { describe, expect, it, vi } from "vitest";
import { ConsoleEmailService } from "./console-adapter";
import { DisabledEmailService } from "./disabled-adapter";
import { EmailDeliveryError, isValidEmailAddress, type EmailMessage } from "./email-service";
import { ResendEmailService } from "./resend-adapter";
import { escapeHtml, resetPasswordMessage, roleDecisionMessage, verifyEmailMessage } from "./templates";

const message: EmailMessage = { to: "budi@kampus.ac.id", subject: "Halo", html: "<p>x</p>", text: "x" };
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

describe("email addresses and guards", () => {
  it("validates addresses", () => {
    expect(isValidEmailAddress("a@b.ac.id")).toBe(true);
    for (const bad of ["a@b", "a b@c.id", "a@b.id,c@d.id", "<a@b.id>", "a@b.id\r\nBcc:x@y.id"]) expect(isValidEmailAddress(bad)).toBe(false);
  });

  it("rejects header injection in the subject", async () => {
    const adapter = new ConsoleEmailService(() => {});
    await expect(adapter.send({ ...message, subject: "Hi\r\nBcc: evil@x.id" })).rejects.toMatchObject({ reason: "rejected", retryable: false });
  });
});

describe("adapters", () => {
  it("console adapter logs only the recipient domain", async () => {
    const log = vi.fn();
    await new ConsoleEmailService(log).send(message);
    const line = log.mock.calls[0][0] as string;
    expect(line).toContain("kampus.ac.id");
    expect(line).not.toContain("budi");
    expect(line).not.toContain("<p>");
  });

  it("disabled adapter refuses to send", async () => {
    await expect(new DisabledEmailService().send()).rejects.toMatchObject({ reason: "disabled" });
  });

  it("resend adapter posts the message and returns the id", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(json(200, { id: "msg_1" }));
    const result = await new ResendEmailService("key", "CampusOS <no-reply@x.id>", fetchImpl).send(message);
    expect(result).toEqual({ id: "msg_1" });
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe("https://api.resend.com/emails");
    expect(init.headers.Authorization).toBe("Bearer key");
    expect(JSON.parse(init.body)).toMatchObject({ to: ["budi@kampus.ac.id"], from: "CampusOS <no-reply@x.id>" });
  });

  it("classifies provider failures without leaking details", async () => {
    const send = (response: Response | Error) => new ResendEmailService("secret-key", "a@b.id", vi.fn().mockImplementation(async () => { if (response instanceof Error) throw response; return response; })).send(message);
    await expect(send(json(422, { message: "budi@kampus.ac.id invalid" }))).rejects.toMatchObject({ reason: "rejected", retryable: false });
    await expect(send(json(429, {}))).rejects.toMatchObject({ reason: "unavailable", retryable: true });
    await expect(send(json(503, {}))).rejects.toMatchObject({ reason: "unavailable", retryable: true });
    const error = await send(new Error("connect secret-key budi@kampus.ac.id")).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(EmailDeliveryError);
    expect((error as Error).message).not.toMatch(/secret-key|budi/);
  });
});

describe("templates", () => {
  it("escapes user-controlled values in html", () => {
    const m = verifyEmailMessage({ to: "a@b.id", name: "<script>alert(1)</script>", url: "https://campusos.example/verify?t=1&x=2" });
    expect(m.html).not.toContain("<script>");
    expect(m.html).toContain("&amp;x=2");
    expect(m.text).toContain("https://campusos.example/verify?t=1&x=2");
  });

  it("refuses non-https links except localhost", () => {
    expect(() => resetPasswordMessage({ to: "a@b.id", name: "A", url: "http://evil.example/x" })).toThrow();
    expect(() => resetPasswordMessage({ to: "a@b.id", name: "A", url: "http://localhost:3000/x" })).not.toThrow();
  });

  it("renders approve and reject role messages", () => {
    expect(roleDecisionMessage({ to: "a@b.id", name: "A", role: "lecturer", approved: true }).text).toContain("disetujui");
    expect(roleDecisionMessage({ to: "a@b.id", name: "A", role: "lecturer", approved: false }).text).toContain("tidak disetujui");
    expect(escapeHtml(`"'&<>`)).toBe("&quot;&#39;&amp;&lt;&gt;");
  });
});

import { changeEmailMessage } from "./templates";

describe("change email template", () => {
  it("escapes the new address and requires a safe link", () => {
    const m = changeEmailMessage({ to: "a@b.ac.id", name: "A", newEmail: "<b>x</b>@c.ac.id", url: "https://campusos.example/confirm?t=1" });
    expect(m.html).not.toContain("<b>x</b>");
    expect(() => changeEmailMessage({ to: "a@b.ac.id", name: "A", newEmail: "x@c.ac.id", url: "http://evil.example/x" })).toThrow();
  });
});

import { inviteMessage } from "./templates";

describe("invite template", () => {
  it("escapes the name and demands a safe link", () => {
    const m = inviteMessage({ to: "a@b.id", name: "<img src=x>", url: "https://campusos.example/lupa-kata-sandi" });
    expect(m.html).not.toContain("<img");
    expect(() => inviteMessage({ to: "a@b.id", name: "A", url: "http://evil.example" })).toThrow();
  });
});
