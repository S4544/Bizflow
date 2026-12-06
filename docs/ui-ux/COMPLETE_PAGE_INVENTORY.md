# BizFlow — Complete Page Inventory & Specifications

Every page below is labeled with its truthful implementation status:
- **IMPLEMENTED:** Live route and backend service exist today.
- **EMBEDDED IN EXISTING ROUTE:** Functionality exists today inside a parent page rather than a standalone URL.
- **PLANNED (UI-ONLY / NEW ROUTE):** To be created during the UI/UX implementation phase using existing or static data.

---

## PART A — PUBLIC MARKETING WEBSITE (PLANNED NEW ROUTES)

All public pages share `PublicNavbar` (Logo, Features, Solutions dropdown, Pricing, Help, Sign In, "Start Free Workspace" CTA) and `PublicFooter`.
- **Responsive Behavior:** 12-column desktop container (`max-w-7xl`), 2-column tablet grid, single-column stacked mobile layout with slide-down menu.
- **Empty / Loading / Error States:** Static server-rendered pages (instant load, no empty state; Contact form includes inline Zod field validation and submission feedback).

| Page & Route | Purpose & Target User | Layout & Sections | Key Components & Main Actions | Backend Dependencies |
| :--- | :--- | :--- | :--- | :--- |
| **Home** (`/`) *PLANNED* | Convert service business owners replacing notebooks/spreadsheets. | 12 sections (see `HOMEPAGE_DESIGN_SPEC.md`). | Interactive template preview tabs, live UI mockups, CTA to `/register`. | Static SSR; reads ` isSupabaseConfigured()` for auth-aware nav CTA. |
| **Features** (`/features`) *PLANNED* | Deep dive into Job Passport, MoneyGuard, Early Warnings, Multi-Template workflows, Evidence, VoiceDesk. | Sticky section index + 6 alternating feature deep-dives with real UI previews. | Feature cards, ledger anatomy diagram, CTA to `/register`. | None (static SSR). |
| **Solutions Hub** (`/solutions`) *PLANNED* | Overview of supported and expanding business categories. | Hero + 4 live templates grid + 5 expanding industry tracks. | Industry selector cards linking to vertical pages. | References `TEMPLATES` from `src/templates/`. |
| **Repair Centers** (`/solutions/repair-centers`) *PLANNED* | Tailored landing page for mobile, laptop & electronics repair shops. | Hero, IMEI/Serial tracking preview, quotation approval flow, warranty tracking, cash vs. UPI reconciliation. | Repair status pipeline preview (`RECEIVED → DELIVERED`), CTA. | `REPAIR` template definition (**IMPLEMENTED** backend). |
| **Home Services** (`/solutions/home-services`) *PLANNED* | Tailored for RO water purifier, AC maintenance, CCTV & solar field teams. | Hero, on-site dispatch, technician cash handover, GPS/photo evidence, AMC reminders. | Field workflow preview (`RO_SERVICE`, `AC_SERVICE`, `INSTALLATION`). | `RO_SERVICE`, `AC_SERVICE`, `INSTALLATION` templates (**IMPLEMENTED** backend). |
| **Salons** (`/solutions/salons`) *PLANNED* | Explain how salons map service tickets, stylist assignments, and daily cash/UPI drawer reconciliation. | Hero, workflow mapping table (Appointments → Work Orders, Stylists → Staff), CTA. | Honest badge: *"Uses BizFlow Core Service Workflow"*. | Core WorkOrder + MoneyGuard engine. |
| **Coaching** (`/solutions/coaching`) *PLANNED* | Explain how training institutes track student batches/enrollments and fee installments. | Hero, installment ledger preview, overdue fee Early Warnings, CTA. | Honest badge: *"Uses BizFlow Core Ledger & Receivables"*. | Core Customer + Payment engine. |
| **Retail** (`/solutions/retail`) *PLANNED* | Explain how sales + service counter shops track custom orders, installations, and credit balances. | Hero, counter collection & pending receivable preview, CTA. | Honest badge: *"Uses BizFlow Counter & Delivery Workflow"*. | Core WorkOrder + MoneyGuard engine. |
| **Agencies** (`/solutions/agencies`) *PLANNED* | Explain how small agencies/freelancers track client deliverables, milestones, costs, and retainers. | Hero, project passport & margin calculation preview, CTA. | Honest badge: *"Uses BizFlow Job Passport & Costing"*. | Core WorkOrder + JobCost engine. |
| **Pricing** (`/pricing`) *PLANNED* | Transparent free/pilot pricing with zero hidden fees. | Hero, single clear Free Workspace tier card + comparison checklist + FAQ. | Feature checklist, "Create Free Workspace" CTA. | None (static SSR). |
| **About** (`/about`) *PLANNED* | Mission: operational accountability for SMBs in India and beyond. | Editorial manifesto, core principles (Append-only truth, Rupee accuracy, Human-in-the-loop). | Principle cards, link to `/contact`. | None (static SSR). |
| **Contact** (`/contact`) *PLANNED* | Support and onboarding inquiries. | 2-column layout: direct contact channels + inquiry form. | Validated form (client/server Zod), clear confirmation state. | Local server action or mailto fallback (no fake CRM claim). |
| **Help Center** (`/help`) *PLANNED* | Self-serve operational guide for owners, managers, receptionists, and technicians. | Searchable/categorized accordion guides (Getting Started, MoneyGuard, Voiding Payments, Cash Settlement, Templates). | Category tabs, step-by-step callouts. | None (static SSR). |
| **Privacy Policy** (`/privacy`) *PLANNED* | Clear data ownership, tenant isolation, and evidence storage disclosure. | Clean legal typography container (`max-w-3xl`) with table of contents. | Anchor navigation, print-friendly layout. | None (static SSR). |
| **Terms of Service** (`/terms`) *PLANNED* | Service terms, financial record responsibility, and acceptable use. | Clean legal typography container (`max-w-3xl`). | Anchor navigation. | None (static SSR). |

---

## PART B — AUTHENTICATION & WORKSPACE SETUP

| Page & Route | Status | Purpose & Target User | Layout & Sections | Components, Actions & States | Backend Dependencies |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Login** (`/login`) | **IMPLEMENTED** | Sign in existing users. | Centered editorial card (`max-w-md`) + trust footer. | Email/password form, inline Zod errors, loading spinner, links to `/forgot-password` & `/register`. | `loginAction` (`src/server/actions/auth.ts`). |
| **Register** (`/register`) | **IMPLEMENTED** | Create new owner/staff account. | Centered editorial card (`max-w-md`). | Full name, email, password (8+ chars), email verification notice banner. | `registerAction`. |
| **Forgot Password** (`/forgot-password`) | **IMPLEMENTED** | Request password recovery email. | Centered card (`max-w-md`). | Email input, confirmation banner. | `forgotPasswordAction`. |
| **Reset Password** (`/reset-password`) | **IMPLEMENTED** | Set new password after PKCE callback. | Centered card (`max-w-md`). | New password + confirm password, mismatch check. | `resetPasswordAction`. |
| **Onboarding** (`/onboarding`) | **IMPLEMENTED** | Create first (or additional) business workspace. | Step card (`max-w-lg`): Business Name, Owner Name, Phone, City, Workflow Template, Ticket Prefix. | Template selector cards, uppercase prefix input, creates org + profile + OWNER member + OWNER staff. | `createOrganizationAction`, `organizationService.createForUser`. |
| **Workspace Selection & Switching** (`/workspaces` + Sidebar) | **EMBEDDED** in `AppShell` (*Standalone `/workspaces` PLANNED*) | Switch active tenant or create a new workspace. | Sidebar dropdown (live) + planned `/workspaces` cards listing all user memberships & roles. | `switchOrganizationAction`, "+ New Workspace" button, active badge. | `getUserOrganizations`, `organizationService.switchForUser`. |

---

## PART C — PROTECTED APPLICATION PAGES

All application pages inherit `src/app/(dashboard)/loading.tsx` (skeleton loader) and `src/app/(dashboard)/error.tsx` (non-destructive error boundary with retry).

| Page & Route | Status | Target User | Layout, Sections & Components | Main Actions & Empty/Error States | Existing Backend Dependencies |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Overview** (`/dashboard`) | **IMPLEMENTED** | All roles (tailored hierarchy). | Top KPI grid (8 `StatCard`s), Status bar chart (`StatusChart`), Early Warnings summary, Recent Passport events, Technician cash/workload list, Warranty & AMC reminders. | Date range filter (`today`, `7d`, `30d`, `custom`), quick "+ New Work Order" CTA, drill-down links. Empty chart/list fallbacks. | `dashboardService.get`, `alertService.refresh`. |
| **Work Orders List** (`/work-orders`) | **IMPLEMENTED** | All roles. | Filter bar (search `q`, status, technician) + responsive data table + pagination footer. | Search ticket/customer/phone, filter, open job, "+ Create Work Order". Empty state when filter matches 0 rows. | `workOrderService.list`. |
| **Create Work Order** (`/work-orders/new`) | **IMPLEMENTED** | Owner, Manager, Staff, Receptionist, Tech. | Structured 2-column form: Customer & Template, Device/Asset & Site, Issue & Priority, Agreed Amount & Dates. | `createWorkOrderAction`, pre-select customer via `?customerId=`, template-aware asset defaults. | `workOrderService.create`, `settingsService.get`. |
| **Work Order Details** (`/work-orders/[id]`) | **IMPLEMENTED** | All roles. | Header actions + 5 financial `StatCard`s + 2-column operational grid (Job details, Status/Approval/Ack, Payments, Costs, Evidence, Passport notes). | Advance status, approve/reject quote, record customer ack, record/void payment, add cost, upload evidence, add note. | `workOrderService.get`, `moneyService`, `evidenceService`. |
| **Edit Work Order** (`/work-orders/[id]/edit`) | **IMPLEMENTED** | Owner, Manager, Staff, Receptionist, Tech. | Pre-filled `WorkOrderForm` (`mode="edit"`). | Update diagnosis, work performed, parts used, technician, agreed amount, dates. | `workOrderService.update`. |
| **Job Passport & Receipt** (`/work-orders/[id]/passport`, `/receipt`) | **IMPLEMENTED** | All roles. | Passport: chronological append-only event stream + inline correction modal. Receipt: print-optimized invoice/job sheet. | Add note, append linked `CORRECTION` event (`correctsEventId`), print/save PDF (`window.print()`). | `workOrderService.get`, `addCorrectionAction`. |
| **Customers List & New/Edit** (`/customers`, `/new`, `/[id]/edit`) | **IMPLEMENTED** | Owner, Manager, Staff, Receptionist. | Search bar (name/phone/email/city) + city filter + table showing job count & receivable balance. | Create/edit customer with normalized Indian phone deduplication. | `customerService.list`, `create`, `update`. |
| **Customer Profile** (`/customers/[id]`) | **IMPLEMENTED** | Owner, Manager, Staff, Receptionist. | Header (contact info + total receivable) + Assets card + Work Orders table + Payment history table. | "+ New Work Order for Customer", edit customer, open job/passport. | `customerService.getProfile`. |
| **MoneyGuard Overview & Payments** (`/money-guard`, `/money-guard/ledger`) | **IMPLEMENTED** | Owner, Manager (full); Staff, Receptionist, Tech (scoped). | Sub-nav (`MoneyNav`), technician cash position cards, method totals, overpaid job alerts, filterable payment ledger. | Filter ledger by date/tech/method, void payment with mandatory reason (`OWNER`/`MANAGER`). | `moneyService.overview`, `reportService.payments`, `voidPaymentAction`. |
| **Payment Details / Costs / Settlements** (`/money-guard/settlements` + `/work-orders/[id]`) | **IMPLEMENTED** (*Payment & Costs embedded in `/work-orders/[id]` & `/money-guard/ledger`*) | Owner, Manager (settlements); Tech/Staff (costs). | Settlements page: handover form (`SettlementForm`) + historical settlements table. Costs: embedded on `/work-orders/[id]`. | Record technician-to-manager cash handover (validates awaiting limit & receiver role). | `moneyService.createSettlement`, `moneyService.addCost`, `reportService.settlements`. |
| **Evidence Management** (Embedded in `/work-orders/[id]` + `/api/evidence/[id]`) | **EMBEDDED** | All roles. | Evidence list + upload form (`BEFORE_PHOTO`, `AFTER_PHOTO`, `WORK_NOTE`, `SERVICE_DOCUMENT`, `CUSTOMER_ACK`, `LOCATION`). | Upload validated file (≤2MB, magic-byte checked) to private `evidence-vault`, view attachment. | `evidenceService.add`, `evidenceService.read`. |
| **Team Management & Staff Details** (`/staff`) | **IMPLEMENTED** (*Inline edit/toggle; standalone `/staff/[id]` not separate*) | Owner, Manager. | Header with `+ Add Team Member` drawer/card + roster table with active/all-time job counts & inline `StaffRowActions`. | Add staff, inline edit name/phone/role, activate/deactivate staff. | `staffService.list`, `create`, `update`. |
| **Alerts & Early Warnings** (`/early-warnings`) | **IMPLEMENTED** | Owner, Manager, Staff (resolve); Receptionist, Tech (view). | Open exceptions list (severity badges, linked ticket/customer, recommended action, `ResolveAlertButton`) + Resolved history table. | Refresh alerts, resolve alert with mandatory explanation note. | `alertService.refresh`, `list`, `resolve`. |
| **VoiceDesk Intake** (`/voice-desk`) | **IMPLEMENTED** | All roles. | 2-step split view: (1) Language & transcript input + transparency notice, (2) Extracted fields review & human confirmation form + recent drafts table. | Parse EN/HI/MR transcript, review missing fields, select customer, confirm to create Work Order, or discard draft. | `intakeService.createDraft`, `confirm`, `discard`. |
| **Reports** (`/reports`) | **IMPLEMENTED** | Owner, Manager, Staff. | Date range filter, revenue vs. direct costs summary, collections by method, technician, customer, work order, and date. | Filter by date range, audit collections per technician. | `reportService.payments`, `dashboardService.get`. |
| **Business Settings** (`/settings`) | **IMPLEMENTED** | Owner, Manager (`data:reset` Owner only). | Business profile form, operational preferences (template, ticket prefix, date format, language), JSON data export, and danger-zone demo reset. | Save settings, download workspace JSON backup, reset demo data (requires typing `RESET DEMO DATA`). | `settingsService.get`, `update`, `exportAll`, `resetDemoAction`. |
| **User Profile** (`/profile`) | **PLANNED** | All authenticated users. | Account card showing signed-in email, display name, active workspace role, and password reset trigger. | Update password (reuses `resetPasswordAction`), view workspace memberships, sign out. | Supabase `auth.getUser()`, `resetPasswordAction`, `logoutAction`. |
