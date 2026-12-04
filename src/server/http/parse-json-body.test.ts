import { describe, expect, it } from "vitest";
import { MAX_JSON_BODY_BYTES, parseJsonBody } from "./parse-json-body";

describe("parseJsonBody", () => {
  it("parses valid JSON", async () => {
    const request = new Request("http://local/api", { method: "PATCH", body: JSON.stringify({ read: true }) });
    await expect(parseJsonBody(request)).resolves.toEqual({ read: true });
  });

  it("returns a 400 error for malformed JSON and invalid UTF-8", async () => {
    const malformed = new Request("http://local/api", { method: "PATCH", body: "{" });
    await expect(parseJsonBody(malformed)).rejects.toMatchObject({ code: "INVALID_REQUEST", status: 400 });

    const invalidUtf8 = new Request("http://local/api", { method: "PATCH", body: new Uint8Array([0xff]) });
    await expect(parseJsonBody(invalidUtf8)).rejects.toMatchObject({ code: "INVALID_REQUEST", status: 400 });
  });

  it("rejects a known oversized body before reading it", async () => {
    const request = new Request("http://local/api", {
      method: "PATCH",
      headers: { "content-length": String(MAX_JSON_BODY_BYTES + 1) },
      body: "{}",
    });

    await expect(parseJsonBody(request)).rejects.toMatchObject({ code: "PAYLOAD_TOO_LARGE", status: 413 });
  });

  it("enforces the byte cap when Content-Length is missing", async () => {
    const payload = JSON.stringify({ value: "x".repeat(MAX_JSON_BODY_BYTES) });
    const request = new Request("http://local/api", { method: "PATCH", body: payload });
    await expect(parseJsonBody(request)).rejects.toMatchObject({ code: "PAYLOAD_TOO_LARGE", status: 413 });
  });
});
