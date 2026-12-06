# BizFlow — Multi-Tenant Business Operations & Financial Accountability SaaS

> **Tagline:** *Work. Trust. Achieve.*

BizFlow is a production-oriented, multi-tenant SaaS platform designed for small and growing service, retail, coaching, salon, home-service, and agency businesses (India-first with INR integer-paise precision and international-ready architecture). It unifies customer management, job/order tracking, inventory & spare parts, invoicing, technician cash custody (**MoneyGuard**), append-only audit trails (**Job Passport**), executive accounting (**Owner Command Centre**), and human-approved **Google Gemini AI** workflow assistants inside a single modular monolith.

---

## Problems BizFlow Solves
- **Revenue & Cash Leakage:** Tracks every job, payment, refund, void (with mandatory reason), direct job cost, and technician cash-in-hand handover in exact integer paise (1 INR = 100 paise).
- **Fragmented Operations:** Replaces scattered WhatsApp chats, paper job cards, spreadsheets, and separate billing tools with one tenant-isolated workspace.
- **Accountability & Disputes:** Every work order maintains an immutable, chronological **Job Passport** with photo/document evidence, customer approvals, and warranty dates.
- **Multi-Vertical Complexity:** Shares one core financial, auth, and tenant engine while adapting workflows across 6 distinct business categories.

---

## Target Business Categories (6 Verticals)
1. **Mobile, Laptop & Electronics Repair Centers** — Repair tickets, device assets, diagnostics, spare parts consumption, and warranty tracking.
2. **RO, AC & Home Service Businesses** — On-site visits, site checklists, AMC schedules, and field technician cash settlement.
3. **Salons & Beauty Studios** — Service menus, appointments, stylist commissions, and packages.
4. **Coaching & Training Institutes** — Courses, batches, student admissions, exact installment schedules, attendance, exams, and fee-gated certificates.
5. **Retail & Wholesale Shops** — SKU inventory ledger, suppliers, purchase order goods receipt, POS GST billing, warranty registration, and negative-stock protection.
6. **Agencies & Freelancers** — Leads, clients, projects, tasks, billable time logs, deliverable approvals, and milestone invoicing.

---

## Feature Matrix (Implemented vs. Planned / Credential-Gated)

### Implemented & Verified
- **Multi-Tenant Authentication & RBAC:** Supabase Auth + server-side `getContext()` tenant resolution (`organizationId` is never trusted from browser payloads) + 5 roles (`OWNER`, `MANAGER`, `STAFF`, `RECEPTIONIST`, `TECHNICIAN`) across 23 granular permissions.
- **PostgreSQL + Row-Level Security (RLS):** 79 normalized tables with RLS enabled on all 79 tables and 274 tenant-scoped policies on Supabase PostgreSQL.
- **Core SaaS Modules:** Dashboard Overview, Customer Management, Work Orders & Job Passport, Unified Invoices, MoneyGuard (Payments, Job Costs & Cash Settlements), Inventory & Spare Parts Ledger, Early Warnings Inbox, Staff Invitations & Management, Partner/Supplier Ledgers, Owner Command Centre, Reports & Analytics, SaaS Subscriptions & Quotas, and Workspace Settings.
- **Multilingual UI:** English with Hindi (हिन्दी) and Marathi (मराठी) support.
- **Google Gemini AI Workflow Assistants (`@google/genai`):** Server-side integration for Smart Work Order Assistant, VoiceDesk Note Rewriter/Reply Drafter, Customer Communication Drafts, Business Insights Explainer, Catalog-Grounded Quotation Assistant (integer-paise math), Document/Media Intake Extraction, and Inventory Restock Advisor — all strictly human-approved, RBAC-protected, with workspace governance toggles and honest deterministic fallback (`DEMO_RULES`) when `GEMINI_API_KEY` is unconfigured.

### Credential-Gated / Planned
- **Live Google Gemini API Execution:** Code and SDK (`@google/genai`) are complete and verified via mocked automated tests; live API calls activate only when a valid server-side `GEMINI_API_KEY` is configured in `.env` / production secrets.
- **WhatsApp Cloud API (Individual Business Number per Organization):** Inbound HMAC-SHA256 webhook verification, deduplication, and `AIIntakeDraft` ingestion are implemented; multi-tenant Meta Embedded Signup, per-org encrypted token storage, outbound approved template delivery, and delivery status tracking are architected and planned (see [WHATSAPP_MULTI_TENANT_PLAN.md](docs/WHATSAPP_MULTI_TENANT_PLAN.md)).
- **Live Razorpay Checkout:** Webhook HMAC-SHA256 signature verification and subscription entitlement reconciliation are implemented; live payment collection activates once `RAZORPAY_*` server credentials are configured.

---

## Technology Stack
- **Framework:** Next.js 16.4 (App Router, React Server Components, Server Actions) + React 19 + TypeScript 6 (`strict: true`)
- **Styling & UI:** Tailwind CSS 4, Lucide React, Recharts
- **Validation & Forms:** Zod 4, React Hook Form
- **Database & Auth:** Supabase PostgreSQL 17 + Prisma ORM 6.19 + Supabase Auth (`@supabase/ssr`) + Private Storage (`evidence-vault`)
- **AI Engine:** Official Google Gemini SDK (`@google/genai`, default model `gemini-2.5-flash`)
- **Testing:** Vitest 5 (Unit, Integration & Live PostgreSQL suites) + Playwright (Desktop, Tablet & Mobile E2E)

---

## Architecture Overview
BizFlow is structured as a **single deployable modular monolith** (see [AGENTS.md](AGENTS.md) and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)):

```text
src/
├── app/                  # Next.js App Router (marketing, auth, dashboard, API routes)
├── components/           # Shared UI primitives & layout shell
├── domain/               # Pure business logic & integer-paise calculations (money, quotation, subscription)
├── features/             # Feature-scoped client components (work orders, voice desk, AI panels, settings)
├── i18n/                 # English, Hindi & Marathi localization
├── lib/                  # Shared utilities, upload magic-byte validation, Supabase helpers
├── server/
│   ├── actions/          # Authenticated, RBAC-enforced Server Actions
│   ├── adapters/         # External server-only adapters (Gemini Intake, WhatsApp Cloud)
│   ├── ai/               # Official @google/genai client, Zod AI schemas, governance & quotas
│   ├── auth/             # RBAC permission matrix & session resolution
│   ├── db/               # Prisma client & audit helpers
│   ├── security/         # Sliding-window & PostgreSQL-backed rate limiting
│   ├── services/         # Domain services encapsulating all database transactions
│   └── validation/       # Central Zod schemas
└── templates/            # Workflow templates (stages, warranties, defaults)
```

---

## Quick Start (Local Development)

### Prerequisites
- Node.js `v20+` (or `v22+`) and `npm`
- A Supabase PostgreSQL project (for cloud runtime) or local SQLite (for isolated test runs)

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your credentials (never commit `.env`):
```bash
# Windows PowerShell
Copy-Item .env.example .env

# macOS / Linux
cp .env.example .env
```
See [docs/LOCAL_DEVELOPMENT.md](docs/LOCAL_DEVELOPMENT.md) and [docs/ai/GEMINI_SETUP.md](docs/ai/GEMINI_SETUP.md) for variable details.

### 3. Generate Prisma Client & Start Dev Server
```bash
npm run db:generate
npm run dev
```
Open `http://127.0.0.1:3000`.

---

## Testing & Verification Commands
```bash
# TypeScript strict type checking
npm run typecheck

# ESLint code quality checks
npm run lint

# Unit & integration test suites (19 suites / 75 tests, isolated on prisma/test.db)
npm test

# Production build (recommended on Windows)
npx next build --webpack

# Playwright E2E responsive & auth verification
npm run test:e2e
```
See [docs/TEST_REPORT.md](docs/TEST_REPORT.md) and [docs/ai/AI_TESTING.md](docs/ai/AI_TESTING.md) for detailed test coverage.

---

## Security Approach
- **Zero Secrets in Frontend:** All database URLs, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, Meta secrets, and Razorpay secrets are restricted to `server-only` modules.
- **Tenant Isolation by Design:** Every query filters by server-resolved `ctx.organizationId` and is enforced at the database layer via PostgreSQL RLS across all 79 tables.
- **Financial Integrity:** All money is stored and computed in integer paise; financial and audit records are append-only (voiding requires an explicit reason and audit event).
- **AI Guardrails:** Prompt-injection neutralization, PII minimization, strict Zod output validation, per-org/per-user quotas, and human approval before any record mutation.

For vulnerability reporting and security policies, see [SECURITY.md](SECURITY.md) and [docs/ai/AI_SECURITY.md](docs/ai/AI_SECURITY.md).

---

## Documentation Index
- **Architecture & Rules:** [AGENTS.md](AGENTS.md) · [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- **Database & Migrations:** [docs/DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md) · [docs/DATABASE_INTEGRITY.md](docs/DATABASE_INTEGRITY.md) · [docs/SUPABASE_MIGRATION.md](docs/SUPABASE_MIGRATION.md)
- **AI & Gemini:** [docs/ai/AI_ARCHITECTURE.md](docs/ai/AI_ARCHITECTURE.md) · [docs/ai/AI_FEATURES.md](docs/ai/AI_FEATURES.md) · [docs/ai/GEMINI_SETUP.md](docs/ai/GEMINI_SETUP.md) · [docs/ai/AI_SECURITY.md](docs/ai/AI_SECURITY.md) · [docs/ai/AI_COST_MANAGEMENT.md](docs/ai/AI_COST_MANAGEMENT.md)
- **WhatsApp Cloud API:** [docs/WHATSAPP_MULTI_TENANT_PLAN.md](docs/WHATSAPP_MULTI_TENANT_PLAN.md)
- **Development, Testing & Deployment:** [docs/LOCAL_DEVELOPMENT.md](docs/LOCAL_DEVELOPMENT.md) · [docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md) · [docs/TEST_REPORT.md](docs/TEST_REPORT.md)

---

## Roadmap
- [x] Core Repair/Service Ops, MoneyGuard, Job Passport, Early Warnings, VoiceDesk
- [x] 6-Vertical Multi-Business Platform Architecture (79 tables)
- [x] Supabase Auth + PostgreSQL Runtime Cutover + 274 RLS Policies
- [x] Phase 4A Security Hardening, Subscriptions, Staff Invites & Owner Command Centre
- [x] Official Google Gemini SDK (`@google/genai`) Workflow Assistants & AI Governance
- [ ] Multi-Tenant WhatsApp Cloud API (Individual Business Number + Meta Embedded Signup)
- [ ] Live Production Deployment & Public Commercial Launch (pending owner approval)

---

## License
Proprietary / All Rights Reserved while repository visibility is **Private**. See [BIZFLOW_GITHUB_READINESS_REPORT.md](BIZFLOW_GITHUB_READINESS_REPORT.md) for licensing recommendations prior to any public release.
