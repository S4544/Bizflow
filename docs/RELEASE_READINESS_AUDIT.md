# BizFlow — Phase 2 Release Readiness Audit

**Overall Verdict:** **Ready for local single-workspace pilot (`127.0.0.1`)**; **NOT ready for multi-tenant internet deployment** until real authentication, RBAC, and Supabase RLS/storage are connected (see `docs/KNOWN_LIMITATIONS.md` and `docs/SUPABASE_MIGRATION_READINESS.md`).

## 1. Modules Inspected & Verified
1. **Dashboard** (`dashboard.service.ts`, `src/app/(dashboard)/dashboard/page.tsx`) — All 8 operational/financial metrics, date ranges, and non-owner cash visibility verified.
2. **Multi-Template Workflows** (`src/templates/`, `work-order.service.ts`) — Repair, RO Service, AC Service, and Installation templates verified; existing jobs preserved across template switches.
3. **Customer Management** (`customer.service.ts`, `customer.repository.ts`) — Search (including city), phone normalization, duplicate phone prevention, and unified receivable calculation verified.
4. **Work Order Management** (`work-order.service.ts`) — Creation, editing, technician assignment role checks, ticket uniqueness with retry, and printable receipt verified.
5. **Job Passport** (`events.repository.ts`, `work-order.service.ts`) — Append-only chronological events and `CORRECTION` linkage verified.
6. **MoneyGuard** (`money.service.ts`, `src/domain/calculations/money.ts`, `cash.ts`) — Integer paise precision, payment idempotency, non-destructive voiding with mandatory reason, costs, profit, and cash settlements verified.
7. **Early Warnings** (`alert.service.ts`, `alert-rules.ts`) — Real-data alert evaluation, date-scoped overdue dedupe keys, throttled refresh, and resolution history verified.
8. **VoiceDesk** (`intake.service.ts`, `intake-parser.ts`) — Atomic draft confirmation (`updateMany` guard), human-in-the-loop approval, and explicit disconnected Gemini/WhatsApp boundaries verified.
9. **Staff Directory** (`staff-settings.service.ts`, `staff-form.tsx`) — Staff creation, editing, active/inactive toggle UI, and active workload calculation verified.
10. **Settings & Data Management** (`staff-settings.service.ts`) — Profile updates, validated template switching, JSON export, and confirmed demo reset verified.
11. **Evidence Uploads** (`evidence.service.ts`, `uploads.ts`) — 2MB limit, extension/MIME/magic-byte checks, UUID filenames, and orphan file cleanup verified.

## 2. Issues Found & Fixed in Phase 2
- **P1:** Unified receivable balance calculation (`totalReceivable`) across Customers, Dashboard, and MoneyGuard (excludes `CANCELLED`, clamps each job at 0).
- **P1:** Included all non-owner staff with cash activity in Dashboard, MoneyGuard, and Early Warnings cash reconciliation.
- **P1:** Made VoiceDesk `intakeService.confirm` atomic using conditional `updateMany` + `workOrderService.createInTx` and `paiseToRupees`.
- **P2:** Added `Payment.idempotencyKey` (`prisma/migrations/20261125001600_add_payment_idempotency_key`) and client UUID generation in `PaymentForm`.
- **P2:** Replaced `z.coerce.boolean()` with `strictBoolean` so `"false"` is not coerced to `true`.
- **P2:** Added ticket-number `P2002` retry loop (up to 3 attempts) on auto-generated tickets.
- **P2:** Added evidence file unlink cleanup if the DB transaction fails.
- **P2:** Added settlement guards (`technicianId !== receivedById`, receiver must be `OWNER` or `MANAGER`).
- **P2:** Added Zod validation for `respondApprovalSchema`, `entityIdSchema`, `templateSelectionSchema`, and manual ticket charset.
- **P2:** Throttled `alertService.refresh` (30s cooldown), skipped no-op DB writes, and included `expectedCompletionAt` date in `OVERDUE_JOB` dedupe keys.
- **P2:** Fixed `/work-orders/new` default template to respect the sidebar `org.template` selector.
- **P2:** Added Staff edit and activate/deactivate UI (`StaffRowActions`).
- **P2 (Local Security):** Bound `npm run dev` and `npm run start` to `-H 127.0.0.1` to prevent unauthenticated LAN exposure.
- **P2/P3:** Added `eslint.config.mjs`, `loading.tsx`, `error.tsx`, `turbopack.root`, `formatINR` in event logs, city in customer `q` search, and assignable role checks (`TECHNICIAN`, `MANAGER`, `OWNER`).

## 3. Remaining Issues by Priority
- **P0 (Production Blocker):** No user authentication, session management, or server-side RBAC (documented demo `getContext()`).
- **P1 (Production Blocker):** Local SQLite without RLS and local disk evidence storage (`storage/uploads/`).
- **P2:** 11 npm audit vulnerabilities reported in Phase 1 (8 moderate, 3 high; offline sandbox prevented live re-query); `customerService.list` unpaginated; Playwright E2E suite not yet authored; Turbopack build hits Windows sandbox junction-point OS error 5 (`next build --webpack` succeeds).
- **P3:** Partial Hindi/Marathi translation coverage (falls back to English); 2 Phase 1 `"Test Customer Lifecycle"` residue rows preserved in `prisma/dev.db`; server-local date boundaries.
