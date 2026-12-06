# BizFlow — Known Limitations (Phase 2)

This document records honest architectural, security, and functional boundaries of the current local single-workspace SQLite phase.

## 1. Authentication, Authorization & Multi-Tenancy
- **No Real Authentication (Demo Context):** `src/server/context.ts` resolves `getContext()` by selecting the first `Organization` in SQLite. There is no user login, password hashing, session cookie, or JWT verification yet.
- **No Role-Based Access Control (RBAC) Enforcement:** All UI actions and server actions execute as `"Demo Owner Workspace"`. Role fields (`OWNER`, `MANAGER`, `TECHNICIAN`, `RECEPTIONIST`) exist in `StaffMember` and are enforced for job assignment and settlement receiver validation, but there is no per-user login session enforcing who can trigger `resetDemoAction` or `exportDataAction`.
- **No Multi-Tenant Isolation Beyond `organizationId` Scoping:** All repository and service queries filter by `ctx.organizationId` resolved server-side (never trusted from client input), but SQLite has no Row-Level Security (RLS). True multi-tenant isolation requires Supabase/PostgreSQL Auth + RLS.

## 2. Disconnected External Integrations
- **VoiceDesk AI Parser:** Uses deterministic regex and keyword matching (`src/features/voice-desk/intake-parser.ts`). External Gemini multimodal API is intentionally disconnected (`connected: false` boundary).
- **WhatsApp Messaging:** `whatsappProvider` in `src/server/services/intake.service.ts` is explicitly disconnected (`connected: false`) and throws if `send()` is called.
- **Local File Storage:** Evidence uploads are stored on local disk (`storage/uploads/`) with UUID filenames, 2MB cap, and magic-byte sniffing. Production requires private object storage (e.g., Supabase Storage) with signed URLs.

## 3. Operational & Financial Edge Cases
- **Post-Settlement Cash Payment Voiding:** Voiding a `CASH` payment *after* a technician has already settled that cash can cause `awaitingSettlementPaise` to become negative, which is surfaced in MoneyGuard rather than silently adjusted.
- **Customer List Pagination:** `workOrderService.list` is paginated, whereas `customerService.list` returns all matching customers without pagination (suitable for small/medium local datasets; should be paginated before large-scale multi-tenant rollout).
- **Date Range Boundaries:** `src/lib/date-range.ts` computes day boundaries using server-local time (`new Date(y, m, d)`), which assumes single-timezone local/IST operation until per-organization timezone settings are added.
- **Demo Reset Side Effects:** `resetDemoAction` clears all organization operational rows (preserving audit intent) and re-seeds demo data, but does not delete previously uploaded files in `storage/uploads/`.
- **Phase 1 Test Residue in `dev.db`:** Two `"Test Customer Lifecycle"` records remain in `prisma/dev.db` from Phase 1 tests that ran before isolated `test.db` was configured. They were intentionally preserved to respect the no-deletion rule for financial/customer history.

## 4. Internationalization (i18n)
- **Partial Hindi & Marathi Coverage:** Core navigation, labels, and common terms are translated in `src/i18n/messages/hi.json` and `src/i18n/messages/mr.json`, with automatic fallback to English (`en.json`) for newer or detailed strings.

## 5. Browser E2E Coverage
- `@playwright/test` is installed in `devDependencies`, but no Playwright browser binaries or E2E test specs have been configured or executed in this phase.
