# BizFlow Phase 4 — Production Blockers & Commercial Launch Prerequisites

**Audit Date:** 2026-11-29  
**Current Core Operations Status:** **READY FOR CONTROLLED PILOT / EARLY ACCESS** (`0` critical security or database integrity failures)  
**Commercial SaaS Launch Status:** Requires completion of the items below depending on commercial launch tier.

---

## 1. Critical Runtime / Data-Integrity Blockers (`FAILED`)

- **None (`0`).**
  - Supabase PostgreSQL 17.6 (`uokxnxiscuqtujljsvye`) is live and verified with 79 RLS-protected tables, 274 policies, append-only financial/audit triggers, least-privilege `bizflow_app` role, private storage bucket `evidence-vault`, and 100% passing unit, integration, and live PostgreSQL runtime cutover tests.

---

## 2. Pre-Launch Code Hardening Blockers (`NEEDS IMPROVEMENT`)

Before onboarding untrusted external public tenants at scale, the following 5 low-risk code hardening items should be completed (all scoped in **Phase 4A** of [IMPLEMENTATION_ROADMAP.md](file:///c:/Users/Swapnil/BizFlow/IMPLEMENTATION_ROADMAP.md)):

| ID | Item | Classification | Why It Matters for Commercial Launch |
| :--- | :--- | :---: | :--- |
| **BLK-01** | **Production Guard on `resetDemoAction`** | `NEEDS IMPROVEMENT` | Prevents an authenticated workspace `OWNER` from invoking the demo data reset action in a live production environment (`src/server/actions/index.ts`). |
| **BLK-02** | **Defense-in-Depth Service-Layer `assertPermission`** | `NEEDS IMPROVEMENT` | Ensures `workOrderService`, `moneyService.recordPayment/addCost`, `alertService.resolve`, and `intakeService` assert RBAC permissions inside the service methods themselves (matching `customerService`, `staffService`, `settingsService`, and `multibusiness.service.ts`), plus `/api/intake-media/[id]`. |
| **BLK-03** | **Remove Direct Prisma Import from `work-orders/page.tsx`** | `NEEDS IMPROVEMENT` | Restores 100% compliance with `AGENTS.md` Rule #4 (*"No Direct Prisma in Components"*) by moving the technician filter query into `staffService.listTechnicians(ctx)`. |
| **BLK-04** | **Collision-Safe Sequential Document Numbering & Rate Limiting** | `NEEDS IMPROVEMENT` | Replaces `count() + 1001` in `multibusiness.service.ts` (`POS-`, `APT-`, `FEE-`, `INV-`, `PO-`, `GRN-`, `RET-`, `CERT-`) with a `P2002` retry loop (matching `workOrderService.create`) and adds sliding-window rate limiting on auth, webhook, and AI intake endpoints. |
| **BLK-05** | **Custom Next.js Error & Loading Boundaries + Security Headers** | `NEEDS IMPROVEMENT` | Adds `src/app/error.tsx`, `src/app/not-found.tsx`, `src/app/(dashboard)/loading.tsx`, and global HTTP security headers (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`) in `next.config.ts`. |

---

## 3. Commercial SaaS Feature Prerequisites (`NOT IMPLEMENTED`)

If commercial launch requires paid self-serve subscriptions and multi-user staff login accounts per organization, the following 2 architectural modules must be implemented (scoped in **Phase 4B** and **Phase 4C** of [IMPLEMENTATION_ROADMAP.md](file:///c:/Users/Swapnil/BizFlow/IMPLEMENTATION_ROADMAP.md)):

| ID | Feature Module | Classification | Commercial Impact |
| :--- | :--- | :---: | :--- |
| **COM-01** | **Subscription & Quota Enforcement Engine** (`SubscriptionPlan`, `OrganizationSubscription`, `SubscriptionInvoice`, `OrganizationUsageCounter`) | `NOT IMPLEMENTED` | Needed to enforce 14-day free trials, monthly/annual plans, branch/staff/job usage limits, grace periods, and billing history. *(Note: Live payment collection remains gated until Razorpay/Stripe credentials are provided).* |
| **COM-02** | **Email-Based Multi-User Staff Workspace Invitation (`OrganizationInvitation`)** | `NOT IMPLEMENTED` | Currently, `/staff` creates operational `StaffMember` records, and an owner can create multiple workspaces. To let a receptionist or technician log in with their own email/password into the owner's workspace, an invitation token + claim flow creating an `OrganizationMember` row for the invited user is required. |

---

## 4. Manual Operator & Environment Prerequisites (`REQUIRES MANUAL CONFIGURATION`)

These items cannot be fabricated in code and require owner/operator configuration in external dashboards:

| ID | Configuration Item | Classification | Operator Action Required |
| :--- | :--- | :---: | :--- |
| **CFG-01** | **Supabase Auth Leaked-Password Protection** | `REQUIRES MANUAL CONFIGURATION` | Enable **Prevent use of leaked passwords** (HaveIBeenPwned.org screening) in Supabase Dashboard → Project `uokxnxiscuqtujljsvye` → Authentication → Attack Protection / Providers → Email. |
| **CFG-02** | **Custom SMTP Provider in Supabase Auth** | `REQUIRES MANUAL CONFIGURATION` | Supabase's built-in default email sender has a strict hourly rate limit (~2–4 emails/hour) intended only for development. Before public sign-ups go live, configure a production SMTP provider (Resend, AWS SES, Postmark, or SendGrid) in Supabase Dashboard → Authentication → SMTP Settings. |
| **CFG-03** | **Optional Third-Party AI & WhatsApp Credentials** | `REQUIRES MANUAL CONFIGURATION` | Set `GEMINI_API_KEY` (for live multimodal Gemini voice/image intake) and `WHATSAPP_APP_SECRET`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_VERIFY_TOKEN` (for live Meta WhatsApp Cloud API webhooks) in production `.env`. Until set, BizFlow operates cleanly in deterministic multilingual fallback mode. |
