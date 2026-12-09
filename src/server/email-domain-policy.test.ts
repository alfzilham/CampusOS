import { describe, expect, it } from "vitest";
import { isAllowedCampusEmail, parseDomainList, policyFromEnv } from "./email-domain-policy";

const policy = policyFromEnv({});

describe("email domain policy", () => {
  it("defaults to ac.id with subdomain matching", () => {
    expect(isAllowedCampusEmail("a@ac.id", policy)).toBe(true);
    expect(isAllowedCampusEmail("a@student.ui.ac.id", policy)).toBe(true);
    expect(isAllowedCampusEmail("A@UI.AC.ID", policy)).toBe(true);
  });

  it("rejects lookalikes and other domains", () => {
    for (const email of ["a@gmail.com", "a@evilac.id", "a@ac.id.evil.com", "a@ac.id@evil.com", "a@", "@ac.id", "plain", "a@b c.ac.id", "a@x.co.id"]) {
      expect(isAllowedCampusEmail(email, policy)).toBe(false);
    }
  });

  it("applies a denylist over the allow list", () => {
    const strict = policyFromEnv({ CAMPUSOS_EMAIL_DOMAIN_DENYLIST: "spam.ac.id" });
    expect(isAllowedCampusEmail("a@spam.ac.id", strict)).toBe(false);
    expect(isAllowedCampusEmail("a@x.spam.ac.id", strict)).toBe(false);
    expect(isAllowedCampusEmail("a@ui.ac.id", strict)).toBe(true);
  });

  it("is configurable", () => {
    const custom = policyFromEnv({ CAMPUSOS_ALLOWED_EMAIL_DOMAINS: "ac.id, .edu" });
    expect(isAllowedCampusEmail("a@mit.edu", custom)).toBe(true);
    expect(parseDomainList(" A.id ,, ")).toEqual(["a.id"]);
  });
});
