# BizFlow — Product UX Strategy

**Positioning:** *"Your business deserves better than spreadsheets."*  
**Supporting Promise:** *"Manage customers, service jobs, payments and your team from one organized workspace."*  
**Tagline:** *"Every job accounted for. Every rupee tracked. Every customer connected."*

---

## 1. Existing Application Audit (Ground Truth)

### 1.1 Implemented & Verified Application Routes (27 App Routes + 2 API Routes)
- **Root (`/`)**: Currently redirects immediately to `/dashboard` (`src/app/page.tsx`) — **no public marketing homepage exists yet**.
- **Authentication (`src/app/(auth)/`)**:
  - `/login`, `/register`, `/forgot-password`, `/reset-password`, `/onboarding`, `/auth/callback` (Supabase Auth PKCE).
- **Protected Application (`src/app/(dashboard)/`)**:
  - `/dashboard` — 8 KPI cards, active jobs by status chart, Early Warnings summary, recent activity, technician operations, 30-day warranty expiry, AMC reminders.
  - `/work-orders` — Search, status/technician filter, paginated table (`pageSize=10`).
  - `/work-orders/new` — Create work order (template, work mode, customer, technician, asset, site, agreed amount, dates).
  - `/work-orders/[id]` — Unified hub: job summary, 5 money cards, status/approval/acknowledgement controls, embedded payment ledger + form, embedded job cost table + form, embedded evidence list + upload form, and recent Job Passport notes.
  - `/work-orders/[id]/edit` — Edit work order details.
  - `/work-orders/[id]/passport` — Full chronological append-only `WorkOrderEvent` timeline with inline `CORRECTION` creation.
  - `/work-orders/[id]/receipt` — Printable customer service & payment receipt (`@media print`).
  - `/customers`, `/customers/new`, `/customers/[id]`, `/customers/[id]/edit` — Customer directory, city/query filter, profile with assets, jobs, and payment history.
  - `/money-guard` — Technician cash reconciliation table, collection by payment method, overpaid jobs review.
  - `/money-guard/ledger` — Full filterable payment ledger with inline non-destructive voiding.
  - `/money-guard/settlements` — Cash handover form and historical `CashSettlement` audit log.
  - `/early-warnings` — Open and resolved operational alerts with mandatory resolution notes.
  - `/voice-desk` — Deterministic EN/HI/MR transcript draft extraction with mandatory human confirmation before work order creation.
  - `/staff` — Staff directory with inline create, edit, and active/inactive toggle.
  - `/reports` — Collections breakdown (by method, technician, customer, job, date) + revenue vs. direct costs.
  - `/settings` — Business profile, operational preferences, JSON workspace export, and confirmed demo reset.
- **API Endpoints**: `/api/health`, `/api/evidence/[id]`.

### 1.2 Backend-Only Models & Capabilities (No Dedicated Standalone UI Forms Yet)
- `ServiceContract` & `ScheduledVisit`: Displayed on `/dashboard` (seeded), but no standalone CRUD UI exists yet.
- `Asset` & `Site`: Created automatically during work order creation (`/work-orders/new`) and displayed on Customer/Work Order detail pages, without standalone edit screens.
- `CommunicationLog`: Schema and `whatsappProvider` stub (`connected: false`) exist; no live messaging UI.
- `AuditLog`: Written across services and exported in Settings JSON export, but no dedicated audit log viewer page exists yet.

### 1.3 Missing or Confusing UX Surfaces Identified
1. **No Public Marketing Website:** `/` redirects straight to `/dashboard` (which redirects unauthenticated visitors to `/login`). Prospective businesses have no homepage, feature tour, industry pages, pricing, or trust pages.
2. **Identical Sidebar for All Roles:** `AppShell` currently renders all 9 nav links and the active-template dropdown for every role, even though `TECHNICIAN` and `RECEPTIONIST` are blocked server-side from `settings:manage`, `staff:manage`, `reports:view`, and `money:settle_cash`.
3. **Dense Work Order Detail Page (`/work-orders/[id]`):** Combines job specs, workflow controls, payment recording/voiding, cost entry, evidence upload, and passport notes into one long vertical page without role-prioritized tabs or progressive disclosure.
4. **Missing Dedicated Account/Workspace Screens:** No standalone `/workspaces` selector page, `/profile` user account page, or `/staff/[id]` detail page.

---

## 2. Core UX Design Principles
1. **Editorial Clarity Over SaaS Clutter:** Warm off-white canvas (`#FAF8F5`), high-contrast charcoal typography (`#141413`), restrained forest-green primary accent (`#1B4332`), crisp `1px` borders (`#E6E4DD`), and tabular numerals (`tabular-nums`) for every rupee figure.
2. **Role-Aligned Workspaces:** The interface adapts its navigation, primary actions, and landing density to the user's server-verified role (`OWNER`, `MANAGER`, `STAFF`, `RECEPTIONIST`, `TECHNICIAN`).
3. **Honest Accountability Cues:** Every financial and operational state shows its provenance—who recorded a payment, whether cash is still with a technician or settled with a manager, and which Job Passport event a correction references.
4. **Progressive Industry Extensibility:** Launch with deep excellence for **Repair & Technical Service Businesses** (Mobile/Laptop, RO, AC, CCTV/Solar) while structuring navigation and templates so Home Services, Salons, Coaching, Retail, and Agencies can adopt the platform without bloating the core UI.
