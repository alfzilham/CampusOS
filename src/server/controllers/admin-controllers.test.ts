import { describe, expect, it, vi } from "vitest";
import { createAdminControllers } from "./admin-controllers";

function make(role: "admin" | "lecturer" = "admin") {
  const repository = new Proxy({}, { get: (_t, n) => (n === "listUsers" || n === "listAudit" ? vi.fn().mockResolvedValue({ items: [], total: 0 }) : n === "findUser" ? vi.fn().mockResolvedValue({ id: "u1", role: "student", disabled: false, email: "x" }) : n === "emailTaken" ? vi.fn().mockResolvedValue(false) : n === "createUser" ? vi.fn().mockResolvedValue({ id: "n1" }) : vi.fn().mockResolvedValue([])) });
  const getActor = vi.fn().mockResolvedValue({ id: "a1", role });
  return { controllers: createAdminControllers({ getActor, assertMutationOrigin: vi.fn() }, { repository: repository as never, audit: vi.fn().mockResolvedValue(undefined), sendInvite: vi.fn().mockResolvedValue(undefined) }), getActor };
}
const body = (v: unknown, method = "POST") => new Request("http://local/x", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(v) });

describe("admin controllers", () => {
  it("require a web-only scope and paginate with bounds", async () => {
    const { controllers, getActor } = make();
    const res = await controllers.users(new Request("http://local/x?limit=50&role=student"));
    expect(getActor).toHaveBeenLastCalledWith(expect.any(Request), ["staff:web"]);
    expect((await res.json()).meta.pagination).toMatchObject({ limit: 50 });
    expect((await controllers.users(new Request("http://local/x?limit=1000"))).status).toBe(400);
    expect((await controllers.users(new Request("http://local/x?role=root"))).status).toBe(400);
    expect((await controllers.audit(new Request("http://local/x?from=garbage"))).status).toBe(400);
  });

  it("validates bodies strictly", async () => {
    const { controllers } = make();
    expect((await controllers.updateUser(body({ role: "lecturer" }, "PATCH"), { userId: "u1" })).status).toBe(200);
    expect((await controllers.updateUser(body({ role: "admin" }, "PATCH"), { userId: "u1" })).status).toBe(400);
    expect((await controllers.invite(body({ name: "Budi", email: "bukan-email", role: "student" }))).status).toBe(400);
    expect((await controllers.invite(body({ name: "Budi", email: "b@gmail.com", role: "student", emailVerified: false }))).status).toBe(400);
    expect((await controllers.invite(body({ name: "Budi", email: "b@gmail.com", role: "student" }))).status).toBe(200);
  });

  it("denies non-admins", async () => {
    const { controllers } = make("lecturer");
    expect((await controllers.users(new Request("http://local/x"))).status).toBe(403);
    expect((await controllers.updateUser(body({ disabled: true }, "PATCH"), { userId: "u1" })).status).toBe(403);
    expect((await controllers.audit(new Request("http://local/x"))).status).toBe(403);
  });
});
