# Multilingual AI Intake — Verification & Test Results

**Date:** November 25, 2026  
**Test Runner:** Vitest (`v5.1.0`) + TypeScript (`tsc --noEmit`) + ESLint + Next.js Production Build (`npx next build --webpack`)

---

## 1. Test Suite Execution Summary

- **Total Test Files:** `11 passed (11)`
- **Total Tests:** `37 passed (37)`
- **New AI Intake Test Suites:**
  1. `tests/unit/ai-intake-multilingual.test.ts` (`6 passed`)
  2. `tests/integration/ai-intake-workflow.test.ts` (`2 passed`)

---

## 2. Scenarios Verified

| Requirement / Scenario | Test Location | Result |
| :--- | :--- | :--- |
| **Marathi (`mr`) intake extraction** (Customer name, phone, Kent RO brand, `RO_SERVICE`, `ON_SITE`, `₹1200`) | `tests/unit/ai-intake-multilingual.test.ts` | **PASS** |
| **Hindi (`hi`) intake extraction** (Customer name, phone, Samsung A54, `URGENT`, `₹1800`) | `tests/unit/ai-intake-multilingual.test.ts` | **PASS** |
| **English (`en`) intake extraction** (Customer name, missing phone detection, Apple iPhone 13, `URGENT`, `₹4500`) | `tests/unit/ai-intake-multilingual.test.ts` | **PASS** |
| **Mixed-language (Marathi + English) extraction** (`detectedLanguage: "mixed"`, MacBook Pro M2, `LAPTOP`, `URGENT`) | `tests/unit/ai-intake-multilingual.test.ts` | **PASS** |
| **Incomplete message non-invention** (Never fabricates missing name, phone, brand, or amount; tags `MISSING` provenance) | `tests/unit/ai-intake-multilingual.test.ts` | **PASS** |
| **Audio (`audio/ogg`) & Image (`image/png`) magic-byte validation** (Accepts valid headers, rejects spoofed PNG and `.exe`) | `tests/unit/ai-intake-multilingual.test.ts` | **PASS** |
| **Gemini multimodal base64 request & response schema validation** (`x-goog-api-key` header, `inlineData`, `extractedIntakeSchema`) | `tests/unit/ai-intake-multilingual.test.ts` | **PASS** |
| **Invalid Gemini responses & HTTP 503 failure handling** (Malformed JSON, invalid enum schema rejection, upstream HTTP errors) | `tests/unit/ai-intake-multilingual.test.ts` | **PASS** |
| **WhatsApp GET challenge & POST `X-Hub-Signature-256` verification** (Constant-time HMAC check, rejects forged or missing signatures with `401`) | `tests/unit/ai-intake-multilingual.test.ts` | **PASS** |
| **End-to-end multimodal draft creation + Gemini failure fallback to `DEMO_RULES`** | `tests/integration/ai-intake-workflow.test.ts` | **PASS** |
| **Duplicate message & customer phone detection** (`duplicateWarning` populated with matching draft ID / customer ID) | `tests/integration/ai-intake-workflow.test.ts` | **PASS** |
| **Human correction, inline new customer creation, approval → `WorkOrder` + preserved `WorkOrderEvidence`** | `tests/integration/ai-intake-workflow.test.ts` | **PASS** |
| **Human draft rejection (`DISCARDED`)** | `tests/integration/ai-intake-workflow.test.ts` | **PASS** |
| **Duplicate WhatsApp webhook delivery (`wamid` idempotency)** (`firstDelivery.processed = 1`, `secondDelivery.duplicated = 1`, `0` auto-created work orders) | `tests/integration/ai-intake-workflow.test.ts` | **PASS** |
| **Cross-organization isolation** (Org B cannot list, view, confirm, discard, or read media from Org A's intake drafts) | `tests/integration/ai-intake-workflow.test.ts` | **PASS** |
