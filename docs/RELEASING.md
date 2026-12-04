# Releasing

## Recommended protection for `main`

These settings are documentation only. Apply them in GitHub repository settings after the CI workflows are available; this task does not change repository rules.

In **Settings → Rules → Rulesets**, create a branch ruleset targeting `main` with these options:

- Require a pull request before merging.
- Set required approving reviews to **0** so the repository owner can self-merge after completing the documented review.
- Require status checks to pass before merging, and select **Web checks**. This workflow runs for every pull request and covers lint, typecheck, tests, and build.
- Do not require **Android checks** as a universal status check. That workflow is path-filtered and does not run for unrelated web-only or documentation-only pull requests.

Do not require branches to be up to date unless the team later decides to accept the additional update requirement. No deployment or tag is part of this protection setup.
