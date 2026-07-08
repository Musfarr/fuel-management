# Farm Fuel Management System — Requirements & Technical Specification

## 1. Project Summary

A web-based fuel tracking system for a multi-farm agricultural operation. The system replaces a paper-based fuel log and must work fully offline in the field (no phone signal, no wifi) and sync automatically once connectivity returns. An earlier attempt built in Lovable failed specifically on the offline requirement — that failure point is the core technical risk this spec is designed to solve.

**Budget:** $5,000 USD
**Client scale:** 20 farm staff + 5 office staff currently, expanding to 10 additional farms of similar scale (each farm run as a separate, isolated instance of data)

---

## 2. Functional Requirements

### 2.1 Fuel Transaction Logging
Each fuel entry must capture:
- Date of transaction
- Direction: fuel **in** (delivery to tank) or fuel **out** (dispensed to equipment)
- Source (e.g. workshop diesel tank — supports multiple tanks per farm)
- Destination (e.g. "Ute #1", specific vehicle/machine ID)
- Vehicle/machine hours or kilometers at time of fill
- Activity or crop the fuel is being used for (crop fuel attribution)
- Who took the fuel (linked to a staff user, not free text)
- Total fuel quantity dispensed
- Meter start reading and meter stop reading (tank meter or pump meter)

### 2.2 Offline-First Operation (Critical Requirement)
- Full data entry must work with **zero connectivity** — no wifi, no cell signal
- All entries queue locally on the device
- When the device regains signal or wifi, data syncs automatically to the central server without user intervention
- Office staff need a web dashboard to view synced data once it's back online
- This must work in a browser (not necessarily an app store app) per the client's stated preference against a fob/keycard hardware setup

### 2.3 Multi-Farm / Multi-Tenancy
- Each farm's data must be **fully separate** from every other farm's data
- Ability to onboard up to 10 additional farms without re-architecting
- Central office likely needs cross-farm visibility (reporting across all farms), while farm-level staff only see their own farm

### 2.4 Access Levels / Roles
At minimum:
- **Admin/Office** — full visibility across all farms, user management, reporting, tank setup
- **Farm Manager** — full visibility for their farm only, can manage their farm's staff and equipment list
- **Farm Staff** — can log fuel transactions, view their own history, limited/no access to reports or settings

### 2.5 Reporting
- Fuel usage by vehicle/machine, by crop/activity, by staff member, by date range
- Tank reconciliation (fuel in vs. fuel out vs. expected remaining volume) to catch discrepancies/theft
- Exportable data (CSV/Excel at minimum)

---

## 3. Why the Previous (Lovable) Build Failed

Lovable-style rapid-build platforms generate a standard client-server web app — every action goes straight to the backend over an API call. There is no offline data layer by default. That's precisely the piece missing here, and it isn't a settings toggle — it requires deliberate architecture:

- A local database *inside the browser* that persists data with no network
- A background sync process that reconciles local writes with the server later
- Conflict resolution logic for when multiple staff sync overlapping edits

This is why "we need it to work offline" is not a small addendum — it changes the shape of the entire application.

---

## 4. Recommended Tech Stack

Given the MERN preference, here is a stack that satisfies both the offline requirement and the budget:

| Layer | Technology | Why |
|---|---|---|
| Frontend | **React** (built with **Vite**) + **PWA (Progressive Web App)** | Vite over Create React App (deprecated) for faster builds/dev experience; installable on phones/tablets from the browser, no app store needed |
| PWA tooling | **vite-plugin-pwa** | Generates the service worker and app manifest so the app itself (JS/CSS/HTML) loads with zero connection. Note: this only caches the app shell — it does not make the *data* offline-capable, that's the job of the local storage/sync layer below |
| Local/offline storage | **IndexedDB** (via a wrapper like Dexie.js) | Native browser database; stores fuel entries when there's no connection |
| Sync layer | Custom sync queue built with **Dexie** (queue local writes, push to Supabase when `navigator.onLine` is true) | Since Supabase has no built-in offline replication, this small piece of custom logic is written once in the React app and reused across every form |
| Backend | **Supabase** (managed Postgres + Auth + auto-generated API) | Fully managed — no server to provision, patch, or monitor. Free tier likely covers the MVP; predictable ~$25/month after that. Removes an entire category of ongoing ops work that a $5k budget can't really absorb |
| Database | **Postgres** (via Supabase) | Included with Supabase, no separate database to manage |
| Auth | **Supabase Auth** (email/password or magic link) | Built-in, no custom auth code to write |
| Multi-tenancy & access levels | **Row Level Security (RLS) policies** in Postgres | Farm-level data isolation and role-based access enforced directly at the database layer — e.g. a user can only read/write rows where `farmId` matches their profile, unless role = admin. This is the core mechanism satisfying the "each farm is fully separate" requirement |
| Hosting | Supabase (backend, fully managed) + any static host for the React build (Vercel/Netlify, generous free tiers) | No server rental, no ops overhead — both sides are managed services |

### Why Supabase over a custom Node/Express + MongoDB backend

A hand-built Node/Express backend requires renting compute (Render/Railway/DigitalOcean), a separate managed database (MongoDB Atlas), and ongoing responsibility for uptime, restarts, and security patching — real ongoing cost and work that a $5,000 budget and small team can't easily sustain. Supabase collapses auth, database, API, and access-control policy into one managed service, which is the more realistic fit here.

**The one thing Supabase doesn't give you for free is offline sync** — there's no built-in replication like PouchDB/CouchDB has. That piece still has to be hand-built: Dexie/IndexedDB queues entries locally when offline, and a small custom sync function pushes them to Supabase once connectivity returns. This is a contained, one-time piece of code, not an ongoing management burden — which is the right tradeoff given the constraint is cost-and-effort of *running* the backend, not just building it.

---

## 5. Multi-Tenancy Approach

Rather than a separate database per farm (harder to maintain across 11 farms), use a **single database with a `farmId` field** on every record, enforced via **Supabase Row Level Security (RLS) policies** at the database layer rather than in application code:
- Every query is automatically scoped to the logged-in user's `farmId` (except office/admin roles) — enforced by Postgres itself, not by trusting the frontend or hand-written middleware
- Adding farm #11 later is just adding a new `farmId` — no re-architecture
- Keeps hosting costs and maintenance overhead low as farms are added, since there's no additional infrastructure per farm

---

## 6. Data Model (Core Entities)

The client provided their actual paper form (Cowal Agriculture "Fuel Records" sheet), which confirms and refines the structure below. The digital version should mirror this layout closely — it's what farm staff already know how to fill in, so the app should feel like a faster version of the same sheet, not a redesign.

### 6.1 Paper Form Breakdown

**Header (per Fuel Site, per Month) — this is the tank/site reconciliation block:**
- Fuel Site (e.g. "Lab HLP #1" — this is the tank/depot identifier)
- Month
- Meter Start (tank meter reading at start of month)
- Meter Finish (tank meter reading at end of month)
- Fuel Used (calculated: Finish − Start, adjusted for transfers)
- Fuel Transferred (fuel moved between tanks/sites)
- Fuel In (fuel delivered into this tank during the month)

**Line items (per transaction row):**
- Date
- Vehicle (e.g. "Red Ranger", "Heifer #3", "Mower", "Pump")
- Start (meter/odometer reading before this fill)
- Finish (meter/odometer reading after this fill)
- Total (fuel used this transaction — Finish minus Start)
- Fuel In (if this row is a delivery into the tank rather than a dispense out)
- Sign (signature/initials of the staff member who took the fuel — this is "who took the fuel")
- Contractor (if a contractor's vehicle/equipment was fuelled, not a staff member's)
- Purpose (free-text description of the activity — e.g. "Spraying", "Central house", "Nyang mower")
- KM/HR (kilometers or hours — separate from meter start/finish, used for machinery service intervals)
- Code — a numbered category the activity/crop falls under, using a fixed lookup list

**Code lookup (fixed reference list, farm-configurable):**
1 = R&M (Repairs & Maintenance), 2 = Levelling, 3 = Mungbeans, 4 = Chickpeas, 5 = Wheat, 6 = (blank/unused), 7 = Cotton, 8 = Utes, 9 = Fallow, 10 = Pumps

This is effectively the "crop/activity attribution" field from the original requirements — it should be a dropdown tied to a `Code` reference table per farm (farms may want to customize codes 6 and beyond, or add crops).

### 6.2 Revised Data Model

- **Farm** — id, name
- **FuelSite** — id, farmId, name (e.g. "Lab HLP #1"), this represents a tank/depot
- **MonthlySiteSummary** — id, fuelSiteId, month, meterStart, meterFinish, fuelUsed (calculated), fuelTransferred, fuelIn — auto-derived from line items where possible, but kept as its own record since the paper form treats it as the "official" monthly reconciliation
- **Vehicle/Machine** — id, farmId, name, type (ute, mower, pump, header, etc.)
- **ActivityCode** — id, farmId, code (number), label (e.g. "Mungbeans") — configurable per farm so codes can differ farm to farm
- **User** — id, farmId (or "all" for admin), name, role
- **Contractor** — id, farmId, name (for cases where fuel is taken by an external contractor rather than staff)
- **FuelTransaction** — id, farmId, fuelSiteId, vehicleId, date, meterStart, meterFinish, total (calculated), fuelIn (boolean or quantity — whether this row is a delivery vs. a dispense), signedByUserId, contractorId (nullable), purpose (free text), kmOrHours, activityCodeId, syncStatus, offlineCreatedAt

The `syncStatus` and `offlineCreatedAt` fields are what let the sync layer know which records were created offline and haven't reached the server yet.

**Note on "Sign":** on the paper form this is a literal handwritten signature. In the digital version this should simply be "logged in as" — the authenticated user submitting the entry — rather than requiring an actual e-signature, unless the client specifically wants signature capture for audit purposes (worth confirming, since it'd add scope).

---

## 7. Setup Status (as of this writing)

The Supabase backend is created and ready to build against:
- Project created (Musfarr's Project, ap-southeast-2 / Sydney region)
- Core tables created: `farms`, `profiles`, `fuel_sites`, `vehicles`, `activity_codes`, `contractors`, `fuel_transactions`, `monthly_site_summaries`
- Auto-profile-on-signup trigger in place (new auth users automatically get a matching `profiles` row)
- Row Level Security enabled on all tables, with farm-scoped policies enforcing that each farm's data stays isolated, and admin override access
- Publishable API key and Project URL retrieved and wired into the React app via `@supabase/supabase-js`

**No separate API layer needs to be built.** Supabase auto-generates a REST API over every table created above — the React app calls the Supabase client library directly (`supabase.from('fuel_transactions').select()`, `.insert()`, etc.) rather than hitting hand-written endpoints. RLS policies enforce access control on these calls automatically at the database layer.

**Remaining before this is a working app:**
- Build the React UI (forms, tables, dashboards) against the live tables
- Manually assign `farm_id` and `role` to the first admin user's profile row for testing
- Add the offline layer (Dexie/IndexedDB queue + sync logic) once the online read/write flow is confirmed working — see sections 8–9 below

---

## 8. How the Pieces Fit Together (Architecture Summary)

There are exactly two systems in this project — not three or four:

**1. One React app (built with Vite)** — runs in the browser/PWA on each user's device. Contains:
- UI (forms, tables, dashboards)
- Supabase client library (`@supabase/supabase-js`) — used when online, for direct reads/writes to the backend
- Dexie (IndexedDB wrapper) — used when offline, to queue fuel entries locally on the device
- Custom sync logic — detects connectivity, pushes queued local entries to Supabase once back online

**2. One Supabase project (managed cloud backend)** — contains:
- Postgres database (all tables: farms, fuel_transactions, vehicles, etc.)
- Auth (login/sessions)
- Row Level Security (RLS) policies — enforce farm-level data isolation and role-based access directly at the database layer

IndexedDB is not a separate backend and isn't deployed anywhere — it's a database built into the browser itself, used only as a temporary local holding pen for data created offline until it can reach Supabase.

## 9. Build Sequence — Supabase Schema First, Then Frontend Against It

A common mistake is building the entire frontend first and adding the backend afterward — this leaves the frontend built against guessed data shapes instead of real ones, and means rework later. The Supabase schema and auth should be set up early, with the React app built against it from the start:

1. **Create the Supabase project** — instant, no server setup required
2. **Create the core tables** — farms, fuel_sites, vehicles, activity_codes, profiles, contractors, fuel_transactions, monthly_site_summaries (via Supabase's table editor or SQL)
3. **Enable Auth** (email/password or magic link) — Supabase auto-creates an `auth.users` table; create a linked `profiles` table storing `role` and `farmId` per user
4. **Write Row Level Security (RLS) policies** — this is where farm-level data isolation and role-based access actually get enforced, e.g. "a user can only read/write rows where farmId matches their own profile, unless role = admin"
5. **Connect React to Supabase** — install `@supabase/supabase-js`, point it at the project URL and public API key
6. **Build the React app against the real schema and auth** — forms, tables, dashboards all talk to real Supabase tables from the start, not placeholder data
7. **Add the offline layer last** — Dexie/IndexedDB queue and sync logic only make sense once the "online" read/write flow to Supabase is already working, since the sync logic needs real Supabase calls to replay against once connectivity returns

## 10. Scope Note on Budget

$5,000 is a tight but workable budget for an MVP that covers: fuel logging, offline sync, multi-farm structure, and basic role-based access — provided scope stays disciplined (e.g., reporting kept simple in v1, advanced analytics/dashboards as a later phase). Expanding to 10 more farms and richer reporting is realistically a phase 2 budget conversation once the offline-sync core is proven on the first farm.
