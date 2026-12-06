# BizFlow — System Architecture

## 1. Architectural Philosophy

BizFlow is designed as a **Modular Monolith** optimized for reliability, operational simplicity, and developer velocity.

```
┌─────────────────────────────────────────────────────────────────┐
│                       Next.js App Router                        │
│               Server Components & Client Islands                │
└──────────────┬───────────────────────────────────┬──────────────┘
               │                                   │
               ▼                                   ▼
┌───────────────────────────────┐ ┌───────────────────────────────┐
│      Server Actions / APIs    │ │          i18n Engine          │
│   (Context, Zod Validation)   │ │       (en, hi, mr JSON)       │
└──────────────┬────────────────┘ └───────────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────────────────────────────┐
│                      Application Services                       │
│    (Customer, WorkOrder, Money, Alert, Evidence, Staff, Intake) │
└──────────────┬───────────────────────────────────┬──────────────┘
               │                                   │
               ▼                                   ▼
┌───────────────────────────────┐ ┌───────────────────────────────┐
│      Pure Domain Layer        │ │       Workflow Templates      │
│  - Integer paise math         │ │  - Repair, RO, AC, Install   │
│  - Cash reconciliation        │ │  - Status graphs & warranties │
│  - Pure alert rule evaluation │ └───────────────────────────────┘
└──────────────┬────────────────┘
               │
               ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Data Persistence Layer                       │
│       Prisma ORM Client (SQLite dev / Supabase Postgres target) │
└─────────────────────────────────────────────────────────────────┘
```

## 2. Directory Layout & Boundaries

- **`src/domain/`**: Pure functions without external I/O.
  - `calculations/`: Currency arithmetic (`money.ts`), cash positions (`cash.ts`).
  - `policies/`: Deterministic alert rule evaluation (`alert-rules.ts`).
  - `validations/`: Phone normalization (`phone.ts`).
  - `models/`: Domain constants and shared types (`constants.ts`).
- **`src/server/`**: Server-only operations (`import "server-only"`).
  - `context.ts`: Tenant request resolution (`organizationId`). Never trusts client input.
  - `db/client.ts`: Singleton Prisma client.
  - `services/`: Business services wrapping atomic database transactions (`$transaction`).
  - `validation/schemas.ts`: Zod validation schemas for all inputs.
  - `actions/`: Next.js Server Actions with centralized error masking and audit logging.
- **`src/templates/`**: Workflow definitions:
  - `repair/`, `ro-service/`, `ac-service/`, `installation/`.
  - Configures stages, terminal completion statuses, and default warranty periods.
- **`src/features/`**: Feature-scoped UI components and interactive forms.
- **`src/components/`**: Reusable design primitives (Buttons, Cards, Tables, Forms) and AppShell.
- **`src/i18n/`**: Centralized locale messages (`en.json`, `hi.json`, `mr.json`) with automatic English fallback.
