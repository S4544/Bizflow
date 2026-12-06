# BizFlow — Database Integrity Audit (Phase 2)

**Database Engine:** SQLite (`prisma/dev.db`) via Prisma ORM v6.19.3  
**Backup Location:** `backups/phase2-20261114-143455/` (excluded from git via `.gitignore`; `dev.db` verified untouched during test runs via SHA-256 `692b7f11ba32fd4674937430ae66aa41636bcfafe6fbad6b5f4d1a03672d4ce7`).

## 1. Schema & Migrations
- `20261105090244_init` — Initial schema covering Organization, BusinessProfile, Customer, Site, Asset, StaffMember, WorkOrder, WorkOrderEvent, WorkOrderEvidence, CustomerApproval, Payment, JobCost, CashSettlement, ServiceContract, Alert, AIIntakeDraft, CommunicationLog, and AuditLog.
- `20261125001600_add_payment_idempotency_key` — Non-destructive migration adding nullable `Payment.idempotencyKey` and unique index `Payment_organizationId_idempotencyKey_key` to prevent duplicate payment creation on double-submit.

## 2. Integrity Verification (`scripts/db-audit.ts`)
Read-only audit checks executed directly against `prisma/dev.db`:
- **SQLite `PRAGMA integrity_check`:** `ok`
- **SQLite `PRAGMA foreign_key_check`:** `[]` (0 foreign key violations)
- **Table Counts (pre-migration baseline):**
  - Organizations: 1
  - Customers: 8 (includes 2 `"Test Customer Lifecycle"` records from Phase 1)
  - Work Orders: 10
  - Work Order Events: 68
  - Payments: 7
  - Job Costs: 9
  - Cash Settlements: 1
  - Alerts: 14
  - Evidence: 3
  - Staff Members: 6
  - AI Intake Drafts: 0
  - Audit Logs: 5
- **Logical Anomaly Checks:**
  - Non-positive payment/cost/settlement amounts: 0
  - Voided payments without a `voidReason`: 0
  - Payment / WorkOrder customer or organization mismatches: 0
  - WorkOrderEvent organization mismatches or dangling `correctsEventId` links: 0
  - Work orders without `JOB_CREATED` / event history: 0
  - Duplicate ticket numbers: 0
  - Non-normalized customer phone numbers: 0
  - Duplicate `OPEN` alerts with same `dedupeKey`: 0
  - **Test Residue:** 2 customers named `"Test Customer Lifecycle"` left in `dev.db` from Phase 1 integration tests (preserved intentionally under the no-deletion rule; Phase 2 tests now run strictly against an isolated `prisma/test.db`).

## 3. Data Integrity Controls Enforced in Phase 2
- **Isolated Test Database:** `tests/global-setup.ts` and `vitest.config.ts` enforce `DATABASE_URL="file:./test.db"` with `fileParallelism: false`, ensuring automated tests never touch `prisma/dev.db`.
- **Atomic Intake Confirmation:** `intakeService.confirm` uses a conditional `updateMany` (`status: "DRAFT"`) inside `db.$transaction` alongside `workOrderService.createInTx` so concurrent confirmations cannot create duplicate work orders.
- **Ticket Allocation Retry:** `workOrderService.create` retries up to 3 times on `P2002` unique constraint conflicts when auto-generating ticket numbers.
- **Append-Only Ledger:** Payments are never deleted (voided only with mandatory reason >= 5 chars + audit event); job history (`WorkOrderEvent`) is append-only with `CORRECTION` linkage (`correctsEventId`).
