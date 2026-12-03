# Contributing to CampusOS

CampusOS is a frontend prototype being extended into a fullstack project. Keep sample people and academic records fictional; do not add credentials, production integrations, or real student data.

## Before making changes

- Read `AGENTS.md` and the task-specific skill listed in its Skill Routing table before changing code. Use no more than three skills for a task.
- Work directly in the project root. Keep route files thin, place screens in `src/views/`, shared shells in `src/layouts/`, reusable UI in `src/components/`, and helpers/fixtures in `src/lib/`.
- Match the existing TypeScript, React, and formatting conventions. Use shared components and design tokens instead of duplicating UI.
- Keep demo behavior explicit. The frontend is not a production authentication or academic system unless the relevant backend behavior is implemented and documented.

## Changes and validation

- Keep each change focused and tied to an issue. Open a pull request for review; after opening it, review its code, complete each review item, submit the review, and merge after review is complete.
- For UI changes, include screenshots in the pull request. Explain user-visible changes, implementation choices, related issues, and any environment or migration steps.
- Run the relevant checks. The repository's baseline checks are `npm run typecheck` and `npm run build`; tests are required for backend services and controllers. Report the checks actually run.
- Create a release tag after every five pull requests successfully merged into `main`.

## Commits

Use a concise imperative subject, optionally scoped (for example, `fix(schedule): handle empty weeks`). Every commit made by Codex must end with this trailer, after a blank line:

```text
Co-authored-by: Codex <noreply@openai.com>
```

Every commit made by Claude Code must end with this trailer, after a blank line:

```text
Co-authored-by: Claude <noreply@anthropic.com>
```

## Security and configuration

Never commit secrets, real student records, or credentials. Keep configuration values in ignored local environment files and document placeholder values in `.env.example`. Report vulnerabilities through GitHub's private vulnerability reporting feature as described in `SECURITY.md`.
