# BizFlow — Implementation Plan & Phase Tracking

This plan tracks the end-to-end execution of the BizFlow SaaS platform.

## Phase 0: Project Inspection & Scaffolding
- [x] Inspect existing workspace (confirmed empty folder, initialized directly without nesting).
- [x] Setup package.json with pinned dependencies (Next.js 16, React 19, Prisma 6, Tailwind CSS 4, Vitest, Zod, Lucide, Recharts).
- [x] Configure TypeScript strict mode (`tsconfig.json`), PostCSS, and Next.js server actions body limit.

## Phase 1: Core Foundations & Database
- [x] Design comprehensive Prisma schema with all 20 business entities (`prisma/schema.prisma`).
- [x] Implement integer paise money calculations and cash settlement logic in `src/domain/`.
- [x] Execute initial migration (`20261105090244_init`).
- [x] Seed realistic demo business (*SmartFix Mobile & Laptop Care, Pune*) with relative timestamps.
- [x] Build AppShell layout with responsive collapsible sidebar, business template selector, and language switcher.

## Phase 2: Work Orders & Workflow Templates
- [x] Implement template registry (`REPAIR`, `RO_SERVICE`, `AC_SERVICE`, `INSTALLATION`) with distinct statuses and warranty periods.
- [x] Build Work Order list with server-side search, sorting, filtering, and pagination.
- [x] Build Create and Edit Work Order forms with Zod validation.
- [x] Build Work Order details page and printable service receipt.

## Phase 3: Job Passport & Evidence
- [x] Implement append-only Job Passport event logging (`WorkOrderEvent`).
- [x] Build Job Passport timeline UI with visual event tags and correction linking.
- [x] Implement safe file upload service with 2MB limits, MIME checks, magic-byte sniffing, and secure streaming route (`/api/evidence/[id]`).

## Phase 4: MoneyGuard Financial Accountability
- [x] Payment ledger tracking Cash, UPI, Card, Net Banking.
- [x] Non-destructive payment voiding requiring mandatory justification.
- [x] Direct job cost tracking (Parts, Labour, Travel) and estimated gross profit margin calculations.
- [x] Real-time technician cash reconciliation and formal handover settlement workflow.

## Phase 5: Early Warnings Exception Engine
- [x] Implement deterministic alert rules evaluating overdue jobs, pending approvals, outstanding balances, unreconciled cash, missing evidence, and low margins.
- [x] Exception inbox UI with severity filters, recommended actions, and resolution audit notes.

## Phase 6: VoiceDesk Foundation & Multilingual Localization
- [x] Multilingual intake interface supporting English, Hindi, and Marathi.
- [x] Replaceable `IntakeParser` contract and deterministic keyword/regex demo parser.
- [x] Human-in-the-loop review and draft confirmation workflow.
- [x] Disconnected adapter boundaries documented for Gemini LLM and WhatsApp Cloud API.

## Phase 7: Testing, Documentation & Production Verification
- [x] Vitest automated tests covering money math, cash reconciliation, alert rules, security validations, and database workflows.
- [x] Production build validation (`npm run build`).
- [x] Comprehensive architecture, security, database, and Supabase migration documentation.
