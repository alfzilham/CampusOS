export interface EmailDomainPolicy {
  /** A domain matches if it equals an entry or is a subdomain of it (e.g. `ac.id` matches `ui.ac.id`). */
  allowed: readonly string[];
  denied: readonly string[];
}

export const DEFAULT_ALLOWED_EMAIL_DOMAINS = ["ac.id"] as const;

export function parseDomainList(value: string | undefined, fallback: readonly string[] = []): string[] {
  if (value === undefined || value.trim() === "") return [...fallback];
  return value.split(",").map((item) => item.trim().toLowerCase().replace(/^\.+/, "")).filter(Boolean);
}

export function emailDomain(email: string): string | null {
  const at = email.lastIndexOf("@");
  if (at < 1 || at === email.length - 1) return null;
  return email.slice(at + 1).trim().toLowerCase().replace(/\.$/, "");
}

function matches(domain: string, entry: string): boolean {
  return domain === entry || domain.endsWith(`.${entry}`);
}

export function isAllowedCampusEmail(email: string, policy: EmailDomainPolicy): boolean {
  const domain = emailDomain(email);
  if (!domain || !/^[a-z0-9.-]+$/.test(domain)) return false;
  if (policy.denied.some((entry) => matches(domain, entry))) return false;
  return policy.allowed.some((entry) => matches(domain, entry));
}

export function policyFromEnv(env: { CAMPUSOS_ALLOWED_EMAIL_DOMAINS?: string; CAMPUSOS_EMAIL_DOMAIN_DENYLIST?: string }): EmailDomainPolicy {
  return {
    allowed: parseDomainList(env.CAMPUSOS_ALLOWED_EMAIL_DOMAINS, DEFAULT_ALLOWED_EMAIL_DOMAINS),
    denied: parseDomainList(env.CAMPUSOS_EMAIL_DOMAIN_DENYLIST),
  };
}
