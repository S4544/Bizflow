# BizFlow — Database Architecture & Integrity Audit (`BIZFLOW_DATABASE_AUDIT.md`)

**Audit Date:** 2026-11-29  
**Primary Database Engine:** Supabase PostgreSQL 17.12 (`uokxnxiscuqtujljsvye`, Region `ap-south-1` Mumbai)  
**ORM & Schema Authority:** Prisma 6.19.3 ([prisma/schema.prisma](file:///c:/Users/Swapnil/BizFlow/prisma/schema.prisma))

---

## 1. Live Database Inventory & Tenant Preservation Baseline

| Metric | Verified Value | Status |
| :--- | :--- | :---: |
| **Application Tables in `public`** | `79` tables (`_prisma_migrations` excluded) | **VERIFIED** |
| **Tables with Row-Level Security (`rowsecurity = true`)** | `79 / 79` (`100%`) | **VERIFIED** |
| **Active RLS Policies (`public` schema)** | `274` policies (`is_org_member` / `has_org_role`) | **VERIFIED** |
| **Storage Buckets & Policies (`storage` schema)** | `1` private bucket (`evidence-vault`, `public = false`, 2 MB cap) + `4` RLS policies | **VERIFIED** |
| **Append-Only Immutability Triggers** | `3` triggers (`trg_immutable_payment`, `trg_immutable_audit_log`, `trg_immutable_work_order_event`) | **VERIFIED** |
| **Runtime Database Role** | `bizflow_app` (`rolsuper = false`, `rolcreaterole = false`, `rolcreatedb = false`, `rolbypassrls = false`) | **VERIFIED** |
| **Protected Tenant: `SmartFix Mobile & Laptop Care` (`cmw3bifnf000072d4zd8c7t08`)** | `8` Customers · `10` Work Orders · `7` Payments · `6` Staff · `8` Audit Logs | **100% INTACT** |
| **Legacy SQLite `prisma/dev.db` & Backup SHA-256** | `42055BB300AB8234723DE498578B329DBEB32710E39ADB41C53BB163AA3C0A36` | **100% UNCHANGED** |

---

## 2. Schema Architecture Review Across 79 Models

### 2.1 Tenant Ownership & Referential Integrity
- **Root Entity:** `Organization` (`id` CUID primary key).
- **Universal Tenant Key:** Every one of the 78 child/domain tables carries a mandatory `organizationId String` column with a foreign key referencing `Organization(id)` and composite indexes led by `organizationId`.
- **Unique Constraints:**
  - `Customer`: `@@unique([organizationId, phone])`
  - `WorkOrder`: `@@unique([organizationId, ticketNumber])`
  - `Payment`: `@@unique([organizationId, idempotencyKey])`
  - `OrganizationMember`: `@@unique([organizationId, userRef])`
  - `Branch`: `@@unique([organizationId, code])`
  - `OrganizationModule`: `@@unique([organizationId, moduleKey])`
  - `SparePart`, `Product`: `@@unique([organizationId, sku])`
  - `SalonService`, `Course`, `Batch`, `Project`: `@@unique([organizationId, code])`
  - `Appointment`: `@@unique([organizationId, bookingNumber])`
  - `Sale`, `ClientInvoice`: `@@unique([organizationId, invoiceNumber])`
  - `PurchaseOrder`: `@@unique([organizationId, poNumber])`
  - `GoodsReceipt`: `@@unique([organizationId, grnNumber])`
  - `SaleReturn`: `@@unique([organizationId, returnNumber])`
  - `FeeTransaction`: `@@unique([organizationId, receiptNumber])`
  - `Certificate`: `@@unique([organizationId, certificateNo])`

### 2.2 Financial & Inventory Precision
- **Integer Paise Everywhere:** All monetary fields (`agreedAmountPaise`, `amountPaise`, `costPaise`, `sellingPaise`, `pricePaise`, `subtotalPaise`, `discountPaise`, `taxPaise`, `totalPaise`, `paidPaise`, `balancePaise`, `cogsPaise`, `commissionPaise`, `refundPaise`, `budgetPaise`) use `Int` (`INTEGER` in PostgreSQL). Zero floating-point money columns exist.
- **Double-Entry Inventory Ledger:** Every stock mutation in `Inventory` is paired inside an interactive `$transaction` with an append-only `InventoryMovement` row recording `movementType`, `qtyDelta`, `balanceAfter`, `unitCostPaise`, `referenceType`, `referenceId`, and `actor`.

---

## 3. Zero-Migration Persistence Strategy for Subscriptions, Invitations & Partner Ledgers

Per Part 2 Safety Rules #9 & #10 (*"Do not silently change production database schemas. Do not execute production migrations without an explicit approval checkpoint"*):
- `OrganizationModule` (`@@unique([organizationId, moduleKey])`, `configJson String @default("{}")`) is already present in both `prisma/schema.prisma` and live Supabase PostgreSQL with full RLS protection.
- By storing structured JSON state under dedicated system module keys (`"saas_subscription"`, `"team_invitations"`, `"partner_ledger"`) alongside append-only `AuditLog` entries, BizFlow supports full subscription lifecycle management, staff workspace invitations, and partner/co-owner settlement tracking **immediately in live PostgreSQL without requiring any destructive or unapproved DDL migration**.
