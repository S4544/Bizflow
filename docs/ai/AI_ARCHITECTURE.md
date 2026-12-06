# BizFlow AI Architecture

## 1. Overview
BizFlow integrates Google Gemini (`@google/genai` official SDK) directly into its modular monolith server architecture (`Next.js App Router` + `TypeScript strict` + `Prisma` + `Supabase PostgreSQL`).

All AI calls execute **exclusively on the server** (`import "server-only"`). No API keys, model credentials, or direct Gemini SDK calls exist in browser bundles.

## 2. Module Layout
| Layer | File | Responsibility |
| :--- | :--- | :--- |
| **Official Gemini SDK Client** | `src/server/ai/gemini-client.ts` | Server-only `@google/genai` wrapper enforcing `AbortController` timeouts, `maxOutputTokens`, JSON output mode (`responseMimeType: "application/json"`), 1-retry transient backoff, secret-safe error sanitization, and token usage telemetry. |
| **Schemas & Safety** | `src/server/ai/schemas.ts` | Strict Zod input & output schemas for every AI workflow, prompt-injection tag/fence neutralization (`sanitizePromptInput`), PII minimization (`minimizeCustomerName`), and credential scrubbing (`sanitizeAiErrorMessage`). |
| **Governance & Quotas** | `src/server/ai/governance.ts` | Organization-scoped AI master toggle, per-feature toggles, daily org request limits, hourly user request limits, short-window duplicate payload protection, token/error monitoring, and approximate cost estimation persisted in RLS-protected `OrganizationModule("ai_assistant_config")` + append-only `AuditLog`. |
| **AI Product Service** | `src/server/services/ai-assistant.service.ts` | Implements Smart Work Order Assistant, VoiceDesk Rewrite/Reply, Customer Communication Drafts, Business Insights, Catalog-Grounded Quotation Assistant, and Inventory Suggestions. |
| **Multimodal Intake Adapter** | `src/server/adapters/gemini-intake.adapter.ts` & `src/server/services/intake.service.ts` | Handles text, audio, image, and PDF intake extraction via Gemini (with honest `DEMO_RULES` fallback) and human-approval-only WorkOrder conversion. |
| **Deterministic Calculations** | `src/domain/calculations/quotation.ts` & `money.ts` | Computes all monetary totals, GST/tax, balances, and receivables strictly in integer paise. AI never performs final financial math. |
| **Server Actions** | `src/server/actions/ai.ts` | Thin authenticated entrypoints wrapped in `run(fn, requiredPermission)` enforcing server-resolved `ctx.organizationId` and RBAC. |
| **Workflow UI Panels** | `src/features/ai/ai-panels.tsx` | Embedded workflow controls in `/work-orders/new`, `/work-orders/[id]`, `/voice-desk`, `/command-centre`, `/inventory`, and `/settings`. |

## 3. Honest Fallback Boundary
When `GEMINI_API_KEY` is unconfigured or Gemini returns an upstream failure, BizFlow falls back to deterministic rule-based templates (`source: "DEMO_RULES"`, `isAI: false`) and **explicitly badges** the response as `Deterministic Fallback · Not AI`. Deterministic output is never presented as real AI output.

## 4. Zero-Mutation Human-in-the-Loop Guarantee
AI never autonomously creates work orders, sends customer messages, records/voids payments, modifies inventory stock, or alters user roles/subscriptions. Every AI output is a reviewable, editable draft requiring explicit human action.
