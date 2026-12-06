# AGENTS.md — BizFlow Architecture & Development Rules

These rules are permanent project guidelines for all agents, contributors, and automated tooling working in BizFlow:

1. **Modular Monolith Architecture**:
   BizFlow is built as a single deployable modular monolith. Do not introduce microservices, distributed queues, or premature service meshes.
2. **TypeScript Strict Mode**:
   TypeScript strict mode (`"strict": true`) is mandatory. No untyped `any` without strict justification.
3. **Domain Calculation Isolation**:
   All business calculations (especially money, margins, balances, and technician cash reconciliation) must reside in pure domain services (`src/domain/calculations/`). They must never be implemented inline inside UI components.
4. **No Direct Prisma in Components**:
   React client and server components must not import Prisma or query the database directly. Database queries and transactions are strictly encapsulated in `src/server/services/` and `src/server/repositories/`.
5. **Form & Action Validation with Zod**:
   Every input received from forms, API routes, or server actions must be validated using Zod schemas (`src/server/validation/schemas.ts`).
6. **Zero Secrets in Frontend**:
   Never expose database credentials, future AI keys (Gemini), or messaging tokens to client-side code. All third-party adapters run server-side only.
7. **Never Trust Browser Organization ID**:
   The tenant/organization scope is always resolved server-side from request context. Never accept an `organizationId` from client form payloads or query parameters.
8. **Preserve Financial & Activity History**:
   Never silently delete financial records, payments, or activity logs. Payments may only be reversed/voided with an explicit reason and an audit event. Job history is append-only.
9. **Mandatory Audit Events**:
   Every significant business event (job creation, status update, payment, void, cost, settlement, alert resolution) must record an audit event.
10. **Template-Driven Workflows**:
    Workflow stages, completion criteria, and warranties are defined in workflow templates (`src/templates/`), not scattered throughout conditional checks in UI components.
11. **Honest Integration Boundaries**:
    Never pretend a mock or demo parser is an external production integration. Stubbed integrations (Gemini, WhatsApp) must be clearly labeled as disconnected adapters until live credentials and webhooks are configured.
12. **Minimal Dependencies**:
    Do not introduce unrequested third-party packages. Pin versions and use built-in Node.js / React capabilities wherever possible.
13. **Financial Precision & Automated Testing**:
    All monetary amounts must be stored and computed in integer paise (1 INR = 100 paise). Automated tests must cover all financial and cash settlement calculations.
