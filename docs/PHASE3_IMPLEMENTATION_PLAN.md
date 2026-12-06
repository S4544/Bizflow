# BizFlow — Phase 3 Implementation Plan & Database Architecture Proposal

**Status:** Awaiting User Approval & Supabase Environment Configuration  
**Scope:** Transform BizFlow from a single-workspace SQLite app into a multi-tenant SaaS on Supabase (Auth, PostgreSQL, RLS, Private Storage) while preserving all 11 existing business modules and integer-paise financial integrity.

---

## 1. Current Codebase & Environment Audit

- **Application Architecture:** Next.js 16 App Router modular monolith (`src/server/services/`, `src/server/repositories/`, `src/domain/calculations/`, `src/server/validation/schemas.ts`).
- **Context Resolution:** `src/server/context.ts` (`getContext()`) currently selects the first `Organization` in SQLite without authentication or role enforcement.
- **Database:** SQLite (`prisma/dev.db`) with 20 models. Every tenant-owned model already carries `organizationId`, monetary fields are integer `*Paise`, and `WorkOrderEvent`, `AuditLog`, and `Payment` (void-only) follow append-only patterns.
- **Role Taxonomy:** Existing `STAFF_ROLES` in `src/domain/models/constants.ts` are `OWNER`, `MANAGER`, `TECHNICIAN`, `RECEPTIONIST`. Phase 3 adds `STAFF` support while preserving `RECEPTIONIST` for backward compatibility with existing records.
- **Environment State:** `.env` currently defines only `DATABASE_URL` (local SQLite). Supabase credentials (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, PostgreSQL `DATABASE_URL`, `DIRECT_URL`) are not yet configured.

---

## 2. Database Architecture Proposal (PostgreSQL + Supabase)

### 2.1 Provider & Schema Compatibility
- **Datasource:** Switch `prisma/schema.prisma` to `provider = "postgresql"` with `url = env("DATABASE_URL")` (connection pooler) and `directUrl = env("DIRECT_URL")` (migrations).
- **ID Preservation:** Keep `String @id @default(cuid())` across domain models so existing `dev.db` records migrate 1:1 without breaking CUID foreign keys or URLs.
- **Financial Precision:** Keep `*Paise` columns as `Int` (32-bit signed integer supports up to ₹2,14,74,836.47 per row and keeps `src/domain/calculations/` pure `number` arithmetic without `BigInt` JSON serialization issues; if amounts above ₹2.14 Cr are needed, upgrade to `BigInt` with explicit mapper boundaries).
- **Timestamps & JSON:** Prisma `DateTime` maps to `timestamptz`; `AIIntakeDraft.extractedJson` remains `Text`/`Json` validated by Zod.
- **Multi-Tenant Auth & Membership Updates:**
  - `OrganizationMember`: links `organizationId` + `userRef` (Supabase `auth.users.id` UUID string), `role`, `active`, and optional `staffMemberId` (linking a logged-in user to their `StaffMember` row for technician job/cash scoping).
  - `Organization`: add `nextTicketSeq Int @default(1000)` for atomic PostgreSQL ticket allocation.
  - `WorkOrderEvidence`: add `storageBucket` / `storagePath` (`{organizationId}/{workOrderId}/{evidenceId}.{ext}`) while retaining `filePath` compatibility.

### 2.2 Row-Level Security (RLS) & Immutability Triggers
- Enable `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` on `Organization`, `OrganizationMember`, and all 19 tenant-owned domain tables.
- Use database helper functions (`public.is_org_member(org_id)` and `public.org_role(org_id)`) querying `OrganizationMember` by `auth.uid()::text` so organization switching and role changes take effect immediately without waiting for JWT refresh.
- Enforce role-scoped policies:
  - `OWNER` / `MANAGER`: full tenant access within authorized `organizationId`.
  - `STAFF` / `RECEPTIONIST`: customer, work order, intake, and payment recording access; blocked from voiding payments, managing staff/settings, or approving settlements.
  - `TECHNICIAN`: read/update assigned work orders, add notes/evidence/costs, and record payments; blocked from voiding payments, deleting/modifying org settings, or settling cash as receiver.
- Add PostgreSQL triggers:
  - `BEFORE UPDATE OR DELETE` on `WorkOrderEvent` and `AuditLog` (append-only enforcement).
  - `BEFORE DELETE` on `Payment` and `CashSettlement` (prevent silent deletion of financial history).

### 2.3 Private Storage (`evidence-vault`)
- Replace local disk writes (`storage/uploads/`) with a private Supabase Storage bucket `evidence-vault`.
- Enforce 2MB size limit, MIME allowlist, extension match, and magic-byte sniffing (`src/lib/uploads.ts`) before upload.
- Serve downloads via `/api/evidence/[id]` after server-side `getContext()` and `organizationId` ownership verification (or short-lived signed URLs scoped to the verified tenant).

### 2.4 Reversible Migration & Integrity Strategy
1. Take a timestamped backup of `prisma/dev.db` before any migration.
2. Keep SQLite `dev.db` untouched as rollback baseline.
3. Run a deterministic migration script (`scripts/migrate-sqlite-to-pg.ts`) inside a transaction that imports organizations, memberships, customers, work orders, events, payments, costs, settlements, alerts, and evidence metadata while preserving IDs.
4. Verify post-migration parity: per-table row counts, foreign key integrity, and exact `SUM(amountPaise)` across `Payment`, `JobCost`, `CashSettlement`, and `WorkOrder.agreedAmountPaise`.

---

## 3. Milestone Execution Plan

| Milestone | Scope | Verification Gate |
| :--- | :--- | :--- |
| **M1: Supabase Auth & Session** | Install `@supabase/ssr` + `@supabase/supabase-js`; add `/login`, `/register`, `/forgot-password`, `/reset-password`, `/auth/callback`, and `middleware.ts` protecting `/(dashboard)/*` & `/api/evidence/*`. | Auth flow tests, unauthenticated redirect checks, `typecheck`, `lint`. |
| **M2: Multi-Tenant Context & Onboarding** | Update `getContext()` (`userId`, `organizationId`, `role`, `staffId`); add `/onboarding` workspace creation and server-verified org switcher in `AppShell`. | Org isolation tests, org-switch verification, spoofed org-header/payload rejection. |
| **M3: Server-Side RBAC** | Central permission matrix (`src/server/auth/permissions.ts`) enforced in all Server Actions and Services (`OWNER`, `MANAGER`, `STAFF`/`RECEPTIONIST`, `TECHNICIAN`). | Role permission tests (authorized vs. forbidden actions per role). |
| **M4: PostgreSQL Migration** | Switch Prisma to PostgreSQL, generate initial Postgres migration, migrate `dev.db` data with checksum verification. | Row-count & financial-sum parity check, existing 21 unit/integration tests on Postgres. |
| **M5: Row-Level Security & Triggers** | Apply RLS policies on all tenant tables and immutability triggers on `WorkOrderEvent`, `AuditLog`, `Payment`. | Cross-tenant attack simulations using distinct user JWTs; immutability trigger tests. |
| **M6: Private Supabase Storage** | Migrate `evidenceService` and `/api/evidence/[id]` to private `evidence-vault` bucket; remove local disk dependency for uploads. | Storage authorization tests (cross-org access denied, size/MIME/magic-byte checks). |
| **M7: Full Verification & Docs** | Full test suite, `npm run build`, HTTP smoke tests, updated `SECURITY_AUDIT.md`, `SUPABASE_MIGRATION_READINESS.md`, and Phase 3 Production Readiness report. | Zero failures across all suites & build. |

---

## 4. Prerequisites Needed From You Before Execution
1. **Approval** of this architecture and milestone plan.
2. **Supabase Project Credentials** in `.env` (never committed):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (server-only, used strictly for admin/storage/test setup, never exposed to client)
   - `DATABASE_URL` (PostgreSQL pooler URL) & `DIRECT_URL` (PostgreSQL direct URL for Prisma migrations)
3. **Confirmation** on whether to migrate the existing local `dev.db` demo data ("SmartFix Mobile & Laptop Care") into the target PostgreSQL database once connected.
