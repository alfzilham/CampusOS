const EMAIL = /[^\s@"'<>]+@[^\s@"'<>]+\.[^\s@"'<>]+/g;
const BEARER = /\bBearer\s+[A-Za-z0-9._~+/=-]+/gi;
const JWT = /\beyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]*/g;
const URL_CREDENTIALS = /\b([a-z][a-z0-9+.-]*:\/\/)[^\s/@:]+:[^\s/@]+@/gi;
const KEY_VALUE_SECRET = /\b(password|passwd|secret|token|api[_-]?key|authorization|cookie)(["']?\s*[:=]\s*["']?)[^\s"',;&]+/gi;
const LONG_DIGITS = /\b\d{8,}\b/g;
const LONG_TOKEN = /\b[A-Za-z0-9_-]{32,}\b/g;

/** Removes credentials and personal identifiers from free text before it leaves the server. */
export function scrubText(value: string, maxLength = 1000): string {
  return value
    .replace(URL_CREDENTIALS, "$1[redacted]@")
    .replace(BEARER, "Bearer [redacted]")
    .replace(JWT, "[jwt]")
    .replace(KEY_VALUE_SECRET, "$1$2[redacted]")
    .replace(EMAIL, "[email]")
    .replace(LONG_DIGITS, "[number]")
    .replace(LONG_TOKEN, "[token]")
    .slice(0, maxLength);
}

/** Keeps only the path: query strings and fragments can hold tokens, emails or search terms. */
export function scrubPath(value: string): string {
  const path = value.split(/[?#]/, 1)[0] ?? "";
  return scrubText(path.replace(/https?:\/\/[^/]+/i, ""), 300);
}
