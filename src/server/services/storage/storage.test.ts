import { describe, expect, it, vi } from "vitest";
import { MemoryStorageService } from "./memory-adapter";
import { assertValidKey, clampTtl, DOCUMENT_UPLOAD_POLICY, validateUpload } from "./storage-service";
import { SupabaseStorageService } from "./supabase-adapter";

const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31]);

describe("storage keys and ttl", () => {
  it("accepts server-generated keys and rejects traversal", () => {
    expect(() => assertValidKey("tasks/user-1/abc.pdf")).not.toThrow();
    for (const bad of ["../x", "a/../b", "/abs", "a//b", "a b", "a/./b", "", "a/%2e%2e/b"]) expect(() => assertValidKey(bad)).toThrow();
  });

  it("clamps signed URL lifetime to 15 minutes", () => {
    expect(clampTtl(99999)).toBe(900);
    expect(clampTtl(0)).toBe(1);
  });
});

describe("upload validation", () => {
  it("accepts a real pdf within limits", () => {
    expect(() => validateUpload(DOCUMENT_UPLOAD_POLICY, { contentType: "application/pdf", body: pdf })).not.toThrow();
  });

  it("rejects oversized, empty, disallowed and mislabeled files", () => {
    const big = new Uint8Array(DOCUMENT_UPLOAD_POLICY.maxBytes + 1);
    expect(() => validateUpload(DOCUMENT_UPLOAD_POLICY, { contentType: "application/pdf", body: big })).toThrowError(expect.objectContaining({ status: 413 }));
    expect(() => validateUpload(DOCUMENT_UPLOAD_POLICY, { contentType: "application/pdf", body: new Uint8Array() })).toThrow();
    expect(() => validateUpload(DOCUMENT_UPLOAD_POLICY, { contentType: "application/x-msdownload", body: pdf })).toThrow();
    expect(() => validateUpload(DOCUMENT_UPLOAD_POLICY, { contentType: "image/png", body: pdf })).toThrow(/does not match/);
    expect(() => validateUpload(DOCUMENT_UPLOAD_POLICY, { contentType: "text/plain", body: new Uint8Array([104, 0, 105]) })).toThrow();
  });
});

describe("adapters", () => {
  it("memory adapter stores, signs and removes", async () => {
    const storage = new MemoryStorageService();
    await storage.put({ key: "a/b.pdf", body: pdf, contentType: "application/pdf" });
    expect(await storage.createSignedUrl("a/b.pdf", 60)).toContain("expires=60");
    await storage.remove("a/b.pdf");
    await expect(storage.createSignedUrl("a/b.pdf", 60)).rejects.toMatchObject({ reason: "not-found" });
  });

  it("supabase adapter uploads privately and returns an absolute signed url", async () => {
    const fetchImpl = vi.fn()
      .mockResolvedValueOnce(new Response("{}", { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ signedURL: "/object/sign/files/a/b.pdf?token=t" }), { status: 200 }));
    const storage = new SupabaseStorageService("https://x.supabase.co/", "service-key", "files", fetchImpl);
    await storage.put({ key: "a/b.pdf", body: pdf, contentType: "application/pdf" });
    expect(fetchImpl.mock.calls[0][0]).toBe("https://x.supabase.co/storage/v1/object/files/a/b.pdf");
    expect(fetchImpl.mock.calls[0][1].headers["x-upsert"]).toBe("false");
    await expect(storage.createSignedUrl("a/b.pdf", 5000)).resolves.toBe("https://x.supabase.co/storage/v1/object/sign/files/a/b.pdf?token=t");
    expect(JSON.parse(fetchImpl.mock.calls[1][1].body)).toEqual({ expiresIn: 900 });
  });

  it("supabase adapter hides provider details on failure", async () => {
    const storage = new SupabaseStorageService("https://x.supabase.co", "service-key", "files", vi.fn().mockRejectedValue(new Error("service-key leaked")));
    const error = await storage.put({ key: "a/b.pdf", body: pdf, contentType: "application/pdf" }).catch((e: unknown) => e);
    expect((error as Error).message).not.toContain("service-key");
    await expect(new SupabaseStorageService("https://x.supabase.co", "k", "files", vi.fn()).put({ key: "../x", body: pdf, contentType: "application/pdf" })).rejects.toThrow();
  });
});
