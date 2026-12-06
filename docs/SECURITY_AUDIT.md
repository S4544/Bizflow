# BizFlow — Application Security Audit (Phase 3)

## 1. Authentication & Session Security (Milestone 1)
- **Supabase Auth (`@supabase/ssr`):** Email/password registration, login, email verification, and password reset (`/login`, `/register`, `/forgot-password`, `/reset-password`, `/auth/callback`).
- **Route Protection (`src/middleware.ts`):** Unauthenticated requests to `/(dashboard)/*` redirect to `/login?next=<path>`, and unauthenticated requests to `/api/evidence/*` return `401 Unauthorized`. `/api/health` remains public for health checks.
- **Open-Redirect Prevention:** `sanitizeNextPath` (`src/lib/supabase/config.ts`) rejects absolute URLs, `//`, and `/\` paths on `/auth/callback`.
- **Service-Role Isolation:** `SUPABASE_SERVICE_ROLE_KEY` is used strictly inside `server-only` modules (`src/lib/supabase/admin.ts`) and never exposed to client bundles or `NEXT_PUBLIC_*`.

## 2. Multi-Tenant Isolation & Server-Side RBAC (Milestones 2 & 3)
- **Server-Resolved Tenant Context (`src/server/context.ts`):** `getContext()` resolves `userId`, `organizationId`, and `role` from the authenticated Supabase user + `OrganizationMember` table + validated `bf.activeOrgId` httpOnly cookie. Never trusts client-supplied `organizationId`.
- **Workspace Switching Guard (`organizationService.switchForUser`):** Rejects switching to any `organizationId` where the user lacks an `OrganizationMember` row (`403 FORBIDDEN`).
- **Server-Side RBAC (`src/server/auth/permissions.ts`):** Enforced in `run()` (`src/server/actions/helpers.ts`), critical services (`money.service.ts`, `staff-settings.service.ts`, `evidence.service.ts`), and `/api/evidence/[id]`:
  - **`OWNER`:** Full access including `data:reset` and `data:export`.
  - **`MANAGER`:** Full operations, `money:void_payment`, `money:settle_cash`, `staff:manage`, `settings:manage`, `data:export`; blocked from `data:reset`.
  - **`STAFF`:** Customers, work orders, payments, `money:add_cost`, `alert:resolve`, `intake:use`, `reports:view`; blocked from `money:void_payment`, `money:settle_cash`, `staff:manage`, `settings:manage`, `data:export`, `data:reset`.
  - **`RECEPTIONIST`:** Front-desk customers, work orders, `work_order:ack`, `money:record_payment`, `intake:use`; blocked from `money:add_cost`, `alert:resolve`, `reports:view`, `money:void_payment`, `money:settle_cash`, `staff:manage`, `settings:manage`.
  - **`TECHNICIAN`:** Assigned/operational work orders, status updates, evidence, `money:add_cost`, `money:record_payment`, `intake:use`; blocked from `work_order:ack`, `money:void_payment`, `money:settle_cash`, `staff:manage`, `settings:manage`, `reports:view`, `data:export`, `data:reset`.

## 3. PostgreSQL Row-Level Security & Immutability Triggers (Milestone 5)
- **RLS Enabled on All 20 Tables:** `Organization`, `OrganizationMember`, `BusinessProfile`, `Customer`, `Site`, `Asset`, `StaffMember`, `WorkOrder`, `WorkOrderEvent`, `WorkOrderEvidence`, `CustomerApproval`, `Payment`, `JobCost`, `CashSettlement`, `Alert`, `AIIntakeDraft`, `ServiceContract`, `ScheduledVisit`, `CommunicationLog`, `AuditLog`.
- **Hardened Helpers:** `public.is_org_member` and `public.org_role` use `SECURITY DEFINER` with `SET search_path = public` and `REVOKE EXECUTE ... FROM anon, PUBLIC`.
- **Immutability Triggers:**
  - `trg_immutable_work_order_event` & `trg_immutable_audit_log`: block all `UPDATE` and `DELETE`.
  - `trg_immutable_payment`: blocks `DELETE`, blocks modifying `amountPaise`/`kind`/`method`/`organizationId`/`workOrderId`/`customerId`, and only allows `RECORDED -> VOIDED` with `voidReason` >= 5 characters.
- **Live Attack Verification:** Verified with two live Supabase user JWTs that cross-tenant reads return 0 rows, cross-tenant inserts fail, `Payment` amount tampering fails, and valid `VOIDED` transitions succeed.

## 4. Private Storage Security (Milestone 6)
- **Private Bucket (`evidence-vault`):** `public = false`, `file_size_limit = 2MB`, MIME allowlist (`image/jpeg`, `image/png`, `image/webp`, `application/pdf`, `text/plain`).
- **Storage RLS:** `storage.objects` policies enforce `is_org_member((storage.foldername(name))[1])` on `{organizationId}/{workOrderId}/{uuid}.{ext}`.
- **Live Attack Verification:** Verified Owner B cannot upload into or download from Owner A's `evidence-vault` prefix.
