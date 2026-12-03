import { describe, expect, it } from "vitest";
import { safeNotificationHref } from "./notification-schema";

describe("safeNotificationHref", () => {
  it("keeps same-origin application routes and their query and hash", () => {
    expect(safeNotificationHref("/app/tugas/t1?tab=detail#instruksi")).toBe("/app/tugas/t1?tab=detail#instruksi");
    expect(safeNotificationHref("/app")).toBe("/app");
  });

  it.each([
    "https://outside.example/",
    "//outside.example/",
    "/login",
    "/app\\\\outside.example",
    "javascript:alert(1)",
  ])("drops non-app or external destination %s", (href) => {
    expect(safeNotificationHref(href)).toBeNull();
  });

  it("drops control characters", () => {
    expect(safeNotificationHref("/app/tugas/\nredirect")).toBeNull();
  });
});
