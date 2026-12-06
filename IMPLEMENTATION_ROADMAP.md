# BizFlow Phase 4 — Phased Implementation Roadmap

**Audit Date:** 2026-11-29  
**Last Updated:** 2026-11-29 (Phase 4A Completed & Verified · Waiting for Approval Before Phase 4B)  
**Architectural Principles:** Modular Monolith (`AGENTS.md` Rule #1) · TypeScript Strict Mode (Rule #2) · Pure Domain Calculations in Paise (Rules #3 & #13) · No Direct Prisma in Components (Rule #4) · Mandatory Zod Validation & Audit Events (Rules #5 & #9) · Honest Integration Boundaries (Rule #11)

This roadmap sequences all findings from [PHASE_4_AUDIT_REPORT.md](file:///c:/Users/Swapnil/BizFlow/PHASE_4_AUDIT_REPORT.md), [SECURITY_FINDINGS.md](file:///c:/Users/Swapnil/BizFlow/SECURITY_FINDINGS.md), and [PRODUCTION_BLOCKERS.md](file:///c:/Users/Swapnil/BizFlow/PRODUCTION_BLOCKERS.md) into four reviewable phases.

---

## Phase 4A — Zero-Schema Security, Reliability & Architecture Hardening [COMPLETED — 2026-11-29]
*(Zero database schema migrations executed; 100% backward-compatible with live Supabase PostgreSQL; see [PHASE_4A_IMPLEMENTATION_REPORT.md](file:///c:/Users/Swapnil/BizFlow/PHASE_4A_IMPLEMENTATION_REPORT.md))*

1. **[DONE] Guard `resetDemoAction` in Production (`SEC-01` / `BLK-01`):**
   - Implemented `assertDemoResetAllowed()` in `src/server/actions/helpers.ts` and enforced it in `resetDemoAction` (`src/server/actions/index.ts`) to throw `AppError(..., "FORBIDDEN")` whenever `process.env.NODE_ENV === "production"` or `isSupabaseConfigured()` is `true` (unless `process.env.ALLOW_DEMO_RESET === "true"`).
2. **[DONE] Enforce Defense-in-Depth Service-Layer RBAC (`SEC-02` / `BLK-02`):**
   - Added explicit `assertPermission(ctx, ...)` calls inside `workOrderService` (`create`, `update`, `changeStatus`, `respondToApproval`, `addNote`, `addCorrection`, `acknowledgeCustomer`), `moneyService` (`recordPayment`, `addCost`), `alertService` (`resolve`), `customerService` (`create`, `update`), `intakeService`, and `/api/intake-media/[id]/route.ts`.
3. **[DONE] Eliminate Direct Prisma Import in `work-orders/page.tsx` (`SEC-06` / `BLK-03`):**
   - Added `staffService.listTechnicians(ctx)` to `src/server/services/staff-settings.service.ts` and removed `import { db } from "@/server/db/client"` from `src/app/(dashboard)/work-orders/page.tsx`.
4. **[DONE] Collision-Safe Sequential Document Numbering, Atomic Stock Updates & Sliding-Window Rate Limiter (`SEC-03`, `SEC-04` / `BLK-04`):**
   - Added `nextSequentialCode()` + `withUniqueCodeRetry()` and atomic `{ increment }` / guarded `{ decrement }` inventory updates in `src/server/services/multibusiness.service.ts` across `APT-`, `FEE-`, `CERT-`, `PO-`, `GRN-`, `POS-`, `RET-`, and `INV-`.
   - Added zero-dependency sliding-window + PostgreSQL `AuditLog` distributed rate limiting (`src/server/security/rate-limit.ts`) on auth actions, AI intake actions, and `/api/webhooks/whatsapp`.
5. **[DONE] Custom Next.js Error/Loading Boundaries, Server-Side Pagination & Global Security Headers (`SEC-07` / `BLK-05`):**
   - Created `src/app/error.tsx`, `src/app/not-found.tsx`, `src/app/(dashboard)/error.tsx`, and `src/app/(dashboard)/loading.tsx`.
   - Configured `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and `Strict-Transport-Security` in `next.config.ts`.
   - Added server-side pagination to `/customers` (`customerService.listPaginated`) and `/invoices` (`invoiceInventoryService.listInvoices`), and resilient connection pool defaults (`connection_limit >= 10`, `pool_timeout >= 30`, `transactionOptions`) in `src/server/db/client.ts`.

---

## Phase 4B — Subscription & Multi-User Invitation Architecture (Additive Schema Migration)
*(Requires explicit approval before running additive Prisma + Supabase RLS migration)*

1. **Additive PostgreSQL Schema & RLS Policies:**
   - `SubscriptionPlan`: plan code, name, monthly/annual price in integer paise, trial days, branch/staff/work-order/storage quotas, enabled modules JSON.
   - `OrganizationSubscription`: `organizationId`, `planId`, status (`TRIALING`, `ACTIVE`, `PAST_DUE`, `GRACE_PERIOD`, `CANCELED`, `EXPIRED`), `trialStartsAt`, `trialEndsAt`, `currentPeriodStart`, `currentPeriodEnd`, `gracePeriodEndsAt`, `cancelAtPeriodEnd`, `canceledAt`, `gatewayProvider` (`MANUAL`, `RAZORPAY`, `STRIPE`), `gatewayCustomerId`, `gatewaySubscriptionId`.
   - `SubscriptionInvoice`: append-only billing history in integer paise.
   - `OrganizationUsageCounter`: monthly usage counters (`workOrdersCreated`, `invoicesIssued`, `aiIntakeCalls`, `storageBytesUsed`).
   - `OrganizationInvitation`: token-based staff invitation (`organizationId`, `email`, `role`, `branchId`, `tokenHash`, `expiresAt`, `acceptedAt`, `invitedBy`) allowing invited staff to claim an `OrganizationMember` seat upon registration/login.
2. **Pure Subscription Domain Calculation Engine (`src/domain/calculations/subscription.ts`):**
   - Pure integer-paise functions for trial countdown, grace-period entitlement checks, prorated plan calculations, and usage quota enforcement (keeping expired workspaces read-only + exportable so customer financial data is never held hostage).
3. **Disconnected Payment Gateway Adapter Boundary (`src/server/adapters/payment-gateway.adapter.ts`):**
   - Honest adapter boundary for Razorpay / Stripe checkout & webhook signature verification that remains clearly labeled as `MANUAL / DISCONNECTED` until live merchant keys are configured.
4. **Workspace Billing & Staff Invitation UI (`/settings` & `/staff`):**
   - Subscription status card, plan comparison, usage meter bars, billing history table, and staff email invite + claim screen (`/invite/[token]`).

---

## Phase 4C — Pagination & High-Volume Dataset Optimization

1. **Server-Side Pagination for Customers & Unified Invoices:**
   - Extend `customerService.list` (`/customers`) and `invoiceInventoryService.listInvoices` (`/invoices`) with `page`, `pageSize` (default `25`), and total count metadata (matching `/work-orders`).
2. **Bounded Overview Queries in `multibusiness.service.ts`:**
   - Apply bounded `take` limits and aggregate SQL (`groupBy` / `aggregate`) for KPI cards in `repairDomainService`, `homeServicesDomainService`, `salonDomainService`, `coachingDomainService`, `retailDomainService`, and `agencyDomainService` so dashboards stay fast (<100ms query time) even when an organization grows beyond 10,000 transactions.

---

## Phase 4D — Vertical Depth Enhancements

1. **Business 1 (Repair):** Add `WarrantyClaim` logging form on `/verticals/repair` against active warranties.
2. **Business 2 (Home Services):** Add 1-click "Complete Visit & Spawn Next AMC Ticket" action on `/verticals/home-services`.
3. **Business 3 (Salon):** Add customer `ServicePackage` assignment and session redemption (`PackageRedemption`) + stylist commission payout marking (`EARNED -> PAID`) on `/verticals/salon`.
4. **Business 4 (Coaching):** Add full-batch bulk attendance checkbox grid and printable fee receipt / completion certificate views on `/verticals/coaching`.
5. **Business 5 (Retail):** Add multi-item POS cart builder and partial credit/khata balance collection on `/verticals/retail`.
6. **Business 6 (Agency):** Add 1-click `Lead -> Client + Project` conversion and `Mark Client Invoice Paid` settlement action on `/verticals/agency`.
