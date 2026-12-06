# Contributing to BizFlow

Thank you for contributing to **BizFlow**. BizFlow is a real multi-tenant SaaS product — every change must preserve tenant isolation, financial precision, and auditability.

## Core Engineering Rules (Mandatory)
All contributors must follow [AGENTS.md](AGENTS.md):
1. **Modular Monolith:** Keep features cleanly separated under `src/domain/`, `src/server/`, and `src/features/`. Do not introduce unnecessary microservices.
2. **TypeScript Strict Mode:** `"strict": true` is mandatory. Avoid untyped `any`.
3. **Pure Integer-Paise Financial Math:** Store and compute all money in integer paise (`1 INR = 100 paise`) inside `src/domain/calculations/`. Never compute financial totals inline inside React components.
4. **No Direct Prisma in Components:** Database access belongs exclusively in `src/server/services/` and `src/server/repositories/`.
5. **Zod Input Validation:** Validate every Server Action, API route, and form payload with Zod.
6. **Zero Frontend Secrets:** Never expose database URLs, Supabase service-role keys, Gemini keys, or Meta/Razorpay secrets in client code or `NEXT_PUBLIC_*` variables.
7. **Server-Resolved Tenant Scope:** Always resolve `organizationId` from server session context (`getContext()`), never from client form fields or query strings.
8. **Append-Only Financial & Audit History:** Never silently delete payments, financial records, or job history. Record an `AuditLog` entry for every significant mutation.
9. **Honest Integration Boundaries:** Never disguise mock or deterministic fallback output as live third-party API output.

## Local Setup & Workflow
1. Copy `.env.example` to `.env` and configure local credentials (never commit `.env`).
2. Create a feature branch from `main`: `git checkout -b feat/your-feature-name`.
3. Implement changes with unit and/or integration tests in `tests/`.
4. Run all quality checks before opening a Pull Request:
   ```bash
   npm run typecheck
   npm run lint
   npm test
   npx next build --webpack
   ```

## Pull Request Guidelines
- Keep PRs focused, small, and easy to review.
- Fill out the Pull Request template completely (including security, RLS, and financial-impact checks).
- Never commit `.env`, `prisma/*.db`, `backups/`, `debug.log`, or local media scratch folders.
- Do not modify production database schemas or RLS policies without explicit architectural review and approval.
