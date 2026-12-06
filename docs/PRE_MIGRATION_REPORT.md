# BizFlow — Pre-Milestone-4 Migration Report

**Source Database:** Local SQLite (`prisma/dev.db`)  
**Target Database:** Supabase PostgreSQL (Project `bizflow`, Ref `uokxnxiscuqtujljsvye`, Region `ap-south-1`)  
**Status:** **Awaiting Explicit User Approval** before migrating data or modifying PostgreSQL.

---

## 1. Backup & Integrity Verification
- **SQLite `PRAGMA integrity_check`:** `ok`
- **SQLite `PRAGMA foreign_key_check`:** `[]` (0 foreign-key violations)
- **Current `prisma/dev.db` SHA-256:** `7646879028d86c8bcc7a429ee0f862992bb62265c7b81d058b20ab29dbae855d`
- **Phase 2 Backup (`backups/phase2-20261114-143455/dev.db`) SHA-256:** `692b7f11ba32fd4674937430ae66aa41636bcfafe6fbad6b5f4d1a03672d4ce7`
- **Rollback Guarantee:** `prisma/dev.db` will NOT be overwritten or deleted. Before Milestone 4 runs, a fresh pre-Milestone-4 copy of `prisma/dev.db` will also be saved under `backups/`.

---

## 2. Table Counts (`prisma/dev.db`)

| Table | Row Count | Notes |
| :--- | ---: | :--- |
| `Organization` | 1 | `SmartFix Mobile & Laptop Care` (`cmw3bifnf000072d4zd8c7t08`) |
| `OrganizationMember` | 1 | Placeholder membership (will link to authenticated Supabase user on migration) |
| `BusinessProfile` | 1 | Profile for SmartFix |
| `Customer` | 8 | 6 seeded + 2 Phase 1 `"Test Customer Lifecycle"` records |
| `Site` | 2 | Service sites linked to customers |
| `Asset` | 6 | Customer devices/equipment |
| `StaffMember` | 6 | Owner, manager, technicians, receptionist |
| `WorkOrder` | 10 | Tickets `SF-1001`–`SF-1008` + 2 Phase 1 test WOs |
| `WorkOrderEvent` | 68 | Append-only Job Passport events |
| `WorkOrderEvidence` | 3 | 3 evidence metadata records (local files in `storage/uploads/` until M6) |
| `CustomerApproval` | 1 | Quotation approval record |
| `Payment` | 7 | Recorded payments |
| `JobCost` | 9 | Direct job costs |
| `CashSettlement` | 1 | Technician cash handover |
| `Alert` | 24 | Early Warning records (open & auto-resolved history) |
| `AIIntakeDraft` | 0 | VoiceDesk drafts |
| `ServiceContract` | 1 | AMC contract |
| `ScheduledVisit` | 1 | Scheduled visit |
| `CommunicationLog` | 0 | Disconnected messaging log |
| `AuditLog` | 8 | Organization-level audit trail |

---

## 3. Financial Totals Checksum (Integer Paise)
Every monetary figure below must match **100% identically** after Milestone 4 PostgreSQL migration:

| Financial Metric | Amount (Paise) | Amount (INR) |
| :--- | ---: | ---: |
| `WorkOrder.agreedAmountPaise` (all / non-cancelled) | `5,170,000` | ₹51,700.00 |
| `Payment.amountPaise` (`RECORDED`, `kind = PAYMENT`) | `1,320,000` | ₹13,200.00 |
| `Payment.amountPaise` (`RECORDED`, `kind = REFUND`) | `0` | ₹0.00 |
| `Payment.amountPaise` (`VOIDED`) | `0` | ₹0.00 |
| `JobCost.amountPaise` (all) | `1,100,000` | ₹11,000.00 |
| `JobCost.amountPaise` (`paidInCash = true`) | `0` | ₹0.00 |
| `CashSettlement.amountPaise` (total) | `200,000` | ₹2,000.00 |

---

## 4. Sample Records
- **Organization:** `cmw3bifnf000072d4zd8c7t08` — `SmartFix Mobile & Laptop Care` (Template: `REPAIR`, Prefix: `SF`)
- **Sample Work Orders:**
  - `SF-1001` (`cmw3big0b001a72d4h4xjw31u`) — `DELIVERED`, Agreed: `450000` paise (₹4,500.00)
  - `SF-1002` (`cmw3bigaq002c72d47z1jq76z`) — `WAITING_APPROVAL`, Agreed: `350000` paise (₹3,500.00)
  - `SF-1003` (`cmw3bigem002s72d4t00j107v`) — `REPAIRING`, Agreed: `180000` paise (₹1,800.00)
  - `SF-1004` (`cmw3bigk5003a72d4fzffkw2c`) — `DELIVERED`, Agreed: `250000` paise (₹2,500.00)
  - `SF-1005` (`cmw3bigr4003s72d40d0ht5fi`) — `COMPLETED`, Agreed: `120000` paise (₹1,200.00)

---

## 5. Key Design Decisions Verified Before Migration
1. **Payment Immutability Without Breaking Voiding:**
   - `Payment` rows must **never** be deleted (`BEFORE DELETE` trigger raises an exception).
   - `Payment` updates will only permit transitioning `status` from `'RECORDED'` → `'VOIDED'` (setting `voidReason` and `voidedAt`). Any `UPDATE` attempting to alter `amountPaise`, `kind`, `method`, `organizationId`, `workOrderId`, `customerId`, or re-open a `'VOIDED'` payment will be rejected by a PostgreSQL trigger.
2. **Role Taxonomy (`STAFF` vs `RECEPTIONIST`):**
   - Kept distinct in `src/server/auth/permissions.ts`:
     - `STAFF`: general operations (includes `money:add_cost`, `alert:resolve`, `reports:view`).
     - `RECEPTIONIST`: front-desk intake & customer handover (includes `work_order:ack`, excludes `money:add_cost`, `alert:resolve`, `reports:view`).
     - Neither role can void payments (`money:void_payment`), approve settlements (`money:settle_cash`), manage staff/settings, or export/reset data.

---

## 6. Manual Details Needed for Milestone 4 (PostgreSQL Migration)
Because `supabase_mcp` does not expose your PostgreSQL database password, before running Milestone 4 you will add your Supabase PostgreSQL connection strings (`DATABASE_URL` and `DIRECT_URL` from **Supabase Dashboard → Project Settings → Database**) to `.env` (or share approval to proceed with Milestone 4 schema setup via `supabase_mcp` + `DIRECT_URL`).
