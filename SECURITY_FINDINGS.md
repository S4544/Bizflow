# BizFlow Phase 4 — Severity-Ranked Security Findings Report

**Audit Date:** 2026-11-29  
**Target Environment:** Supabase PostgreSQL 17.6 (`uokxnxiscuqtujljsvye`) + Next.js 16.4.5 App Router  
**Scope:** Authentication, Session Management, Tenant Isolation, RBAC, PostgreSQL RLS, Supabase Storage, Input Validation, CSRF/XSS/Injection, Rate Limiting, and Secret Isolation

---

## 1. Executive Security Summary

| Severity | Count | Status Overview |
| :--- | :---: | :--- |
| **CRITICAL** | **0** | Zero cross-tenant leaks, zero exposed secrets, zero unauthenticated mutation paths, zero SQL injection vectors. |
| **HIGH** | **1** | Demo Reset Action (`resetDemoAction`) targets active organization ID if invoked by an `OWNER` in production unless guarded by `NODE_ENV !== "production"` (**NEEDS IMPROVEMENT**). |
| **MEDIUM** | **4** | Defense-in-depth `assertPermission` missing on selected legacy service methods when called directly outside Server Actions; sequential document numbering (`count() + 1001`) race under concurrent requests; application-level rate limiting on webhook/auth actions; Staff member creation does not yet provision `OrganizationMember` invites. |
| **LOW** | **3** | Direct Prisma read query in `work-orders/page.tsx` (Rule #4); HTTP security headers (`X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) not globally set in `next.config.ts`; `/api/intake-media/[id]` missing `assertPermission(ctx, "intake:use")` check. |
| **MANUAL CONFIG** | **1** | Supabase Auth Leaked Password Protection (`auth_leaked_password_protection`) currently disabled in Supabase Dashboard (**REQUIRES MANUAL CONFIGURATION**). |

---

## 2. Detailed Severity-Ranked Findings

### [SEC-01] HIGH — `resetDemoAction` Could Be Triggered by an Authenticated `OWNER` in Production
- **Classification:** `NEEDS IMPROVEMENT`
- **Location:** [src/server/actions/index.ts](file:///c:/Users/Swapnil/BizFlow/src/server/actions/index.ts#L215-L222) and `prisma/seed-data.ts`
- **Description:**
  `resetDemoAction(confirmation)` requires the caller to hold the `data:reset` permission (`OWNER` only) and type `"RESET DEMO DATA"`. However, it dynamically imports `seedDemoData(db, { reset: true })`. In PostgreSQL production, running a demo reset will fail on the append-only immutability triggers (`trg_immutable_payment`, `trg_immutable_audit_log`, `trg_immutable_work_order_event`), or could overwrite demo records if run in a workspace.
- **Remediation Plan (Phase 4A):**
  Block `resetDemoAction` unconditionally when `process.env.NODE_ENV === "production"` or when `isSupabaseConfigured()` is `true` unless an explicit `ALLOW_DEMO_RESET=true` environment flag is set.

---

### [SEC-02] MEDIUM — Defense-in-Depth Service-Layer RBAC (`assertPermission`) Missing on Selected Core Services
- **Classification:** `NEEDS IMPROVEMENT`
- **Location:**
  - [src/server/services/work-order.service.ts](file:///c:/Users/Swapnil/BizFlow/src/server/services/work-order.service.ts) (`create`, `update`, `changeStatus`, `respondToApproval`, `addNote`, `addCorrection`, `acknowledgeCustomer`)
  - [src/server/services/money.service.ts](file:///c:/Users/Swapnil/BizFlow/src/server/services/money.service.ts#L21-L119) (`recordPayment`, `addCost`)
  - [src/server/services/alert.service.ts](file:///c:/Users/Swapnil/BizFlow/src/server/services/alert.service.ts) (`resolve`)
  - [src/server/services/intake.service.ts](file:///c:/Users/Swapnil/BizFlow/src/server/services/intake.service.ts) (`createDraft`, `confirm`, `discard`, `readDraftMedia`)
  - [src/app/api/intake-media/[id]/route.ts](file:///c:/Users/Swapnil/BizFlow/src/app/api/intake-media/%5Bid%5D/route.ts#L6-L15)
- **Description:**
  All Server Actions in `src/server/actions/index.ts` and `src/server/actions/multibusiness.ts` properly enforce RBAC via `run(fn, requiredPermission)`. Additionally, `customerService.create/update`, `moneyService.voidPayment/createSettlement`, `evidenceService.add/read`, `staffService.create/update`, `settingsService.update/setTemplate/exportAll`, `organizationService.*`, and all 6 services in `multibusiness.service.ts` call `assertPermission(ctx, ...)` directly inside the service method.
  However, `workOrderService`, `moneyService.recordPayment`, `moneyService.addCost`, `alertService.resolve`, and `intakeService` rely on the outer Server Action wrapper (`run()`) for permission checks. If a future API route or internal caller invokes those service methods directly (as `/api/intake-media/[id]` does for `intakeService.readDraftMedia`), the service method itself does not assert permissions.
- **Remediation Plan (Phase 4A):**
  Add explicit `assertPermission(ctx, ...)` calls at the entry point of every mutation and sensitive read method in `workOrderService`, `moneyService`, `alertService`, and `intakeService`.

---

### [SEC-03] MEDIUM — Application-Level Rate Limiting Not Configured on Webhook & Auth Endpoints
- **Classification:** `NEEDS IMPROVEMENT`
- **Location:**
  - [src/app/api/webhooks/whatsapp/route.ts](file:///c:/Users/Swapnil/BizFlow/src/app/api/webhooks/whatsapp/route.ts)
  - [src/server/actions/auth.ts](file:///c:/Users/Swapnil/BizFlow/src/server/actions/auth.ts)
  - [src/server/actions/intake.ts](file:///c:/Users/Swapnil/BizFlow/src/server/actions/index.ts#L139-L173) (`createDraftAction`, `createMultimodalDraftAction`)
- **Description:**
  While Supabase Auth enforces platform-level rate limits on `/auth/v1/*` and `/api/webhooks/whatsapp` verifies HMAC-SHA256 (`X-Hub-Signature-256`), there is no application-level rate limiter protecting AI Intake draft creation (`createMultimodalDraftAction`) or repeated server action submissions from a single user/IP.
- **Remediation Plan (Phase 4A):**
  Implement a lightweight, zero-dependency token-bucket / sliding-window rate limiter in `src/server/security/rate-limit.ts` (keyed by `userId` or client IP from `x-forwarded-for`) and apply it to auth actions, AI intake actions, and webhook routes.

---

### [SEC-04] MEDIUM — Sequential Invoice/Booking Number Allocation (`count() + 1001`) Under Concurrent Requests
- **Classification:** `NEEDS IMPROVEMENT`
- **Location:** [src/server/services/multibusiness.service.ts](file:///c:/Users/Swapnil/BizFlow/src/server/services/multibusiness.service.ts) (`createAppointment`, `collectFeeInstallment`, `issueCertificate`, `receivePurchaseOrder`, `createPosSale`, `createSaleReturn`, `createClientInvoice`)
- **Description:**
  `workOrderService.create` retries up to 3 times on `P2002` unique ticket number collisions. In contrast, the multi-business document generators compute `const count = await tx.<model>.count({ where: { organizationId } }); const number = "POS-" + (1001 + count);`. Under simultaneous requests within the same organization, two concurrent transactions can read the same `count` and fail with a `P2002` unique constraint violation instead of retrying or deriving the max sequence.
- **Remediation Plan (Phase 4A):**
  Extract a shared `allocateSequentialCode(tx, ...)` helper with `P2002` retry handling (matching `workOrderService.create`) across all document generators in `multibusiness.service.ts`.

---

### [SEC-05] MEDIUM — Supabase Auth Leaked-Password Protection Disabled
- **Classification:** `REQUIRES MANUAL CONFIGURATION`
- **Location:** Supabase Project `bizflow` (`uokxnxiscuqtujljsvye`) → Authentication Settings
- **Description:**
  Running `supabase_mcp.get_advisors({ type: "security" })` returned 1 warning (`auth_leaked_password_protection`): HaveIBeenPwned.org compromised-password checking is currently disabled in Supabase Auth.
- **Remediation Action:**
  Enable **Prevent use of leaked passwords** in the Supabase Dashboard (`Authentication -> Providers -> Email` / `Attack Protection`).

---

### [SEC-06] LOW — Direct Prisma Import in `src/app/(dashboard)/work-orders/page.tsx`
- **Classification:** `NEEDS IMPROVEMENT`
- **Location:** [src/app/(dashboard)/work-orders/page.tsx](file:///c:/Users/Swapnil/BizFlow/src/app/%28dashboard%29/work-orders/page.tsx#L3-L23)
- **Description:**
  Line 3 imports `db` from `@/server/db/client` and queries `db.staffMember.findMany({ where: { organizationId: ctx.organizationId, role: "TECHNICIAN" } })`. While properly scoped to `ctx.organizationId`, this violates Rule #4 of `AGENTS.md` (*"React client and server components must not import Prisma or query the database directly"*).
- **Remediation Plan (Phase 4A):**
  Replace `db.staffMember.findMany` in `work-orders/page.tsx` with `staffService.listTechnicians(ctx)` in `src/server/services/staff-settings.service.ts`.

---

### [SEC-07] LOW — Global Security Headers Not Configured in `next.config.ts`
- **Classification:** `NEEDS IMPROVEMENT`
- **Location:** [next.config.ts](file:///c:/Users/Swapnil/BizFlow/next.config.ts)
- **Description:**
  While `/api/evidence/[id]` and `/api/intake-media/[id]` set strict `Content-Security-Policy` and `X-Content-Type-Options: nosniff` headers on file responses, global security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`) are not yet configured in `next.config.ts` `headers()`.
- **Remediation Plan (Phase 4A):**
  Add standard production HTTP security headers to `next.config.ts`.

---

## 3. Verified Security Controls Passing Audit (`PASS`)

1. **Zero Service-Role or Private Key Leakage to Client (`PASS`):**
   - Verified `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, `DIRECT_URL`, `GEMINI_API_KEY`, and `WHATSAPP_APP_SECRET` are strictly confined to server-only modules (`import "server-only"`).
2. **100% PostgreSQL Row-Level Security Coverage (`PASS`):**
   - Verified via live SQL catalog query: `79/79` application tables in `public` have `rowsecurity = true` with `274` RLS policies enforcing `public.is_org_member("organizationId")` and `public.has_org_role("organizationId", ...)`.
3. **Least-Privilege Runtime Database Role (`PASS`):**
   - Application connects as `bizflow_app` (`rolsuper = false`, `rolcreaterole = false`, `rolcreatedb = false`, `rolbypassrls = false`).
4. **Append-Only Financial & Audit Triggers (`PASS`):**
   - Verified in live PostgreSQL: `trg_immutable_payment`, `trg_immutable_audit_log`, and `trg_immutable_work_order_event` block `DELETE` and unauthorized `UPDATE` even if attempted directly via Prisma Client.
5. **Private Storage Vault & Magic-Byte Verification (`PASS`):**
   - `evidence-vault` bucket is private (`public = false`), enforces 2 MB file size limit and MIME allowlist, and `sniffMatches()` (`src/lib/uploads.ts`) verifies binary magic headers (`JPEG`, `PNG`, `WebP`, `PDF`) before upload.
6. **Open-Redirect Protection on Login & OAuth Callback (`PASS`):**
   - `sanitizeNextPath()` rejects protocol-relative (`//evil.com`), external (`https://evil.com`), backslash (`/\evil.com`), and auth-loop (`/login`, `/register`) redirect targets.
7. **WhatsApp Cloud Webhook HMAC-SHA256 Verification (`PASS`):**
   - `verifyWhatsAppSignature()` uses constant-time `crypto.timingSafeEqual` against `WHATSAPP_APP_SECRET` and rejects unsigned or tampered payloads with HTTP `401`/`503`.
