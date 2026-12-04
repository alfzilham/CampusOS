<p align="center">
  <img src="assets/branding/logo-lockup.webp" alt="CampusOS" width="560">
</p>

# CampusOS (Next.js)

CampusOS is a student academic workspace for schedules, classes, assignments, and attendance.

CampusOS is an Indonesian academic workspace prototype. Demo mode uses fictional fixtures; server mode uses PostgreSQL-backed APIs for authenticated profiles, owner-scoped tasks, schedules and classes, the academic module catalogue, notifications, and notification preferences. News, chat, media, attendance, RPS, course contracts, and course discovery remain unavailable in server mode until their data sources and APIs are approved.

The web prototype covers the 44 screens from the design canvas; that describes screen coverage, not backend completeness.

- **Demo mode:** set `CAMPUSOS_DEMO_MODE=true` and `NEXT_PUBLIC_CAMPUSOS_DEMO_MODE=true`; the prototype uses fictional browser fixtures without connecting to a database.
- **Server mode:** auth and `/api/v1` resources use PostgreSQL through Prisma. A database, migrations, and provisioned accounts are required; public signup is disabled.
- **Demo clock:** fixed at Senin, 30 November 2026, 09.20 WIB.

## Run it

Needs Node.js 20.19 or newer.

```bash
npm install
cp .env.example .env.local
npm run dev
```

The example file enables demo mode. Keep both demo flags set to `true` for the prototype. For server mode, configure a Neon pooled `DATABASE_URL`, a direct `DIRECT_URL` for migrations, a random `BETTER_AUTH_SECRET` with at least 32 characters, and set both demo flags to `false`. Then apply the migration:

```bash
npm run db:migrate
```

Public account creation is disabled. Authentication requires an account provisioned by the project owner; the repository does not define an identity verification or account provisioning policy. To load fictional tasks, set `CAMPUSOS_SEED_USER_ID` to an existing student account and run `npm run db:seed`. To register the public native OAuth client, set `CAMPUSOS_MOBILE_REDIRECT_URI` and run `npm run auth:provision-mobile` after the database is ready. The initial migration is committed but has not been applied to a live database.

Open http://localhost:3000.

- **Sign in:** in demo mode, use any password on `/login`; "Asisten lab" unlocks the lab-assistant pages. Server mode requires a provisioned account.
- **Demo panel:** open it from the account menu, the Lainnya page or the footer. It switches role, online/offline, "update available" and the page state (loading, empty, error, out of date).
- **Deep-link a state:** add `?state=empty`, `?state=loading`, `?state=error` or `?state=stale` to a page URL.

Production build:

```bash
npm run build
npm start
```

## Stack

- Next.js 16 App Router, React 19, TypeScript
- Tailwind CSS v4: design tokens are in `src/app.css` under `@theme`
- lucide-react for icons, Plus Jakarta Sans served from the app itself
- Lenis smooth scrolling, used on public pages on desktop only
- PostgreSQL via Prisma 7, Zod validation, Better Auth web sessions and OAuth authorization code + PKCE for mobile
- REST resources under `/api/v1`; see [the API contract](docs/openapi.yaml)

## Where things are

| Folder | What's in it |
|---|---|
| `src/app/` | Routes. `(public)/` holds the landing, docs and changelog. `app/` is the signed-in app. `login/` is sign-in. |
| `src/views/` | One component per screen. Each `page.tsx` just renders one of these. |
| `src/layouts/` | The public shell and the app shell (sidebar, rail, bottom nav, header). |
| `src/components/ui/` | Shared building blocks: buttons, forms, combobox, dialog/sheet/drawer, menu, tabs, toasts, states. |
| `src/lib/` | Sample data, docs content, navigation, route titles (`routes.ts`), the demo runtime and the router adapter. |
| `src/server/` | Server-only environment, authentication, Prisma models, services, controllers and HTTP responses. |
| `prisma/` | PostgreSQL schema, initial migration and fictional task seed. |

## How it works

- **Demo browser state:** the demo session, role and settings live in `localStorage`; demo mode does not call the database. In server mode, the web session is managed by an HttpOnly cookie and the profile API reads the server-side account.
- **Router adapter:** `src/lib/router.tsx` lets the screens keep a small React Router-style API (`<Link to>`, `useNavigate`, `useSearchParams` setter, `<Outlet>`) on top of Next.js navigation. New code can use `next/link` and `next/navigation` directly.
- **API migration:** authentication, profile, task, schedule, class, academic catalogue, notification inbox/read-state, and notification-preference endpoints are implemented. Some screens still use demo fixtures; modules without an approved server API show an unavailable state in server mode. See [CONTEXT](docs/CONTEXT.md), [ARCHITECTURE](docs/ARCHITECTURE.md), and [SPEC](docs/SPEC.md) for current boundaries and migration status.

## Not done

- The offline service worker (`public/sw.js`) is included; production browser behavior has not been verified in this change.
- No real devices, Safari or Firefox, or screen readers were tested.
