# Security Policy

## Supported Versions
BizFlow is currently in private pre-launch development (`0.x`). Security fixes are applied directly to the `main` branch.

## Reporting a Vulnerability
If you discover a security vulnerability in BizFlow (such as tenant isolation bypass, RBAC flaw, RLS misconfiguration, credential exposure, or injection risk):
1. **Do not** open a public GitHub issue or post exploit details publicly.
2. Contact the repository owner privately with:
   - Affected file path, route, or table
   - Steps to reproduce (using test data only — never real customer records)
   - Potential impact assessment
3. We aim to acknowledge reports within 48 hours and remediate critical issues promptly.

## Security Architecture Highlights
- **Multi-Tenant Isolation:** Every database query filters by server-resolved `ctx.organizationId` and is backed by PostgreSQL Row-Level Security (RLS) across all 79 tables (274 policies).
- **Server-Side RBAC:** 5 roles (`OWNER`, `MANAGER`, `STAFF`, `RECEPTIONIST`, `TECHNICIAN`) enforced server-side via `assertPermission()` on Server Actions and Services.
- **Secret Management:** All sensitive credentials (`DATABASE_URL`, `DIRECT_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `WHATSAPP_APP_SECRET`, `WHATSAPP_TOKEN_ENCRYPTION_KEY`, `RAZORPAY_*`) live strictly in server-only environment variables.
- **Media Upload Hardening:** Uploaded images, audio, and PDFs are validated via binary magic-byte inspection and stored in private Supabase Storage (`evidence-vault`).
- **AI Safety:** Server-only `@google/genai` client, prompt-injection sanitization, PII minimization, strict Zod output validation, per-org/per-user quotas, and human-approval-only mutations.

## Credential Exposure & Rotation Policy
If any secret is ever suspected of exposure:
1. Rotate the credential immediately in the provider console (Supabase, Google AI Studio, Meta Developer Portal, or Razorpay).
2. Update production host secrets and local `.env`.
3. Never commit secrets to Git; use GitHub Secret Scanning and Push Protection on the repository.
