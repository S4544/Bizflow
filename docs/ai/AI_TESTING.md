# BizFlow AI Testing Guide

## 1. Automated Test Suites (Mocked Gemini — Zero External Network Calls)
BizFlow's automated tests use deterministic mocks (`mockGenerate` / `fetchImpl`) so CI and local runs never depend on live external API quota or touch real customer records:

- **`tests/unit/ai-assistant-core.test.ts`**:
  - Prompt-injection neutralization & input length caps
  - API key / Bearer token / DB URL redaction in error messages
  - Customer PII minimization
  - Deterministic integer-paise quotation math (`calculateQuotationTotals`)
  - Zod input/output schema validation & malformed Gemini JSON rejection
- **`tests/integration/ai-assistant-security.test.ts`**:
  - End-to-end execution of Smart Work Order, Customer Communication, Quotation, Business Insights, Inventory Suggestions, and VoiceDesk assistants
  - PII non-leakage verification (customer phone & email excluded from Gemini prompts)
  - Strict cross-tenant isolation (Org B blocked from accessing Org A work orders via AI)
  - RBAC enforcement (`TECHNICIAN` blocked from `reports:view` insights and `settings:manage` controls)
  - Hallucinated catalog ID rejection in Quotation Assistant
  - Verification that zero business records (WorkOrders, Payments, SpareParts) are mutated by AI
  - Admin AI disable toggle & usage/token telemetry tracking
- **`tests/unit/ai-intake-multilingual.test.ts`** & **`tests/integration/ai-intake-workflow.test.ts`**:
  - Multilingual EN/HI/MR extraction, media magic-byte validation, Gemini failure fallback, duplicate draft detection, WhatsApp webhook HMAC-SHA256 verification, and human-approval-only WorkOrder conversion.

## 2. Running Verification Commands
```powershell
npm run typecheck
npm run lint
npm test
npx next build --webpack
```

## 3. Live Gemini API Verification (When `GEMINI_API_KEY` Is Configured)
Live Gemini API verification is only performed when a real `GEMINI_API_KEY` is configured in `.env`. Never fabricate or fake a live API pass when the key is missing.
