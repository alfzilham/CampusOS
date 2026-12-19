# CLAUDE.md - CampusOS Repository Guidelines

## Project Overview

CampusOS is an Indonesian academic workspace. Every screen uses the PostgreSQL-backed `/api/v1` API shared by web and mobile; demo mode and fixtures were removed in v2.0.0. See [docs/CONTEXT.md](docs/CONTEXT.md) for current boundaries and terminology.

## Structure

Next.js App Router, React, and TypeScript. Routes: `src/app/`; screens: `src/views/`; shells: `src/layouts/`; reusable UI: `src/components/`; app state, API clients and navigation: `src/lib/`; server MVC: `src/server/`; schema/migrations/seed: `prisma/`; PWA assets: `public/`; project docs: `docs/`. Flow: route → controller → service → model → Prisma.

## Commands

Use Node.js 20.19 or newer and npm (`package-lock.json`). Copy `.env.example` to `.env.local` for local work.

- `npm install` installs dependencies.
- `npm run dev` starts the local server at `http://localhost:3000`.
- `npm run lint` runs ESLint; `npm run test` runs Vitest.
- `npm run typecheck` runs TypeScript without emitting files.
- `npm run build` generates Prisma Client and builds Next.js; `npm start` serves that build locally.
- `npm run db:migrate` deploys migrations; `npm run db:seed` requires `CAMPUSOS_ALLOW_SEED=true` and `CAMPUSOS_SEED_USER_ID` for a synthetic student, and refuses Vercel Production.
- `npm run auth:provision-mobile -- --check` checks the mobile OAuth client without changing it; provisioning requires the exact native redirect URI.
- Android Flutter app (from `android/`): `flutter pub get`, `dart format .`, `flutter analyze`, `flutter test`, `flutter build apk --debug`.

## Conventions

Use TypeScript and React function components, 2-space indentation, semicolons, and double quotes. Name components/screens in PascalCase and utilities/hooks in camelCase. Keep route folders aligned with URL segments. Prefer shared components/tokens. The `@/*` alias maps to `src/*`. Keep App Router wrappers thin. Put Zod schemas and owner-scoped data access in models, business rules in services, HTTP mapping in controllers, and delegate from routes. Never import `src/server/` into client bundles.

## Testing Guidelines

Vitest covers services/controllers; no coverage threshold is configured. For changes run `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build`. No official campus system integration is implemented.

## Commit & Pull Request Guidelines

Use concise imperative subjects, optionally scoped, such as `fix(schedule): handle empty weeks`. Pull requests should explain the user-visible change, summarize implementation choices, link related issues, and include screenshots for UI changes. Note required environment or migration steps and report the checks you ran.

- Work directly in the project root; do not use a separate worktree.
- Commit per batch, not per file: group related files (code, tests, docs) into one commit per logical batch. Aim for roughly 2 to 5 commits per PR. Never commit file by file.
- Create as many focused issues as are appropriate for the work covered by each pull request, and link them from the PR.
- After opening a PR, review its code. Mark each review item complete and submit the review once all items have been checked.
- Merge the PR after the review is complete.
- After every five PRs are successfully merged into `main`, create a release tag for the project version.
- Every commit made by Codex must end with this trailer, after a blank line:
  Co-authored-by: Codex <noreply@openai.com>
- Every commit made by Claude Code must end with this trailer:
  Co-authored-by: Claude <noreply@anthropic.com>
- Every commit made by Opencode must end with exactly this trailer, and no other Co-authored-by trailer for any model or tool:
  Co-authored-by: Opencode <noreply@opencode.ai>

## GitHub Authentication

Use this section when a `gh` or `git push` command fails with an auth error ("token is invalid", "authentication failed", "HTTP 401").

1. **Diagnose first.** Run `gh auth status` and `gh api user --jq .login`.
   - If the error is `error connecting to api.github.com` (or any connection or timeout error), the sandbox has no network. This is NOT an expired token. Do not re-authenticate. Tell me to enable network access for the sandbox (`network_access = true` under `[sandbox_workspace_write]` in `~/.codex/config.toml`, or Full access), then stop.
   - Re-authenticate only if the output says the token is invalid, expired, or revoked while the network works.
2. **Re-authenticate with the device flow.** Run `gh auth login -h github.com -p https -w`. If that command blocks on a prompt, run it as a background process and read its output.
3. **Give me the one-time code.** Copy the one-time code (format `XXXX-XXXX`) and the URL `https://github.com/login/device` from the command output into the chat. Then wait. I will enter the code in my browser and confirm.
4. **Verify.** After I confirm, run `gh auth status` and `gh api user --jq .login`. Resume the interrupted task only if both succeed.
5. **If the login command fails before showing a code,** show me the raw error and stop. Do not retry in a loop.

Rules:
- Keep the same token scopes: `repo`, `workflow`, `read:org`, `gist`.
- Never print, log, or ask me for the token itself, and never run `gh auth token` in chat output.
- Never write tokens to files, `.env`, commits, issues, or PRs.
- Do not change `~/.codex/config.toml` or sandbox settings yourself. Tell me what to change.

## Security & Configuration

Do not add real credentials, student records, or production integrations without an approved policy. Keep examples fictional and secrets out of source control. Authentication and API authorization must follow `docs/ARCHITECTURE.md`; localStorage holds UI preferences only.

## Skill Routing

Skills live in `.agents/skills/`. For a task, choose a matching route below, read its `SKILL.md` (and only referenced files in `references/`), then follow it. Use at most 3 skills per task; if none match, proceed without one.

### Rules

- Read the skill before changing code; do not rely on memory of its instructions.
- Prefer a task-specific skill over a broad one.
- Skip skills for stacks not used by the task.
- Resolve conflicts in this order: repository conventions > stack-specific skill > design/style skill > general quality skill.
- Do not run bundled scripts unless the skill requires them and the task needs them.

### Routing Table

| Task | Skill path (under `.agents/skills/`) |
| --- | --- |
| Next.js App Router structure, routes, or rendering decisions | `nextjs-fullstack-skills/skills/01-frontend-engineering/nextjs-architecture` |
| Flutter/Dart application development | `dart/dart-run-static-analysis` |
| Flutter integration testing | `e2e-flutter-testing` |
| Mobile application design standards | `mobile-app-design` |
| Mobile app UI screens and flows | `mobile-app-ui-design` |
| Flutter design tokens and reusable visual system | `design-system` |
| Authentication, sessions, OAuth, or role authorization | `nextjs-fullstack-skills/skills/02-fullstack-backend/auth-authorization` |
| React components, hooks, or composition | `react/react-patterns` |
| React state-management choices or shared state | `react/react-state-management` |
| React component or hook tests | `react/react-testing` |
| Build or redesign a web page or component | `frontend-design`, `ui-ux-pro-max-skill/.claude/skills/ui-ux-pro-max` |
| Design tokens and reusable visual system | `design-system` |
| Accessibility review or fixes | `jakubkrehel/better-accessibility` |
| Review UI changes for regressions | `jakubkrehel/interface-review` |
| Codebase questions when `graphify-out/graph.json` exists | `graphify` |
| Security review of project code | `security-audit-skill/skills/security-audit` |
| Prisma schema, client, or migrations | `prisma/prisma-orm-setup` |
| Neon PostgreSQL setup or operations | `neon/neon-postgres` |
| GitHub issues, pull requests, or project boards | `github-project-management` |

### Not Used by Default

- `.agents/skills/bughunter/` contains offensive security skills. Never auto-load them; use only when explicitly requested and the target is confirmed in scope.
- `.agents/skills/ui-ux-pro-max-skill/cli/` contains tooling, and `.agents/skills/ui-ux-pro-max-skill/cli/assets/skills/` contains bundled copies. Use the canonical skills listed above instead.
- `.agents/skills/taste-skill/assets/` and `.agents/skills/animate-ui/references/` contain supporting assets/reference material, not standalone task instructions.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.

Rules:

- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- Dirty graphify-out/ files are expected after hooks or incremental updates; dirty graph files are not a reason to skip graphify. Only skip graphify if the task is about stale or incorrect graph output, or the user explicitly says not to use it.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.

# graphify

- **graphify** (`.claude/skills/graphify/SKILL.md`) - any input to knowledge graph. Trigger: `/graphify`
  When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.


<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
