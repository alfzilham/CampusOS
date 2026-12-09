import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

// Performance budget for the client bundle, measured gzipped from the production build output.
export const BUDGET_KB = { totalJs: 700, largestChunk: 100, totalCss: 30 } as const;

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

const root = process.argv[2] ?? ".next/static";
let totalJs = 0, totalCss = 0, largest = { size: 0, file: "" };
for (const file of walk(root)) {
  if (!/\.(js|css)$/.test(file)) continue;
  const size = gzipSync(readFileSync(file)).length;
  if (file.endsWith(".css")) totalCss += size;
  else { totalJs += size; if (size > largest.size) largest = { size, file }; }
}

const kb = (n: number) => Math.round(n / 1024);
const rows: [string, number, number][] = [["Total JS", kb(totalJs), BUDGET_KB.totalJs], ["Largest JS chunk", kb(largest.size), BUDGET_KB.largestChunk], ["Total CSS", kb(totalCss), BUDGET_KB.totalCss]];
let failed = false;
for (const [name, used, limit] of rows) {
  const over = used > limit;
  failed ||= over;
  console.info(`${over ? "FAIL" : "ok  "} ${name}: ${used} KB gzip (budget ${limit} KB)`);
}
if (failed) { console.error(`Performance budget exceeded (largest chunk: ${largest.file}).`); process.exit(1); }
