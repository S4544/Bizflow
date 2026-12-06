# BizFlow — Disaster Recovery & Rollback Plan

## 1. Rollback Baseline (Zero-Data-Loss SQLite Fallback)
- **Preserved SQLite Database:** `prisma/dev.db` (SHA-256 `7646879028d86c8bcc7a429ee0f862992bb62265c7b81d058b20ab29dbae855d`) has not been modified or overwritten.
- **Verified Backups:**
  - `backups/phase2-20261114-143455/` (pre-Phase-2 baseline)
  - `backups/pre-m4-20261125/` (pre-Milestone-4 `dev.db` SHA-256 `7646879028d86c8bcc7a429ee0f862992bb62265c7b81d058b20ab29dbae855d` + `schema.prisma`)

## 2. Immediate Rollback Procedure (PostgreSQL → SQLite)
If a critical issue occurs during or immediately after runtime cutover:
1. Stop the Next.js server (`Ctrl + C` / process manager stop).
2. Restore the SQLite Prisma schema from `backups/pre-m4-20261125/schema.prisma` to `prisma/schema.prisma`.
3. Set `DATABASE_URL="file:./dev.db"` in `.env` (and remove/comment `DIRECT_URL` if using SQLite).
4. Run `npx prisma generate` and rebuild (`npx next build --webpack`).
5. Restart the server and verify `GET /api/health` returns `{"status":"ok","database":"reachable"}`.

## 3. PostgreSQL Point-in-Time / Backup Recovery (Supabase)
- **Automated Backups:** Enable Supabase Daily Backups / Point-in-Time Recovery (PITR) on the production Supabase project (`uokxnxiscuqtujljsvye`).
- **Financial & Audit Integrity Check Post-Restore:**
  Run the checksum query comparing `WorkOrder.agreedAmountPaise`, `Payment.amountPaise` (`RECORDED` vs `VOIDED`), `JobCost.amountPaise`, and `CashSettlement.amountPaise` before re-enabling traffic.
- **Evidence Storage Recovery:**
  Private objects in `evidence-vault` are keyed by `{organizationId}/{workOrderId}/{uuid}.{ext}`. Do not purge `storage/uploads/` until all legacy local evidence files have been verified in `evidence-vault`.
