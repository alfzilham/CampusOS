# Changelog

All notable changes to CampusOS are documented here. This project follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/).

The repository contains tags `v1.0.0`–`v1.9.0`, while only `v1.0.0` has a published GitHub Release. No detailed changelog entries are available for `v1.1.0`–`v1.9.0`; their contents are intentionally not reconstructed from tags alone.

## [Unreleased]

### Removed
- Demo mode (`CAMPUSOS_DEMO_MODE`), fixture data, the demo panel and the simulated study-tools page.

### Added
- Phase 7 launch preparation: class and schedule endpoints read the shared academic model; real student attendance with a camera QR link; real MyAcademic modules (KRS, KHS, student card, finance, academic calendar); demo mode, fixtures, the demo panel and feature gates removed; production user guide.
- Phase 6 quality and security: enforced CSP, dependency audit gate and Dependabot, axe accessibility e2e with label-in-name fixes, client bundle budget and load-test tool, threat model, runbooks, incident response, backup and restore procedure, privacy retention policy (UU PDP) and updated privacy notice and terms, audit log retention job.
- Phase 4 social and content: direct and class chat with polling and live stream, blocks, reports and moderator hide; media uploads with signed downloads and submission attachments; Jelajah catalog with join by code; chat retention job. New `chat` and `media` flags, OpenAPI Chat and Media tags, `RATE_LIMITED` error code.
- Phase 3 role features: staff area for lecturers, assistants and admins; class, roster and announcement management; QR attendance screens with manual marks; lab assistants; assignments, submissions and grading; RPS, contract and guidance screens; admin user management, role approvals, audit viewer, academic calendar; CSV import with dry run; news CMS and moderation reports.
- Phase 2 academic data model and API: semesters, class catalog, KRS enrollment, KHS grades with IPS/IPK, student card, finance records (read-only), rotating QR attendance, RPS, course contract, academic calendar, academic consultation and final project guidance. New `academic:write` scope; OpenAPI contract and data-isolation tests.
- Phase 1 accounts: ac.id self-service sign-up with email verification, forgot/reset password, Turnstile, onboarding profile (NPM, study program, cohort), change email, active sessions, data export, account deletion with a 30-day grace period, and admin-approved role requests. Playwright e2e covers the flows.
- Phase 0 foundations: four-role RBAC with a service-level permission guard and audit log, EmailService (Resend), storage (Supabase) and realtime (SSE) adapters, scrubbed error reporting, server feature flags, and staging and migration policy docs.
- Global search uses account-owned classes, tasks and schedule events in server mode while demo mode continues to search fictional fixtures.
- Android help screen provides offline FAQs, documentation links, and a clearly local feedback simulation.
- Android account management explains disconnected integrations, secure session storage, appearance preference reset, and logout.
- Android changelog provides searchable, filterable local prototype notes and clearly states that it is not synchronized with GitHub Releases.
- Android documentation hub provides searchable offline guides for navigation, features, roles, and prototype boundaries.
- Android role-gated Asisten lab schedule and read-only attendance previews for the fictional assistant demo.
- Android app installation guidance covers Chrome home-screen steps and honest offline/update boundaries.
- Android Sosial empty state hides all external accounts until official links are verified.
- Android Alat belajar previews with local quiz/flashcards, static guidance, and explicit no-AI/no-upload boundaries.
- Android MyAcademic hub and module placeholder pages, backed by the shared academic metadata API in server mode and clearly labeled fixtures in demo mode.
- Android Media library with fictional file metadata, search, type filtering, and a non-downloadable example preview; server mode explains the missing media API.
- Android Obrolan demo inbox, search, fictional contact compose, and session-only message threads; server mode explains that messaging APIs are not available.
- Android Jelajah example catalogue grouped by Kelas Merdeka and SPADA, with search and explicit no-registration details.
- Android Contracts catalogue with semester filtering, search, pagination, and explicit unavailable detail fields in demo mode.
- Android RPS catalogue with semester filtering, search, pagination, fictional sample data, and an explicit server API gap state.
- Android notification inbox with all/unread filters, paginated owner-scoped API data, read-state actions, and clearly labeled fictional demo examples.
- Android news list and detail screens show clearly labeled fictional education examples; campus news remains empty pending an approved source.
- Android class list, detail, and archive screens use the owner-scoped API; attendance history is fictional and read-only in demo mode.
- Owner-scoped class list and detail read endpoints, including archived filtering and available meeting events.
- Web class list, archive, and detail views use owner-scoped APIs in server mode; fictional data stays in demo mode and participant rosters remain unavailable.
- Owner-scoped academic module catalog list and detail APIs with `academic:read`.
- Owner-scoped notification inbox list and read-state APIs with same-origin protection for cookie mutations and dedicated OAuth scopes.
- Web notification inbox uses the owner-scoped API in server mode and keeps fictional notifications in explicit demo mode.
- Web weekly calendar reads owner-scoped schedule events and due tasks in server mode while demo mode keeps fictional fixtures.
- Android light/dark semantic colors with WCAG AA text contrast coverage.
- Android calendar day controls meet the 48dp touch target and expose full date labels to assistive technology.
- Android weekly calendar with date selection and schedule event markers.
- Android profile details and persisted system/light/dark appearance settings.
- Android schedule views for today's classes and semester courses, backed by the schedule read API.
- Android task list and read-only detail screens with API pagination and status filters.
- Repository contribution, security, support, licensing, and environment documentation.
- CampusOS brand assets and PWA icon variants.
- A PostgreSQL/Prisma foundation with shared web and mobile authentication, profile and owner-scoped task read endpoints, and an OpenAPI contract.
- Android Flutter foundation, OAuth PKCE client, secure token storage, and API-backed academic workspace (in progress).

## [1.0.0] - 2026-12-03

### Added
- Frontend release with fictional demo data and the CampusOS prototype screens.
