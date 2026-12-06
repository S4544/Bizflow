# BizFlow AI Security & Privacy Architecture

## 1. Server-Side Execution & Secret Protection
- `src/server/ai/gemini-client.ts` and `src/server/ai/governance.ts` import `"server-only"`.
- `GEMINI_API_KEY` is read strictly from `process.env.GEMINI_API_KEY` on the server and never serialized to client components, API responses, or audit logs.
- `sanitizeAiErrorMessage()` strips API keys (`AIza...`), Bearer tokens, `x-goog-api-key` headers, and PostgreSQL connection strings from error messages before returning or logging them.

## 2. Authentication, RBAC & Multi-Tenant Isolation
- Every AI server action in `src/server/actions/ai.ts` runs through `run(fn, requiredPermission)`, which resolves the authenticated `RequestContext` server-side and enforces `assertPermission(ctx, permission)`:
  - `work_order:write` for Smart Work Order Assistant & Quotation Assistant
  - `work_order:read` for Customer Communication Assistant
  - `intake:use` for VoiceDesk Assistant & Document/Media Extraction
  - `reports:view` for Business Insights
  - `inventory:read` for Inventory Suggestions
  - `settings:manage` for AI Governance Settings
- `organizationId` is **never** accepted from browser payloads. Every database query filters strictly by `organizationId: ctx.organizationId`, reinforced by PostgreSQL Row-Level Security (RLS).

## 3. Data Minimization & PII Controls
- **Customer Communication Assistant:** Sends only customer first name (`minimizeCustomerName`), ticket number, status, device label, and formatted monetary totals — **never** full customer phone numbers, emails, street addresses, or passwords.
- **Business Insights & Inventory Suggestions:** Sends only aggregated non-PII KPIs and SKU stock counts.
- **Quotation Assistant:** Sends only tenant catalog IDs, labels, and stock counts; hallucinated or cross-tenant `catalogId` values are discarded server-side.

## 4. Prompt Injection & Output Validation
- All untrusted user text is passed through `sanitizePromptInput()` (strips null bytes, code fences, and fake `<system>`/`<instruction>` tags, enforces strict character caps) and wrapped inside explicit data delimiters (`<UNTRUSTED_INPUT>`, `<STAFF_NOTE>`).
- Every Gemini JSON response is strictly validated with Zod (`src/server/ai/schemas.ts`) before being returned to the UI. Malformed JSON or enum/type violations are rejected safely.

## 5. Abuse Prevention & Kill Switch
- Workspace admins (`OWNER`/`MANAGER`) can disable AI completely or toggle individual features at `/settings#ai-governance`.
- Per-organization daily limits, per-user hourly limits, and short-window duplicate payload guards prevent runaway loops or accidental spam.
- Every AI request and settings change records an append-only `AuditLog` entry.
