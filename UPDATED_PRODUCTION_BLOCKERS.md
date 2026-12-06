# BizFlow — Updated Production Blockers & Commercial Launch Status (Post-Phase 4A)

**Last Updated:** 2026-11-29 (Post-Phase 4A Implementation & Verification)

---

## 1. Critical Runtime / Data-Integrity Blockers (`FAILED`)

- **None (`0`).**

---

## 2. Pre-Launch Code Hardening Blockers (`BLK-01` through `BLK-05`) — ALL RESOLVED

All five pre-launch code hardening items identified in the Phase 4 audit have been resolved and verified in Phase 4A:

| ID | Blocker Description | Previous Status | Current Status | Verification Reference |
| :--- | :--- | :---: | :---: | :--- |
| **BLK-01** | Production & Cloud Workspace Guard on `resetDemoAction` | `NEEDS IMPROVEMENT` | **RESOLVED (`PASS`)** | `src/server/actions/helpers.ts` (`assertDemoResetAllowed`), tested in `tests/integration/phase4a-security-reliability.test.ts` |
| **BLK-02** | Defense-in-Depth Service-Layer `assertPermission` | `NEEDS IMPROVEMENT` | **RESOLVED (`PASS`)** | `workOrderService`, `moneyService`, `alertService`, `customerService`, `/api/intake-media/[id]`, tested in `phase4a-security-reliability.test.ts` & `postgres-runtime-cutover.test.ts` |
| **BLK-03** | Remove Direct Prisma Import from `work-orders/page.tsx` | `NEEDS IMPROVEMENT` | **RESOLVED (`PASS`)** | `staffService.listTechnicians(ctx)`, verified in `phase4a-security-reliability.test.ts` |
| **BLK-04** | Collision-Safe Sequential Document Numbering, Atomic Stock Updates & Rate Limiting | `NEEDS IMPROVEMENT` | **RESOLVED (`PASS`)** | `withUniqueCodeRetry` + atomic `{ increment }`/`{ decrement }` in `multibusiness.service.ts` + `src/server/security/rate-limit.ts` |
| **BLK-05** | Custom Next.js Error/Loading Boundaries & Global HTTP Security Headers | `NEEDS IMPROVEMENT` | **RESOLVED (`PASS`)** | `src/app/error.tsx`, `src/app/not-found.tsx`, `src/app/(dashboard)/error.tsx`, `src/app/(dashboard)/loading.tsx`, `next.config.ts` |

---

## 3. Commercial SaaS Feature Modules Deferred to Phase 4B (`NOT IMPLEMENTED`)

Per the strict Phase 4A execution boundary (no database schema migrations in Phase 4A), the following two commercial SaaS schema expansions remain queued for **Phase 4B** upon explicit owner approval:

| ID | Commercial SaaS Module | Classification | Required Phase |
| :--- | :--- | :---: | :--- |
| **COM-01** | **Subscription & Usage Quota Engine** (`SubscriptionPlan`, `OrganizationSubscription`, `SubscriptionInvoice`, `OrganizationUsageCounter`) | `NOT IMPLEMENTED` | **Phase 4B** (Additive PostgreSQL schema migration + RLS + pure entitlement engine) |
| **COM-02** | **Email-Based Multi-User Staff Workspace Invitation (`OrganizationInvitation`)** | `NOT IMPLEMENTED` | **Phase 4B** (Additive PostgreSQL table + token claim flow creating `OrganizationMember` rows for invited staff) |

---

## 4. Manual Operator & Dashboard Configurations (`REQUIRES MANUAL CONFIGURATION`)

| ID | Configuration Item | Classification | Operator Action Required |
| :--- | :--- | :---: | :--- |
| **CFG-01** | **Supabase Auth Leaked-Password Protection** | `REQUIRES MANUAL CONFIGURATION` | In Supabase Dashboard (`uokxnxiscuqtujljsvye`) → **Authentication** → **Attack Protection** (or **Providers → Email**), toggle **Prevent use of leaked passwords** (HaveIBeenPwned.org screening) **ON**. |
| **CFG-02** | **Custom Production SMTP in Supabase Auth** | `REQUIRES MANUAL CONFIGURATION` | Configure a production transactional SMTP provider (Resend, AWS SES, Postmark, or SendGrid) in Supabase Dashboard → **Authentication** → **SMTP Settings** before opening high-volume public sign-ups. |
| **CFG-03** | **Optional Third-Party AI & WhatsApp Credentials** | `REQUIRES MANUAL CONFIGURATION` | Set `GEMINI_API_KEY` and `WHATSAPP_APP_SECRET` / `WHATSAPP_ACCESS_TOKEN` / `WHATSAPP_VERIFY_TOKEN` in production `.env` when ready to enable live Gemini multimodal extraction and Meta WhatsApp Cloud outbound/media calls. |
