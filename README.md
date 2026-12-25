<p align="center">
  <img src="assets/branding/logo-lockup.webp" alt="CampusOS" width="560">
</p>

# CampusOS (Next.js)

CampusOS is an Indonesian academic workspace for students, lecturers, lab assistants and admins: schedules, classes and enrollment (KRS), QR attendance, assignments and grades, RPS and course contracts, guidance, news, chat and file sharing. All data comes from PostgreSQL through the `/api/v1` API; there is no demo mode since v2.0.0.

## Run it

Needs Node.js 20.19 or newer and a PostgreSQL database (Neon in production).

```bash
npm install
cp .env.example .env.local   # set DATABASE_URL, DIRECT_URL and BETTER_AUTH_SECRET
npm run db:migrate
npm run dev
```

Open http://localhost:3000. Register with an ac.id email (verification emails go to the server log locally), or create accounts with the trusted CLI commands in [Authentication](docs/ARCHITECTURE.md#authentication-and-session-settings). `npm run db:seed` adds fictional classes for one student and needs `CAMPUSOS_ALLOW_SEED=true` plus `CAMPUSOS_SEED_USER_ID`; it refuses Vercel Production. Deployment and operations: [WORKFLOW](docs/WORKFLOW.md#deployment-runbook) (deployment, runbooks, releasing); project status and how to resume: [CHECKPOINT](docs/CHECKPOINT.md).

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
| `src/lib/` | Docs content, navigation, route titles (`routes.ts`), app state, API clients and the router adapter. |
| `src/server/` | Server-only environment, authentication, Prisma models, services, controllers and HTTP responses. |
| `prisma/` | PostgreSQL schema, migrations and a fictional seed for local or staging use. |

## How it works

- **Sessions:** the web session is an HttpOnly cookie; the mobile app uses OAuth (PKCE). Only UI preferences live in `localStorage`.
- **Router adapter:** `src/lib/router.tsx` lets the screens keep a small React Router-style API (`<Link to>`, `useNavigate`, `useSearchParams` setter, `<Outlet>`) on top of Next.js navigation. New code can use `next/link` and `next/navigation` directly.
- **API:** every screen reads `/api/v1`; the contract is [openapi.yaml](docs/openapi.yaml). See [ARCHITECTURE](docs/ARCHITECTURE.md) for layers and modules.

## Not done

- The offline service worker (`public/sw.js`) is included; production browser behavior has not been verified in this change.
- No real devices, Safari or Firefox, or screen readers were tested.
