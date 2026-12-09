# FitTrack Production Site Audit (`AUDIT.md`)

**Audited URL:** `https://fittrack-pied-five.vercel.app/`  
**Audit Date:** 2026-12-09  
**Viewports Tested:** `390×844` (phone), `768×1024` (tablet), `1440×900` (desktop)  
**Serving Codebase Identified:** `fittrack/client/` (React 19 + TypeScript + Vite 8 + Tailwind CSS v4 SPA configured via `fittrack/vercel.json`: `buildCommand: "cd client && npm run build"`, `outputDirectory: "client/dist"`). Backed by `fittrack/server/` (Node.js + Express + Prisma ORM + PostgreSQL deployed on Render at `https://fittrack-backend-lqa6.onrender.com`).

---

## 1. Baseline Lighthouse Mobile Scores

Measured directly against `https://fittrack-pied-five.vercel.app/` using Lighthouse `13.7.0` (mobile emulation):

| Page | Performance | Accessibility | Best Practices | SEO | Key Lighthouse Failures |
|---|---:|---:|---:|---:|---|
| Landing (`/`) | **34** | **68** | **100** | **91** | FCP `6.5s`, LCP `9.0s`, Speed Index `16.6s`, TBT `940ms`, Total size `3,394 KiB`, `meta-viewport` (`user-scalable=no`), `color-contrast`, `button-name`, `heading-order`, `landmark-one-main`, `robots-txt` (returns HTML) |
| Login (`/login`) | **45** | **66** | **100** | **91** | FCP `6.4s`, LCP `6.4s`, Speed Index `13.9s`, TBT `510ms`, `meta-viewport`, `color-contrast`, `button-name`, `link-name`, `landmark-one-main`, `robots-txt` |
| Dashboard (`/dashboard`, auth) | **54** | **93** | **100** | **91** | FCP `3.1s`, LCP `6.0s`, Speed Index `15.0s`, TBT `380ms`, `meta-viewport`, `robots-txt` |

---

## 2. Page-by-Page Audit Notes

- **Landing (`/`)**: Serves an empty `<div id="root"></div>` in the server-sent HTML (pure CSR); `<meta name="viewport">` sets `maximum-scale=1.0, user-scalable=no`; missing Open Graph, Twitter Card, canonical URL, favicon set (`favicon.ico`, 180px apple-touch-icon, manifest icons), `robots.txt`, `sitemap.xml`, and HTTP security headers. Visually uses heavy AI tropes: gradient headline text, purple/coral neon glows, glassmorphism on every card, emojis (`🛰️`, `⚡`, `📊`), floating pills overlapping `"TRAIN SMARTER."` and Pillar cards, `"The 3 Pillars"` nav label above **4** cards with duplicate `"PILLAR 02"`, non-interactive `"Explore ..."` labels, and round hardcoded demo numbers (`+2.5 kg`, `99.4%`, `14,800 kg`). Contradicts `"Zero Diet Noise / eliminated calorie counting"` by focusing on calories across the app.
- **Login / Auth (`/login`, `/register`, `/forgot-password`)**: Clicking **"1-Click Instant Demo Login (Sourav Pandey)"** fails with `401 Invalid email/username or password.` (`API Error [/auth/login]`) because `sourav@fittrack.com` is not seeded in production PostgreSQL and `authService` no longer falls back on 401. Password toggle eye buttons have no `aria-label`. Background wireframe globe overlaps the card at `390px`. No split product-preview layout; `"Instant email access without entering password"` auto-creates accounts with no verification; `ForgotPassword.tsx` is a static local stub (`setSent(true)`).
- **App Shell (`Layout`, `Sidebar`, `Topbar`, `BottomNav`)**:
  - `Layout.tsx` wraps `<main>` in `relative z-10` while `Sidebar` is `z-30`, trapping `Modal` overlays (`z-50` inside `z-10`) behind the left sidebar on desktop.
  - At `768px` (tablet), `Dashboard`, `Gym`, and `Settings` exhibit layout clipping/squeezing in the sticky header (search bar compressed to `"S"`, notification bell & avatar pushed off right edge) and/or a ~235–280px blank left gutter.
  - Topbar search input (`⌘K`) and notification bell button are non-functional (`dead controls`).
  - Sidebar profile subtext truncates mid-word (`"Build mus"`), displays `"Glassy Athlete UI"`, `"V24"`, and `"Upgrade to Pro"` confetti modal with fake tier activation.
  - Mobile bottom bar lacks safe-area insets and a centered `"Start"` quick-action sheet (`Start workout` / `Start run`).
- **Dashboard (`/dashboard`)**: Displays `Good evening, Audit 👋` (emoji in greeting), contradictory tags (`Full Body Hypertrophy` + `Upper Body` on `Chest & Triceps Power Blast`), `"START SESSION NOW"` wrapping to 3 lines at `768px`, no consistency calendar heatmap, no goal rings for weekly gym/run targets, no personal records card, no error/retry/offline states, and no empty-state action when zero sessions exist.
- **Gym (`/gym`) & WorkoutMode (`/gym/workout/:planId`)**:
  - Sidebar overlaps `"Workout Plans & Exercises"` and `"View Technique"` modal at `1440px`.
  - Exercise library only has ~32 exercises (no 150+ library, no custom exercise creation, no exercise detail page with e1RM trend, no saved user routines/templates beyond static 7-day split).
  - Typo in `Wide-Grip Lat Pulldown`: `"V-taper taper"`.
  - `WorkoutMode` only shows one set at a time instead of an editable Hevy-style sets table (`Set`, `Previous`, `kg`, `Reps`, done checkbox, add/reorder/delete exercises, start empty workout), has no PR detection badge, no crash-safe autosave/resume, and footer wrongly says `"FitTrack Pro Runner"`.
- **Running (`/running`)**:
  - Gray blank Leaflet box (`"Positioning..."`) until geolocation resolves; no Screen Wake Lock (`navigator.wakeLock`) during active runs; no IndexedDB crash-safe autosave; no run type picker (`easy`, `tempo`, `intervals`, `long`) or goal; no post-run elevation/pace curve chart/per-km splits table; no weekly distance goal ring; no explicit browser GPS reliability disclaimer; uses emojis in controls (`📍`, `🏃`, `🗺️`, `🛰️`, `⛰️`).
- **Progress (`/progress`)**:
  - Missing `1Y` and `ALL` range filters (only `7D/30D/90D`).
  - Missing strength analytics (estimated 1RM over time, weekly volume by muscle group, PR timeline), missing running PB cards (`1 km`, `5 km`, `10 km`, longest run) & pace trend, missing body weight/measurement chart, missing computed plain-language insights, and missing CSV export button on Progress page.
  - Uses `axios`/fetch without retry/error banner or offline banner on failed load.
- **Profile (`/profile`) & Settings (`/settings`)**:
  - **Security issue**: `profileService.exportDataUrl()` puts the raw JWT in the URL query string (`?format=json&token=<JWT>`).
  - Profile shows hardcoded `"Member since September 2026"` for newly created accounts and duplicates the Settings heading (`"User Settings & Biometrics"`).
  - Light theme is broken: `ThemeContext` toggles `.dark`, while `Layout`, `Sidebar`, `Topbar`, `Dashboard`, and `Settings` hardcode `#080D1A` / `text-white` / `bg-white` inconsistently, leaving white cards inside a dark navy shell; Settings failed to persist cleanly and reverted to Dark + Metric on revisit.
- **404 / Catch-All (`*`)**: Redirects silently to `/` (`<Navigate to="/" replace />`) instead of rendering a branded 404 page with an Error Boundary.
- **Backend (`fittrack/server`) Preservation Note**: Existing auth (`/api/auth/*`), exercises, workouts, runs, progress, dashboard, settings, profile, and yoyo-tests routes and Prisma PostgreSQL models work and will be preserved. Any needed additions (e.g., seeded demo user data in `seed.ts` / backend `/api/auth/demo`, custom routines/templates, body measurements, or safe header-based export endpoint) will extend rather than rewrite working backend models.

---

## 3. Consolidated Audit Issues Table

| Page | Issue | Severity | Proposed fix |
|---|---|---|---|
| Global (`index.html` / `vercel.json`) | `user-scalable=no` and `maximum-scale=1.0` in viewport meta tag fail WCAG 1.4.4 & Lighthouse | high | Set `<meta name="viewport" content="width=device-width, initial-scale=1">` and use CSS `touch-action: manipulation` |
| Global (`index.html`) | Landing content missing in initial HTML (`<div id="root"></div>` empty); no `<noscript>` fallback | high | Pre-render static landing shell/content into `index.html` at build/HTML level and add `<noscript>` content so text exists without JS |
| Global (`public/` / `index.html`) | Missing `robots.txt`, `sitemap.xml`, OG/Twitter meta tags, canonical link, favicon PNGs, `apple-touch-icon`, `manifest.webmanifest` | high | Add complete `<head>` metadata, generate branded `og-image.png` (1200×630) and icon set, add `robots.txt` + `sitemap.xml` + `manifest.webmanifest` |
| Global (`vercel.json`) | Missing security headers (`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Content-Security-Policy`) | high | Configure security headers in `fittrack/vercel.json` allowing geolocation for `'self'` |
| Global (`App.tsx`) | No branded 404 page (`*` redirects to `/`) and no React Error Boundary | high | Create `NotFound` (`/404` & `*`) page with link back to `/dashboard` and wrap app in an `ErrorBoundary` |
| Global (Performance) | Landing Lighthouse Performance `34`, LCP `9.0s`, Three.js + Framer Motion + Unsplash + blocking Leaflet/Google Fonts CSS | high | Remove heavy Three.js WebGL canvas on Landing/Auth, self-host fonts (`Inter` + `Barlow Condensed`), lazy-load routes/charts/maps, optimize images |
| Login (`/login`) | **"1-Click Instant Demo Login"** fails with `401 Invalid email/username or password.` | high | Seed `sourav@fittrack.com` in backend + provide isolated read-safe Demo Mode session with believable multi-week data and a `"Demo mode"` banner |
| Login (`/login`, `/register`) | Unlabeled password show/hide icon buttons; no split product-preview layout; `ForgotPassword` is a non-functional UI stub | medium | Rebuild split Auth screens with labeled inputs/buttons, inline validation, clear error banner, and working feedback |
| App Shell (`Layout.tsx`) | `z-10` on content wrapper traps modals (`ExerciseModal`) behind `Sidebar` (`z-30`) at `1440px` | high | Fix layout flex/grid architecture (`lg:grid` / proper stacking context) and portal modals to `document.body` |
| App Shell (`Topbar.tsx` / `Layout.tsx`) | `768px` tablet view clips Topbar controls off-screen and leaves left gutter on `/dashboard`, `/gym`, `/settings` | high | Replace fixed offset/width hacks with responsive flex shell, collapsible desktop sidebar, and clean tablet/mobile topbar |
| App Shell (`Topbar.tsx`, `Sidebar.tsx`) | Search input (`⌘K`) and notification bell are dead controls; `"Upgrade to Pro"` modal is fake; `"V24"`/`"Glassy Athlete UI"` AI copy | medium | Replace dead search/bell with functional date-range & quick-action controls or working command palette; remove fake Pro/V24 clutter |
| App Shell (`BottomNav.tsx`) | Missing safe-area insets and centered `"Start"` quick-action sheet (`Start workout` / `Start run`) | medium | Add centered `"Start"` button opening workout/run sheet, `pb-[env(safe-area-inset-bottom)]`, and >=44px targets |
| Global (`index.css` / Design System) | No unified design system; uses purple-blue gradients, gradient text, neon glows, glassmorphism everywhere, emojis, inconsistent radii/spacing; broken light theme | high | Build CSS variable design system (`dark` & `light` + `system`) with flat surfaces, 1px borders, electric accent, Gym/Running domain colors, 4px spacing, 3 radii, and document at `/design-system` |
| Landing (`/`) | Floating pills overlap hero text/cards; duplicate `"PILLAR 02"`; `"Explore ..."` non-clickable; glow/Three.js clutter; round fake metrics; calorie contradiction | high | Rebuild Landing cleanly: slim top bar, 2-column hero with real product frame, 3 alternating feature rows, 3-step How It Works, FAQ accordion, privacy/terms footer |
| Dashboard (`/dashboard`) | Greeting emoji (`👋`); contradictory tags; 3-line button wrap at `768px`; missing weekly volume/distance deltas, consistency heatmap, goal rings, PR card, error/offline states | high | Rebuild Dashboard from design system with plain greeting, equal Workout/Run CTAs, weekly tiles + deltas, dual-color activity chart, heatmap, goal rings, PR card, recent feed with mini maps |
| Gym (`/gym`, `/gym/workout/:planId`) | Missing routines/templates CRUD, custom exercises, 150+ exercise catalog, sets table (`Previous`, `kg`, `Reps`, done), auto rest timer on check, PR badge, post-workout summary, exercise detail (`e1RM`), typo `"V-taper taper"` | high | Expand exercise dataset to 150+ real movements, add Routines/Templates, rebuild WorkoutMode with sets table, auto rest timer, Epley `e1RM` PR detection, crash-safe IndexedDB/localStorage autosave, summary & Save as Routine |
| Running (`/running`) | No `navigator.wakeLock` (`keep screen on`); no IndexedDB crash-safe autosave; gray blank map on init; no run type/goal, pace curve, elevation, or km splits table; GPS accuracy/speed filtering not surfaced with signal badge; emoji labels | high | Implement Wake Lock + `visibilitychange` re-acquire, IndexedDB autosave + resume prompt, GPS accuracy filter (`<=30m` & physical speed cap) + signal badge, MapLibre/Carto dark/light map, run type picker, large live readout, post-run splits + pace chart |
| Progress (`/progress`) | Missing `1Y`/`ALL` ranges, `e1RM` chart, muscle-group volume, PR timeline, running PBs (`1k`/`5k`/`10k`/longest) & pace trend, body weight/measurements chart, rule-based insights, CSV export button | high | Rebuild Progress with `7d/30d/90d/1y/all` ranges, Strength/Running/Body tabs, computed rule-based insights, and direct Blob CSV export |
| Profile (`/profile`) | **Security**: `exportDataUrl` passes JWT in URL query string; hardcoded `"Member since September 2026"` for new users; no dedicated confirmation input on account delete | high | Fetch exports via authenticated `Authorization: Bearer` `fetch()` -> Blob download (never JWT in URL); display actual `createdAt`; require typed confirmation before delete |
| Settings (`/settings`) | Light mode breaks styling; theme/unit preferences do not visibly or persistently apply across the app | high | Unify CSS theme variables (`dark`/`light`/`system`), wire `kg/lb` & `km/mi` units globally across Gym, Running, Progress, and persist cleanly |
| Privacy & Legal (`/privacy`, `/terms`) | Footer has no Privacy or Terms pages explaining geolocation handling | medium | Add `/privacy` and `/terms` public pages and link from Landing & Settings |
| Testing (`client/`) | Zero frontend unit tests or Playwright E2E tests | high | Add unit tests (Epley 1RM, volume, pace, Haversine filtering) and Playwright E2E suite for login, demo, workout, run, and responsive overflow |
