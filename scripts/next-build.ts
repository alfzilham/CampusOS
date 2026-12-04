import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";

const buildId = process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.GITHUB_SHA ?? randomUUID();

execFileSync(process.execPath, ["node_modules/next/dist/bin/next", "build"], {
  stdio: "inherit",
  env: { ...process.env, NEXT_PUBLIC_BUILD_ID: buildId },
});
