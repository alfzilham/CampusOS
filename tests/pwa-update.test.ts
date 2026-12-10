import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { activateWaitingServiceWorker } from "../src/lib/pwa-update";

const root = process.cwd();

describe("PWA update flow", () => {
  it("asks a waiting worker to activate and reloads after control changes", () => {
    const postMessage = vi.fn();
    const addEventListener = vi.fn();
    const reload = vi.fn();
    const activated = activateWaitingServiceWorker(
      { waiting: { postMessage } as unknown as ServiceWorker },
      { addEventListener } as unknown as ServiceWorkerContainer,
      reload,
    );

    expect(activated).toBe(true);
    expect(postMessage).toHaveBeenCalledWith("skip-waiting");
    expect(addEventListener).toHaveBeenCalledWith("controllerchange", reload, { once: true });
    addEventListener.mock.calls[0][1]();
    expect(reload).toHaveBeenCalledOnce();
  });

  it("does not activate when the registration has no waiting worker", () => {
    const addEventListener = vi.fn();
    expect(activateWaitingServiceWorker({ waiting: null }, { addEventListener } as unknown as ServiceWorkerContainer, vi.fn())).toBe(false);
    expect(addEventListener).not.toHaveBeenCalled();
  });

  it("versions caches per build and bypasses all API/auth requests", () => {
    const worker = readFileSync(resolve(root, "public/sw.js"), "utf8");
    expect(worker).toContain("cos-shell-${safeBuild}");
    expect(worker).toContain('url.pathname === "/api" || url.pathname.startsWith("/api/")');
    expect(worker.indexOf("url.pathname === \"/api\"")).toBeLessThan(worker.indexOf("e.respondWith"));
    expect(worker).toContain('e.data === "skip-waiting"');
  });

  it("registers a build-specific worker and surfaces waiting updates to the app", () => {
    const providers = readFileSync(resolve(root, "src/app/providers.tsx"), "utf8");
    const appState = readFileSync(resolve(root, "src/lib/app-state.tsx"), "utf8");
    const appLayout = readFileSync(resolve(root, "src/layouts/AppLayout.tsx"), "utf8");
    expect(providers).toContain("NEXT_PUBLIC_BUILD_ID");
    expect(providers).toContain('"updatefound"');
    expect(appState).toContain("PWA_UPDATE_EVENT");
    expect(appLayout).toContain("activateWaitingServiceWorker");
  });
});
