# Juno Digital website: working notes for Claude

Read this before adding a feature or tweaking anything. It reflects the code as of 2026-12-04
(commit `fce8bdf`). If you change something described here, update this file in the same change.

> `CODEBASE_GUIDE.md` is an older guide and is **out of date**: it describes a green palette, a
> `darkThemeLogo.png`, dark-mode only, and misses Careers and the light/dark toggle. Trust this file
> and the code over it.

## What the site is

A marketing site for **Juno Digital Services Pvt Ltd**, a digital growth partner for restaurants in
non-metro Maharashtra and central India (Nagpur, Pune, Raipur, Yavatmal, Amravati, Wardha). `/` is
a stack of sections that you move between with `#anchor` links. On the `feature/analytics-dashboard`
branch, `/merchant` and `/admin` are login portals (see "Portals" below). It has no backend, no API
calls and no analytics.

- Live at **https://junodigital.in** (custom domain via `public/CNAME`). The `homepage` field in
  `package.json` (github.io/junoDigital) is stale and unused. `vite.config.ts` uses `base: '/'`.
- Contact: phone `9967621552`, email `ashitreyan@junodigital.in`. These are hard-coded in
  Navigation, Contact, Footer and Careers. Change them everywhere at once.

## Stack

React 19 + TypeScript 5 (strict, `noUnusedLocals`/`noUnusedParameters`, so unused imports break the
build) · Vite 7 · MUI 7 with Emotion for all styling · React Router 7 (`BrowserRouter` wraps the app in
`main.tsx`, but no `<Routes>` exist) · Tailwind 4 is installed via PostCSS, but no component uses Tailwind classes.

Commands: `npm run dev` (http://localhost:5173) · `npm run build` (`tsc && vite build`, the real
correctness check, since there are **no tests**) · `npx tsc --noEmit` for a fast type check.

## Architecture

- `src/main.tsx`: mounts `<App>` in `StrictMode` + `BrowserRouter`.
- `src/App.tsx`: Emotion cache → `ColorModeProvider` → `CssBaseline` → `<Routes>`:
  `/` → `LandingPage`, `/merchant` and `/admin` → `LoginPage`, `/merchant/dashboard` →
  `RequireAuth` + `PortalDashboard`, `/admin/merchants` and `/admin/logos` → `RequireAuth` +
  `AdminLayout`, other `/admin/*` → `/admin/merchants`, and `*` → redirect to `/`. Portal pages are
  `React.lazy`, so marketing-site visitors never download them.
- `src/LandingPage.tsx`: the marketing sections in order. Navigation, Hero and CaseStudies load
  eagerly. Everything else uses `React.lazy` inside one `Suspense`.
- `src/ThemeContext.tsx`: `ColorModeProvider` + `useColorMode()` hook. Dark/light mode is stored
  in `localStorage['juno-theme-mode']` (default `dark`) and mirrored to `<html data-theme>`. It adds
  `body.theme-switching` for 400ms so colours animate only during a switch.
- `src/theme.ts`: `getTheme(mode)`. **Palette is gold/amber**: primary `#FFB800` dark / `#D97706` light.
  Backgrounds are `#000`/`#111827` dark and `#FAFAFA`/`#FFF` light. It also adds custom tokens on
  `theme.custom`: `surface.{glass,glassLight,card,cardAlt,input}`, `border.{subtle,default,strong}`,
  `gradient.{sectionA,sectionB}`, `shadow.{card,cardHover,elevated}`, `overlay.imageOpacity`.
  Fonts: Space Grotesk (h1–h3), Poppins (everything else), loaded from Google Fonts in `index.html`.
  Overrides: pill `MuiButton`, glass `MuiCard` that lifts on hover, glass `MuiTextField`.
- `src/index.css`: global reset, scrollbar, focus ring, keyframes (`fadeIn*`, `scaleIn`, `float`,
  `pulse`) and their `.animate-*` / `.delay-*` classes, plus `.gradient-text`.
- `src/custom.d.ts`: image module declarations. Logo: `src/junoLogo.jpg`. Client logos:
  `src/assets/client-logos/`.

## Sections (render order) and anchors

| # | Component | Anchor | Notes |
|---|-----------|--------|-------|
| – | `Navigation` | – | Top call bar ("Get in touch today!" + tel link), sticky header that turns glassy once `scrollY > 50`, theme toggle, right-side mobile `Drawer`. Holds the nav item array. |
| 1 | `HeroSection` | – | Headline + CTAs → `#contact`, `#services` |
| 2 | `CaseStudiesSection` | `#customer-testimonials` | Merchant testimonials (brand tabs + paginated carousel), `metricHighlights`, client logo wall. All data arrays sit at the top of the file. |
| 3 | `DifferenceSection` | `#difference` | Inline SVG Maharashtra map |
| 4 | `ProblemSection` | `#problem` | |
| 5 | `ServicesSection` | `#services` | 5 services, SVG journey line |
| 6 | `OperatingModelSection` | `#operating-model` | Understand → Build → Launch → Optimise → Grow |
| 7 | `WhyJunoSection` | `#why-juno` | SVG triangle layout (recently fixed for mobile and types) |
| 8 | `PackagesSection` | `#packages` | Largest file (~1150 lines): 3 packages + comparison table |
| 9 | `WhoWeWorkWithSection` | `#who-we-work-with` | |
| 10 | `AboutSection` | `#about` | |
| 11 | `CareersSection` | `#careers` | `roles` array. Apply opens Gmail compose (with `mailto:` fallback) to `APPLY_EMAIL` |
| 12 | `ContactSection` | `#contact` | Form (name, email, inquiry type, message) |
| 13 | `Footer` | – | Its own copy of the nav link array |

The nav links live in **two places** (`Navigation.tsx` ~L107 and `Footer.tsx` ~L36). Keep them in sync.

**Unused files**, not imported anywhere (check before editing; you probably want a different file):
`FeaturesSection.tsx`, `PricingSection.tsx`, `TestimonialsSection.tsx`, root `App.junodigital.tsx`,
`junoDarkMode.html`, plus Python and `.docx`/`.pdf` planning files at the repo root.

## Conventions used in the code

- Each section defines its styled pieces at the top with `styled()` from `@mui/material/styles`
  (e.g. `SectionContainer = styled(Box)`), then has one default-exported component.
- Colours come from `theme.palette.*` and `theme.custom.*` so both modes work. Some older sections
  still hard-code `#FFB800` or rgba values. When touching those, prefer theme tokens.
- Content (testimonials, roles, packages, services) is stored in constant arrays in the component
  file, not in a data layer.
- MUI 7 Grid: use `size={{ xs: 12, md: 6 }}`, not `item`/`xs=` props.
- Responsive changes use `theme.breakpoints.down('md')` / `sx` breakpoint objects. Recent commits
  put a lot of work into mobile layout, so check narrow widths after any layout change.
- Commit messages: one plain-English sentence describing the visible effect.

## Deployment

- `.github/workflows/deploy.yml`: on push to `main`, runs `npm ci` → `npm run build` → GitHub Pages.
  Pushing to `main` **publishes the live site**. Do feature work on branches.
- ⚠️ The workflow uses **Node 18**, but Vite 7 needs Node 20.19+. If CI fails, check this first
  (locally Node is v22).
- ⚠️ `npm run deploy` runs `git add . && git commit && git push origin main`, so it commits
  everything in the working tree. Don't run it.
- `dist/` is not in `.gitignore`. Avoid committing build output by accident.
- GitHub Pages has no SPA routing. The `spaFallback` plugin in `vite.config.ts` emits `dist/404.html`
  as a copy of `index.html`, so direct visits to `/merchant` etc. load the app (Pages serves them
  with HTTP status 404, which is harmless and keeps them out of search results).
- Running `npm run build` locally rewrites the tracked `dist/` files. Restore them with
  `git checkout -- dist && git clean -fdq dist` unless you mean to commit a build.

## Known issues (found in review, not yet fixed)

- `WhoWeWorkWithSection.tsx` (~L616) links to `#case-studies`, but no section has that id
  (the testimonials section is `#customer-testimonials`).
- The Contact form doesn't send anything: `handleSubmit` only `console.log`s, shows a success
  Snackbar and clears the form. Submissions are lost.
- `index.html` sets no-cache meta tags, which hurts repeat-visit performance.

## Portals: merchant and admin (`src/portal/`)

Merchants use `<site>/merchant`, Juno staff use `<site>/admin`. Each opens on a login page. After
sign-in the user lands on `/<portal>/dashboard`, which is a **placeholder** until the dashboards are designed.

- `auth.ts`: **mock** auth, all in the browser, so it protects nothing. Admin login is hard-coded
  (`admin`/`admin234`). Merchant logins come from the admin-managed merchant list
  (`src/data/merchants.ts`; seed keeps `merchant`/`merchant234`). A suspended merchant gets a
  `suspended` result only after the right password, and an existing merchant session ends as soon as that
  merchant is removed or suspended. Each portal accepts only its own credentials. The session is stored
  per portal under `juno-portal-session:<portal>`: sessionStorage by default, localStorage when "Keep me
  signed in" is ticked. Keep the `signIn`/`getSession`/`signOut` signatures when swapping in a real
  backend, so the pages don't change.
- `portalConfig.ts`: everything specific to a portal (label, icon, headline, description, the 3
  highlights, paths) plus `SUPPORT_PHONE`/`SUPPORT_EMAIL`. Add a portal here, not with `if` branches in pages.
- `PortalChrome.tsx`: shared pieces: `usePageMeta` (tab title + `noindex`), `RequireAuth`,
  `ThemeToggle`, `BrandMark`, `PortalBadge`, `GoldButton`.
- `LoginPage.tsx`: split layout. On `md`+ a brand panel sits on the left and the form on the right.
  Below `md` the brand panel is hidden and a compact logo + badge sits above the form. UX behaviour to
  preserve: field-level "Enter your …" errors; a generic error for wrong credentials (never says which
  field was wrong); the password is cleared and refocused after a failure; show/hide password; Caps Lock
  warning; "Forgot password?" expands support contacts; loading state disables the form;
  `autoComplete` username/current-password; an already signed-in visitor skips to the dashboard.
  Demo credentials are printed under the form only when `import.meta.env.DEV`.
- `PortalDashboard.tsx`: merchant placeholder with header (brand, badge, "Signed in as", theme toggle,
  Sign out). Replace its body when the merchant dashboard is designed.
- `admin/`: the **Admin Console**, where admin sign-in lands (`/admin/merchants`). `AdminLayout` is a
  side-menu shell (`<Outlet />`), and `AdminUI` holds shared bits (`formatDate`, small-screen hook, etc.).
  - `MerchantsPage` + `MerchantDialog`: list, add, edit, suspend and remove merchant logins. Validation
    lives in `validateMerchant` (unique lowercase username, password ≥ 8 chars, optional email/phone).
  - `LogosPage`: manage the landing page's client-logo wall. Uploads (PNG/JPG/WebP/SVG/GIF, ≤ 5 MB) are
    converted to a 280×240 PNG data URL (`src/data/logoImage.ts`) before they are saved.

### Browser-local data (`src/data/`)

- `localStore.ts`: `createLocalStore(key, seed)`, a localStorage-backed store with a
  `useSyncExternalStore` hook that also syncs across tabs. **This stands in for a backend.** Admin edits
  live only in that browser: visitors to junodigital.in, and other devices, still see the seed.
- `merchants.ts` (`juno-merchants:v1`): merchant records, with passwords in **plain text** (mock).
- `clientLogos.ts` (`juno-client-logos:v1`): the order of the logo wall. Bundled logos are stored by key
  (`BUILT_IN_LOGOS`), so they survive rebuilds; uploads are stored as data URLs. `CaseStudiesSection` reads
  `useClientLogos()`.

Verified in headless Chrome (desktop 1440 / mobile 390, dark and light): guard redirects, validation,
wrong password, admin credentials rejected on merchant, login → dashboard, sign out.

## Active work: Analytics Dashboard (`feature/analytics-dashboard` branch)

Branched from `main` at `fce8bdf`. Done: the portal logins and the Admin Console (merchants + client
logos). The Admin Console has not been checked in a
browser yet. Next: design the merchant dashboard (and any admin analytics) with the user. Constraints:
- The site is static (GitHub Pages) with no backend or database, so dashboard data must come from a
  third-party analytics service (e.g. GA4 / Plausible / Clarity), a hosted backend, or mock data.
- Real merchant or admin data needs real server-side auth first (see `auth.ts` warning).
- Nothing on the site is tracked today: no analytics script, and contact submissions are dropped.
