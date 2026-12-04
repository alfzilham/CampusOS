import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseChangelog } from "@/lib/changelog";

export function getChangelogEntries() {
  return parseChangelog(readFileSync(join(process.cwd(), "CHANGELOG.md"), "utf8"));
}
