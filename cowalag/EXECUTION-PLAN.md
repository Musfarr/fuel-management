# Cowal Agriculture — Fuel Management System · Execution Plan

> Companion to `farm-fuel-management-requirements.md`. This document is the **build blueprint**: design system, information architecture, folder structure, feature-by-feature functionality, offline strategy, and the phased build sequence.
>
> **Stack decision (locked):** React 19 + Vite, `@supabase/supabase-js`, `react-router-dom` v7, **Bootstrap 5** (already installed) with a custom **Cowal brand theme layer** on top. Dexie.js to be added for the offline layer in Phase 5.

---

## 1. Guiding Principles

1. **Feel like the paper form, faster.** Farm staff already know the "Fuel Records" sheet. The logging screen mirrors its columns so there's near-zero retraining.
2. **Offline is a first-class citizen, not a bolt-on.** Every write goes through one data-access layer that works identically online or offline. This is the exact thing the Lovable build got wrong.
3. **The database enforces security, not the UI.** Multi-tenancy and roles are enforced by Supabase RLS. The frontend never decides who sees what — it just reflects what the API returns.
4. **Mobile-first, glove-friendly.** Big tap targets, minimal typing, dropdowns over free text, works one-handed on a phone in a ute.
5. **Ship the online MVP first, add offline once online read/write is proven.** (Requirements §9.)

---

## 2. Design System

### 2.1 Brand Foundation (from logo + cowalag.com)

The logo is a green + gold dual leaf on black, wordmark "COWAL AGRICULTURE" in white. Brand feel: earthy, premium, agricultural, confident.

**Color tokens** (define once in `src/styles/theme.css` as CSS variables + Bootstrap overrides):

| Token | Hex | Use |
|---|---|---|
| `--cowal-green` | `#6DA544` | Primary actions, active nav, "Fuel Out" accents, links |
| `--cowal-green-dark` | `#4E7D30` | Hover/pressed states, headings on light bg |
| `--cowal-gold` | `#C9A24B` | Secondary accent, "Fuel In" tag, highlights, charts |
| `--cowal-black` | `#141414` | Sidebar, top bar, footer, dark surfaces |
| `--cowal-charcoal` | `#20232A` | Dark surface panels, card headers on dark |
| `--cowal-bg` | `#F6F7F4` | App background (warm off-white, not pure white) |
| `--cowal-surface` | `#FFFFFF` | Cards, tables, forms |
| `--cowal-border` | `#E3E5DF` | Dividers, input borders |
| `--cowal-text` | `#23261F` | Body text |
| `--cowal-muted` | `#6B6F63` | Secondary text, labels |
| `--cowal-danger` | `#C0392B` | Delete, reconciliation discrepancy alerts |
| `--cowal-warn` | `#E08E0B` | Pending-sync, unresolved warnings |
| `--cowal-info` | `#2D7DA4` | Info toasts |

**Semantic mapping**
- Fuel **IN** (delivery) → gold badge/border.
- Fuel **OUT** (dispense) → green badge/border.
- **Pending sync** → warn (amber) dot/badge. **Synced** → green check. **Sync error** → danger.

### 2.2 Typography

- **Font:** `Inter` (via `@fontsource/inter` or Google Fonts link in `index.html`) with system-ui fallback. Headings slightly tighter tracking.
- **Scale:** h1 32px / h2 24px / h3 20px / body 16px / small 14px / table-dense 14px.
- Numbers (litres, meter readings) use **tabular-nums** so columns align.

### 2.3 Bootstrap Theme Layer

- Override Bootstrap SCSS/CSS variables to Cowal tokens: `--bs-primary` = green, `--bs-secondary` = gold, `--bs-body-bg`, `--bs-border-color`, `--bs-font-sans-serif`.
- Import order in `main.jsx`: `bootstrap/dist/css/bootstrap.min.css` → `src/styles/theme.css` (overrides) → `src/index.css`.
- Add `bootstrap` JS (or `bootstrap.bundle`) only where needed (modals, offcanvas, dropdowns, toasts). Prefer React-controlled state; use Bootstrap classes for styling, not its jQuery-era behaviors.
- Delete the Vite starter styling in `App.css`/`App.jsx` and starter assets (`react.svg`, `vite.svg`, `hero.png`) once the shell is built.

### 2.4 Core UI Components (build in `src/components/ui/`)

- `Button` (variants: primary/green, secondary/gold, outline, ghost, danger; sizes sm/md/lg).
- `Input`, `Select`, `DatePicker`, `NumberInput` (with unit suffix e.g. "L", "km/hr").
- `Card`, `PageHeader` (title + actions + breadcrumb).
- `DataTable` (sortable columns, sticky header, empty state, row actions, responsive → stacks to cards on mobile).
- `Badge` (in/out, role, sync-status), `StatCard` (KPI tiles for dashboard).
- `Modal`/`Drawer` (Bootstrap modal / offcanvas wrappers), `ConfirmDialog`.
- `Toast`/`ToastProvider` (success/error/info), `Spinner`, `EmptyState`, `ErrorState`.
- `SyncStatusPill` + `OfflineBanner` (global connectivity + queue count).

### 2.5 Layout & Responsiveness

- **Authenticated shell:** collapsible left sidebar (dark, `--cowal-black`, logo at top) + top bar (farm switcher for admins, connectivity pill, user menu). On mobile the sidebar becomes a bottom nav / offcanvas.
- **Breakpoints:** phone (≤576), tablet (577–992), desktop (>992). Logging + history must be flawless on phone; dashboards/reports optimize for tablet/desktop.
- **Density:** field-facing screens use large controls; office/report screens use dense tables.

### 2.6 Accessibility & Field UX

- Min 44px tap targets, WCAG AA contrast (green/gold checked against white/black).
- Every input has a visible label. Numeric inputs open numeric keypad (`inputMode="decimal"`).
- Autosave/queue on submit even with no signal; never lose an entry.

---

## 3. Information Architecture (Routes)

Using `react-router-dom` v7 with a protected-route wrapper (`RequireAuth`) and role guards (`RequireRole`).

```
/login                       Public — email/password (Supabase Auth)
/                            Redirect → /dashboard
/dashboard                   Role-aware overview (KPIs, recent entries, sync status)
/fuel/new                    Log a fuel transaction (the core screen)
/fuel                        Fuel transaction history (filter/search/export)
/fuel/:id                    View/edit a single transaction
/sites                       Fuel sites (tanks) list  [manager/admin]
/sites/:id                   Site detail + monthly summaries/reconciliation
/vehicles                    Vehicles/machines CRUD    [manager/admin]
/codes                       Activity codes CRUD       [manager/admin]
/contractors                 Contractors CRUD          [manager/admin]
/reports                     Reporting + CSV export    [manager/admin]
/reconciliation              Tank in/out/expected vs actual [manager/admin]
/admin/users                 User + farm assignment    [admin]
/admin/farms                 Farms list + onboarding   [admin]
/settings                    Profile, farm switcher, install PWA
*                            NotFound
```

**Role visibility**
- **Farm Staff:** `/dashboard`, `/fuel/new`, `/fuel` (own history), `/settings`.
- **Farm Manager:** all farm-scoped screens for their farm + reports/reconciliation + manage vehicles/codes/contractors/staff.
- **Admin/Office:** everything, cross-farm via farm switcher (or "All farms" aggregate on reports).

---

## 4. Folder Structure

```
src/
  main.jsx
  App.jsx                      # Router + providers
  supabaseClient.js            # (exists)
  styles/
    theme.css                  # Bootstrap var overrides + Cowal tokens
  lib/
    db.js                      # Dexie schema (Phase 5)
    dataAccess.js              # ONE gateway: online→Supabase, offline→Dexie queue
    sync.js                    # background sync engine (Phase 5)
    supabaseQueries.js         # typed query helpers per table
    format.js                  # litres/date/number formatters
    constants.js               # roles, sync statuses, code defaults
  context/
    AuthContext.jsx            # session, profile (role, farm_id), signIn/out
    FarmContext.jsx            # active farm (admin switcher)
    ConnectivityContext.jsx    # online status + pending queue count
  components/
    ui/                        # design-system primitives (§2.4)
    layout/                    # AppShell, Sidebar, TopBar, BottomNav, OfflineBanner
    guards/                    # RequireAuth, RequireRole
  features/
    auth/                      # LoginPage
    dashboard/                 # DashboardPage + widgets
    fuel/                      # FuelForm, FuelList, FuelDetail
    sites/                     # SiteList, SiteDetail, MonthlySummary
    vehicles/ codes/ contractors/
    reports/                   # ReportsPage, filters, exportCsv
    reconciliation/
    admin/                     # UsersPage, FarmsPage
    settings/
  hooks/                       # useTable, useDebounce, useOnlineStatus, useFarms...
  assets/                      # cowal logo (add), icons
```

---

## 5. Data Model → Supabase Mapping

Tables already created (requirements §7): `farms`, `profiles`, `fuel_sites`, `vehicles`, `activity_codes`, `contractors`, `fuel_transactions`, `monthly_site_summaries`. RLS enabled + farm-scoped + admin override; auto-profile-on-signup trigger in place.

**Frontend contract per table** (confirm exact column names against the live schema in Phase 0):

- `profiles`: `id (=auth uid)`, `farm_id`, `role` (`admin` | `manager` | `staff`), `full_name`.
- `fuel_sites`: `id`, `farm_id`, `name`.
- `vehicles`: `id`, `farm_id`, `name`, `type`.
- `activity_codes`: `id`, `farm_id`, `code`, `label`.
- `contractors`: `id`, `farm_id`, `name`.
- `fuel_transactions`: `id`, `farm_id`, `fuel_site_id`, `vehicle_id`, `date`, `direction`(in/out), `meter_start`, `meter_finish`, `total`, `fuel_in`, `signed_by_user_id`, `contractor_id`, `purpose`, `km_or_hours`, `activity_code_id`, `sync_status`, `offline_created_at`, `created_at`.
- `monthly_site_summaries`: `id`, `fuel_site_id`, `month`, `meter_start`, `meter_finish`, `fuel_used`, `fuel_transferred`, `fuel_in`.

**Derived fields:** `total = meter_finish - meter_start` computed client-side and validated; monthly summary reconciliation computed from transactions but stored as the "official" record.

---

## 6. Auth, Roles & Multi-Tenancy (Frontend Behavior)

1. `AuthContext` loads the Supabase session on boot, subscribes to `onAuthStateChange`, and fetches the user's `profiles` row (role + farm_id).
2. `RequireAuth` redirects unauthenticated users to `/login`; `RequireRole` gates manager/admin routes.
3. **Farm scoping:** for staff/manager, RLS auto-limits every query to their `farm_id` — the UI just reads back what it's allowed. For **admin**, `FarmContext` holds an "active farm" (or "All"); admin queries pass an explicit `farm_id` filter (or none for cross-farm reports).
4. New records always stamp `farm_id` = active farm and `signed_by_user_id` = current user.
5. First admin bootstrap: manually set `role`/`farm_id` on the admin profile row (per requirements §7); afterward `/admin/users` manages assignments.

---

## 7. Feature Build — Functionality Detail

### 7.1 Login (`/login`)
Cowal-branded split screen (logo + tagline on dark, form on light). Email/password via `supabase.auth.signInWithPassword`. Error states, loading, "remember me" (Supabase persists session by default). Optional magic-link toggle later.

### 7.2 Dashboard (`/dashboard`)
Role-aware KPI tiles: today's/this-month's fuel out (L), fuel in (L), pending-sync count, active sites. Recent transactions table (last 10). Manager/admin also see per-site quick reconciliation status. Connectivity/sync banner pinned.

### 7.3 Fuel Logging (`/fuel/new`) — **the core screen**
Mirror the paper form columns. Fields:
- Date (defaults today), Direction toggle (**In** gold / **Out** green).
- Fuel Site (dropdown), Vehicle (dropdown, searchable), Contractor (optional).
- Meter Start / Meter Finish → auto-calc **Total** (read-only, editable override with confirm).
- Fuel In quantity (shown when Direction = In).
- KM/HR, Purpose (free text), Activity Code (dropdown from `activity_codes`).
- "Signed by" = current user (auto, display only).

Behavior: submit writes through `dataAccess.saveFuelTransaction()` → online inserts to Supabase; offline queues in Dexie with `sync_status='pending'`. Success toast + option "Save & add another" (keeps site/date for rapid entry). Inline validation (finish ≥ start, required dropdowns). Large controls, numeric keypads.

### 7.4 Fuel History (`/fuel`, `/fuel/:id`)
Filterable table: date range, site, vehicle, code, direction, staff (manager/admin). Sync-status column with pill. Staff see only their own entries; managers/admin see the farm. Row → detail/edit (edit allowed per role + before/after sync rules). CSV export of current filter.

### 7.5 Reference Data (manager/admin)
CRUD tables for **Vehicles**, **Activity Codes** (seeded with the fixed list: 1 R&M, 2 Levelling, 3 Mungbeans, 4 Chickpeas, 5 Wheat, 7 Cotton, 8 Utes, 9 Fallow, 10 Pumps — editable per farm), **Contractors**, **Fuel Sites**. Simple modal-based create/edit + soft delete.

### 7.6 Monthly Summaries & Reconciliation (`/sites/:id`, `/reconciliation`)
Per site/month: meter start/finish, fuel used, fuel transferred, fuel in. Reconciliation view compares **expected remaining (start + in − out − transferred)** vs recorded; flags discrepancies in danger color to catch loss/theft.

### 7.7 Reports (`/reports`)
Grouped fuel usage by vehicle / activity code / staff / date range. Summary tables + simple bar charts (lightweight lib, e.g. Recharts, added only if needed). **CSV/Excel export** for every report (client-side CSV generation).

### 7.8 Admin (`/admin/users`, `/admin/farms`)
Invite/create users, assign role + farm. List farms, onboard farm #11+ (just create a `farms` row; no re-architecture). Cross-farm reporting toggle.

### 7.9 Settings (`/settings`)
Profile edit, farm switcher (admin), theme is fixed brand, **"Install app" (PWA)** prompt, sign out, offline queue viewer (pending entries list with manual "retry sync").

---

## 8. Offline Layer (Phase 5 — after online flow proven)

- **Dexie DB** (`lib/db.js`): tables `pending_transactions` (queued writes with temp ids + `sync_status`), plus **cached reference data** (sites, vehicles, codes, contractors) so the logging form's dropdowns populate with no signal.
- **Single gateway** (`lib/dataAccess.js`): all reads/writes go through here. Reads try cache-then-network (or network-then-cache); writes go to Supabase when online, else enqueue in Dexie.
- **Sync engine** (`lib/sync.js`): listens to `navigator.onLine` + `online` event + a periodic timer. On reconnect, replays the queue oldest-first, marks each `synced`, updates temp→real ids, surfaces failures. Idempotency via a client-generated UUID per entry to prevent double-insert.
- **Conflict policy (MVP):** fuel entries are append-only inserts (rarely edited concurrently), so last-write-wins with a UUID guard is sufficient. Document edge cases; richer conflict UI is a phase-2 item.
- **PWA:** add `vite-plugin-pwa` — service worker precaches the app shell (JS/CSS/HTML) so the app *loads* offline; Dexie handles the *data*. Manifest with Cowal icons, name, theme color (`--cowal-green`), installable on phones/tablets.
- **UI:** global `OfflineBanner` + `SyncStatusPill` (online / offline / N pending / syncing / error). Per-row sync badges in history.

---

## 9. Build Sequence (Phased Milestones)

**Phase 0 — Foundation (½ day)**
- Verify live schema column names + RLS by test queries. Remove Vite starter code/assets. Add Cowal logo. Set up `theme.css` (Bootstrap overrides + tokens), fonts, `AuthContext`, router, `AppShell` (sidebar/topbar), `RequireAuth`/`RequireRole`, toast/spinner primitives.

**Phase 1 — Auth + Shell (½ day)**
- Login page, session bootstrap, protected routing, role-aware nav, sign out, profile load.

**Phase 2 — Core Logging (1–1.5 days)**
- `FuelForm` (online only) with all fields + auto-calc + validation + reference dropdowns. `FuelList` + `FuelDetail`. This is the highest-value slice — get it solid online first.

**Phase 3 — Reference Data (1 day)**
- Vehicles, Activity Codes (seeded), Contractors, Fuel Sites CRUD. Farm scoping verified.

**Phase 4 — Dashboard, Reports, Reconciliation (1–1.5 days)**
- KPI dashboard, filterable reports + CSV export, monthly summaries + reconciliation, admin users/farms.

**Phase 5 — Offline + PWA (1.5–2 days)**
- Dexie schema, `dataAccess` gateway refactor (route all writes through it), sync engine, cached dropdowns, `vite-plugin-pwa`, offline UI/banners. Field-test airplane-mode → reconnect.

**Phase 6 — Polish & Deploy (½ day)**
- Empty/error/loading states, responsive QA on phone, accessibility pass, Netlify/Vercel deploy, env vars set, PWA install verified on a real device.

---

## 10. Dependencies to Add

- `dexie` (offline store) — Phase 5.
- `vite-plugin-pwa` (service worker + manifest) — Phase 5.
- `recharts` (dashboard/report charts) — Phase 4, only if charts are wanted.
- `date-fns` (date handling/formatting) — Phase 2.
- Keep: `bootstrap`, `react-router-dom`, `@supabase/supabase-js`. `axios` likely unused (Supabase client covers HTTP) — remove later if so.

---

## 11. Environment & Deploy

- `.env` (git-ignored) holds `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (already wired in `supabaseClient.js`). Note: `.env` currently lives at `e:\cowal\.env` (repo root parent) — confirm Vite loads it; may need to move into `e:\cowal\cowalag\.env`.
- Static host: **Netlify or Vercel** (free tier). Set env vars in host dashboard. Enable SPA fallback (all routes → `index.html`).
- Supabase already hosted (Sydney region). No server to run.

---

## 12. Definition of Done (MVP)

- Staff can log fuel in/out on a phone **with no signal**; entries queue and **auto-sync** on reconnect.
- Each farm's data is isolated (RLS-verified) with working admin cross-farm view.
- Manager/admin can manage reference data, view reports, export CSV, and run tank reconciliation.
- App is installable as a PWA and loads offline.
- Deployed and verified on a real device.
