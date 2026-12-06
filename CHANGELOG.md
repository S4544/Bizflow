# Changelog

All notable changes to **BizFlow** are documented in this file.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and Semantic Versioning (`MAJOR.MINOR.PATCH`).

## [Unreleased]
### Added
- Professional GitHub repository readiness package (`README.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `SECURITY.md`, GitHub Actions CI, Dependabot, PR/Issue templates, and hardened `.gitignore` / `.env.example`).
- Multi-tenant Individual-Business-Number WhatsApp Cloud API architectural specification (`docs/WHATSAPP_MULTI_TENANT_PLAN.md`).

## [0.5.0] — AI Engineering & Google Gemini Integration
### Added
- Official Google Gemini SDK (`@google/genai`) server-only client (`src/server/ai/gemini-client.ts`) with `AbortController` timeouts, `maxOutputTokens`, JSON mode, transient retry, and secret-safe error sanitization.
- Strict Zod AI input/output schemas, prompt-injection sanitization, and PII minimization (`src/server/ai/schemas.ts`).
- Organization-scoped AI Governance, Quotas & Monitoring (`src/server/ai/governance.ts`) persisted in RLS-protected `OrganizationModule("ai_assistant_config")` + append-only `AuditLog`.
- Pure integer-paise quotation calculator (`src/domain/calculations/quotation.ts`).
- Seven human-approved workflow AI assistants (`src/server/services/ai-assistant.service.ts` + `src/features/ai/ai-panels.tsx`):
  - Smart Work Order Assistant (`/work-orders/new`)
  - VoiceDesk Note Rewriter & Reply Drafter (`/voice-desk`)
  - Customer Communication Drafts (`/work-orders/[id]`)
  - Business Insights & Trend Explainer (`/command-centre`)
  - Catalog-Grounded Quotation Assistant (`/work-orders/[id]`)
  - Document & Media Intake Extraction (`/voice-desk`)
  - Inventory & Restock Advisor (`/inventory`)
- Admin AI Governance & Monitoring panel in `/settings#ai-governance`.
- AI unit, integration, RBAC, and multi-tenant isolation test suites (`tests/unit/ai-assistant-core.test.ts`, `tests/integration/ai-assistant-security.test.ts`).
- Comprehensive AI documentation suite (`docs/ai/*`).

## [0.4.0] — Master SaaS Completion & Phase 4A Security Hardening
### Added
- Multi-tenant staff invitations, member role updates, and sole-owner protection (`/staff`, `/invite`).
- SaaS subscription plans, quotas, entitlements, and Razorpay HMAC-SHA256 webhook reconciliation (`/billing`).
- Partner & Supplier Ledgers and Executive Owner Command Centre (`/partners`, `/command-centre`) separating equity profit distributions from operating expenses.
- Sliding-window & PostgreSQL-backed rate limiting (`src/server/security/rate-limit.ts`).
- Marketing & Auth UI polish including responsive homepage hero and Playwright E2E suites across Desktop, Tablet, and Mobile.

## [0.3.0] — Supabase PostgreSQL Runtime Cutover & Multi-Tenant RLS
### Added
- Full cutover from local SQLite to Supabase PostgreSQL 17 with 79 tables and 274 Row-Level Security (RLS) policies.
- Private Supabase Storage (`evidence-vault`) integration for work-order and intake media with magic-byte validation.
- Live PostgreSQL runtime verification suite (`vitest.postgres.config.ts`).

## [0.2.0] — Core SaaS Dashboard & 6-Vertical Multi-Business Platform
### Added
- Multi-business architecture supporting Repair, Home Services, Salons, Coaching, Retail/POS, and Agencies.
- Unified Invoices, Inventory & Spare Parts Ledger, Reports & Analytics, and Workspace Switcher.
- Multilingual AI Intake (English, Hindi, Marathi) and Meta WhatsApp Cloud API HMAC-SHA256 inbound webhook foundation.

## [0.1.0] — Initial BizFlow Operations Foundation
### Added
- Core Work Orders, Job Passport (append-only timeline), MoneyGuard (integer-paise payment ledger & technician cash settlement), Early Warnings inbox, and Staff/Settings modules.
