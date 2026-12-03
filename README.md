<p align="center">
  <img src="assets/branding/logo-lockup.webp" alt="CampusOS" width="560">
</p>

# CampusOS frontend (Next.js)

CampusOS is a student academic workspace for schedules, classes, assignments, and attendance.

This is the CampusOS design prototype as a Next.js frontend. It covers all 44 screens from the design canvas, with the same look and behaviour.

- **Frontend only:** there is no backend, database or login server.
- **Data:** everything is fictional sample data in `src/lib/fixtures.ts`.
- **Demo clock:** fixed at Senin, 30 November 2026, 09.20 WIB.

## Run it

Needs Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

- **Sign in:** use any password on `/login`. "Asisten lab" unlocks the lab-assistant pages.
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

## Where things are

| Folder | What's in it |
|---|---|
| `src/app/` | Routes. `(public)/` holds the landing, docs and changelog. `app/` is the signed-in app. `login/` is sign-in. |
| `src/views/` | One component per screen. Each `page.tsx` just renders one of these. |
| `src/layouts/` | The public shell and the app shell (sidebar, rail, bottom nav, header). |
| `src/components/ui/` | Shared building blocks: buttons, forms, combobox, dialog/sheet/drawer, menu, tabs, toasts, states. |
| `src/lib/` | Sample data, docs content, navigation, route titles (`routes.ts`), the demo runtime and the router adapter. |

## How it works

- **Browser only:** the demo session, role and settings live in `localStorage`. So the app renders in the browser only, via `use(browser())` in `src/app/providers.tsx`, and the server sends just the page shell.
- **Router adapter:** `src/lib/router.tsx` lets the screens keep a small React Router-style API (`<Link to>`, `useNavigate`, `useSearchParams` setter, `<Outlet>`) on top of Next.js navigation. New code can use `next/link` and `next/navigation` directly.
- **Connecting a real backend:** replace the sample data in `src/lib/fixtures.ts`, and the mock actions in `src/lib/demo.tsx`, with API calls.

## Not done

- The offline service worker (`public/sw.js`) is included but wasn't tested in this build.
- No real devices, Safari or Firefox, or screen readers were tested.
