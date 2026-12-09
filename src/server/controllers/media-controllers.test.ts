import { describe, expect, it, vi } from "vitest";
import { createMediaControllers } from "./media-controllers";
import { MemoryStorageService } from "../services/storage/memory-adapter";

function make(enabled = true) {
  const repository = new Proxy({}, { get: (_t, n) => (n === "list" ? vi.fn().mockResolvedValue({ items: [], total: 0 }) : n === "find" ? vi.fn().mockResolvedValue(null) : n === "create" ? vi.fn().mockResolvedValue({ id: "m1" }) : vi.fn().mockResolvedValue(0)) });
  const getActor = vi.fn().mockResolvedValue({ id: "u1", role: "student" });
  return { getActor, controllers: createMediaControllers({ getActor, assertMutationOrigin: vi.fn() }, { repository: repository as never, storage: new MemoryStorageService(), audit: vi.fn().mockResolvedValue(undefined) }, () => enabled) };
}
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);
function upload(file: File | null, purpose?: string, headers: HeadersInit = {}) {
  const form = new FormData();
  if (file) form.set("file", file);
  if (purpose) form.set("purpose", purpose);
  return new Request("http://local/x", { method: "POST", body: form, headers });
}

describe("media controllers", () => {
  it("uses academic scopes", async () => {
    const { controllers, getActor } = make();
    await controllers.list(new Request("http://local/x"));
    expect(getActor).toHaveBeenLastCalledWith(expect.any(Request), ["academic:read"]);
    await controllers.upload(upload(new File([PNG], "a.png", { type: "image/png" })));
    expect(getActor).toHaveBeenLastCalledWith(expect.any(Request), ["academic:write"]);
  });

  it("accepts a valid multipart upload and rejects malformed ones", async () => {
    const { controllers } = make();
    expect((await controllers.upload(upload(new File([PNG], "a.png", { type: "image/png" }), "submission"))).status).toBe(200);
    expect((await controllers.upload(upload(null))).status).toBe(400);
    expect((await controllers.upload(upload(new File([PNG], "a.png", { type: "image/png" }), "secret"))).status).toBe(400);
    expect((await controllers.upload(new Request("http://local/x", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }))).status).toBe(400);
    expect((await controllers.upload(upload(new File([new Uint8Array([0x4d, 0x5a])], "x.exe", { type: "application/x-msdownload" })))).status).toBe(400);
  });

  it("refuses oversized uploads by header and by content", async () => {
    const { controllers } = make();
    expect((await controllers.upload(upload(new File([PNG], "a.png", { type: "image/png" }), undefined, { "content-length": String(50 * 1024 * 1024) }))).status).toBe(413);
    const big = new File([new Uint8Array(4 * 1024 * 1024 + 1)], "a.png", { type: "image/png" });
    expect((await controllers.upload(upload(big))).status).toBe(413);
  });

  it("validates ids and hides the feature when its flag is off", async () => {
    const { controllers } = make();
    expect((await controllers.url(new Request("http://local/x"), { mediaId: "" })).status).toBe(400);
    expect((await controllers.url(new Request("http://local/x"), { mediaId: "nope" })).status).toBe(404);
    expect((await make(false).controllers.list(new Request("http://local/x"))).status).toBe(404);
  });
});
