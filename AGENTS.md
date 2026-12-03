# Repository Guidelines

## Project Structure & Module Organization

This repository is a frontend-only CampusOS prototype built with Next.js App Router, React, and TypeScript. Route entry points live in `src/app/`; public pages are grouped under `(public)`, the signed-in demo under `app/`, and sign-in under `login/`. Keep screen implementations in `src/views/`, shared shells in `src/layouts/`, reusable UI in `src/components/`, and routing, fixtures, and demo helpers in `src/lib/`. Global styles and Tailwind v4 theme tokens are in `src/app.css`. Static PWA assets belong in `public/`; design and workflow references are in `docs/`.

## Build, Test, and Development Commands

Use Node.js 20.9 or newer and npm (the lockfile is `package-lock.json`).

- `npm install` installs dependencies.
- `npm run dev` starts the local server at `http://localhost:3000`.
- `npm run typecheck` runs TypeScript without emitting files.
- `npm run build` creates a production build; `npm start` serves that build locally.

There is no dedicated test or lint script configured. Run typecheck and build for a basic code validation after changes.

## Coding Style & Naming Conventions

Use TypeScript and React function components. Follow the existing 2-space indentation, semicolons, and double-quoted strings. Name components and screen files in PascalCase (for example, `ClassDetail.tsx`); use camelCase for utilities and hooks (`format.ts`, `useRetry.ts`). Keep route folders aligned with their URL segments, including the Indonesian paths already used in `src/app/app/`. Prefer shared components and tokens over duplicating UI styles. The `@/*` alias maps to `src/*`.

## Testing Guidelines

No test framework or coverage threshold is configured. For a change, run `npm run typecheck` and `npm run build`, then manually inspect affected routes and responsive states where relevant. Keep demo behavior explicit: sample records belong in `src/lib/fixtures.ts`, and the frontend does not provide real authentication, backend persistence, or official academic actions.

## Commit & Pull Request Guidelines

Git history is unavailable in this checkout, so no established commit format could be confirmed. Use concise imperative subjects, optionally scoped, such as `fix(schedule): handle empty weeks`. Pull requests should explain the user-visible change, summarize implementation choices, link related issues when available, and include screenshots for UI changes. Note any required environment or migration steps and report the checks you ran.

- Work directly in the project root; do not use a separate worktree.
- Create as many focused issues as are appropriate for the work covered by each pull request, and link them from the PR.
- After opening a PR, review its code. Mark each review item complete and submit the review once all items have been checked.
- Merge the PR after the review is complete.
- After every five PRs are successfully merged into `main`, create a release tag for the project version.
- Every commit made by Codex must end with this trailer, after a blank line:
  Co-authored-by: Codex <noreply@openai.com>
- Every commit made by Claude Code must end with this trailer:
  Co-authored-by: Claude <noreply@anthropic.com>

## Security & Configuration

Do not add real credentials, student records, or production integrations to this prototype. Keep examples fictional and secrets out of source control. Treat login, role switching, local storage, and service-worker behavior as demo functionality, as described in `README.md` and `docs/WORKFLOW.md`.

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
| React components, hooks, or composition | `react/react-patterns` |
| React state-management choices or shared state | `react/react-state-management` |
| React component or hook tests | `react/react-testing` |
| Build or redesign a web page or component | `frontend-design`, `ui-ux-pro-max-skill/.claude/skills/ui-ux-pro-max` |
| Design tokens and reusable visual system | `design-system` |
| Accessibility review or fixes | `jakubkrehel/better-accessibility` |
| Review UI changes for regressions | `jakubkrehel/interface-review` |
| Codebase questions when `graphify-out/graph.json` exists | `graphify` |
| Security review of project code | `security-audit-skill/skills/security-audit` |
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

