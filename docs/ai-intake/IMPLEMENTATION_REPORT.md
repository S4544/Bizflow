# BizFlow Multilingual AI Intake — Implementation Report

**Date:** November 25, 2026  
**Project:** `C:\Users\Swapnil\BizFlow`  
**Feature:** Multilingual AI Intake (Gemini Multimodal Adapter + Meta WhatsApp Cloud Webhook + Human Review Queue)

---

## 1. Phase 1 Audit: What Was Already Implemented

Before this implementation:
- **Database Models (`prisma/schema.prisma`)**:
  - `AIIntakeDraft` existed with `id`, `organizationId`, `customerId`, `language`, `transcript`, `parser`, `extractedJson` (JSON string), `status` (`DRAFT`, `CONFIRMED`, `DISCARDED`), `workOrderId`, `createdAt`, `confirmedAt`.
  - `CommunicationLog` existed with `id`, `organizationId`, `customerId`, `workOrderId`, `channel`, `direction`, `body`, `deliveryStatus`, `consentGiven`, `createdAt`.
- **Parser & Service (`src/features/voice-desk/intake-parser.ts`, `src/server/services/intake.service.ts`)**:
  - `DemoRulesParser` (`DEMO_RULES`) extracted basic keyword fields (`title`, `reportedIssue`, `workMode`, `priority`, `agreedAmountRupees`, `assetHint`, `missingFields`).
  - `GeminiIntakeParserStub` and `whatsappProvider` were unimplemented stubs throwing not-connected errors.
- **Voice Desk UI (`src/app/(dashboard)/voice-desk/page.tsx`, `src/features/voice-desk/voice-desk-client.tsx`)**:
  - Supported pasting a text transcript and reviewing the newly created draft in the same session, but could not reopen existing drafts from the inbox, could not upload multimodal files (voice notes, device photos, PDFs), could not create a new customer inline during review, and had no WhatsApp webhook endpoint.

---

## 2. What Is Newly Implemented

### A. Server-Side Gemini Multimodal Integration (`src/server/adapters/gemini-intake.adapter.ts`)
- Implemented `GeminiIntakeParser` (`id = "GEMINI"`, `isAI = true`, protected by `import "server-only"`).
- Calls Google Gemini REST API (`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`) using the `x-goog-api-key` HTTP header so `GEMINI_API_KEY` is never exposed to client code or URL query logs.
- Supports:
  1. Text messages in **Marathi (`mr`)**, **Hindi (`hi`)**, **English (`en`)**, and **mixed Hinglish / Marathi-English**.
  2. Audio / voice notes (`audio/ogg`, `audio/mpeg`, `audio/wav`, `audio/webm`, `audio/mp4`) encoded as base64 `inlineData`.
  3. Device or product photographs (`image/jpeg`, `image/png`, `image/webp`).
  4. Screenshots and PDF documents (`application/pdf`).
- Extracts structured fields validated by `extractedIntakeSchema`:
  - `customerName`, `customerPhone`, `businessCategory` (`REPAIR` | `RO_SERVICE` | `AC_SERVICE` | `INSTALLATION`), `deviceType` (`PHONE` | `LAPTOP` | `RO_PURIFIER` | `AC` | `CCTV` | `SOLAR` | `OTHER`), `brand`, `model`, `reportedIssue`, `customerInstructions`, `urgency`, `appointmentDetails`, `agreedAmountRupees`, `detectedLanguage`, `missingFields`, `overallConfidence` (`HIGH` | `MEDIUM` | `LOW`), `confidenceScore` (`0–100`), `fieldProvenance` (`EXTRACTED` | `AI_SUGGESTED` | `MISSING`), and `aiSuggestions`.
- **Non-Invention Guarantee**: Missing fields are never fabricated; unstated values remain `""` and are listed in `missingFields` with provenance `"MISSING"`.
- **Safe Fallback**: In `AUTO` mode, if `GEMINI_API_KEY` is not configured or the upstream Gemini API fails (network timeout, HTTP 5xx/429), `intakeService.createDraft` safely falls back to the enhanced `DemoRulesParser` (`DEMO_RULES`) and records `parserErrorFallback` on the draft so customer intake is never lost.

### B. Official Meta WhatsApp Cloud API Webhook (`src/server/adapters/whatsapp-cloud.adapter.ts`, `src/app/api/webhooks/whatsapp/route.ts`)
- **Webhook Verification (`GET /api/webhooks/whatsapp`)**:
  - Validates `hub.mode === "subscribe"` and compares `hub.verify_token` against `WHATSAPP_VERIFY_TOKEN` using `crypto.timingSafeEqual`. Returns `503` when `WHATSAPP_VERIFY_TOKEN` is unconfigured and `403` on token mismatch.
- **Webhook Event Ingestion (`POST /api/webhooks/whatsapp`)**:
  - Verifies `X-Hub-Signature-256` against raw request bytes using `HMAC-SHA256` (`WHATSAPP_APP_SECRET`) and `crypto.timingSafeEqual`.
  - Resolves target organization via `?orgId=` query parameter, `BusinessProfile.phone` matching `display_phone_number`, or `WHATSAPP_DEFAULT_ORG_ID`.
  - **Idempotency & Deduplication**: Deduplicates every incoming message by `[wamid:<externalMessageId>]` in `CommunicationLog` scoped to `organizationId`.
  - **Safe Media Download**: Downloads attached `image`, `audio`, and `document` media via Meta Graph API (`v21.0`) when `WHATSAPP_ACCESS_TOKEN` is configured, validates magic bytes and 5 MB limit via `validateIntakeMedia`, and stores files in private tenant-isolated storage.
  - Creates an `AIIntakeDraft` (`status = "DRAFT"`) for human review—never auto-creates a `WorkOrder`.

### C. Human Review Workflow & Private Media Preview (`src/server/services/intake.service.ts`, `src/app/api/intake-media/[id]/route.ts`)
- **Duplicate Detection**: Flags existing customer matches by normalized 10-digit phone number and detects duplicate transcripts against recent intake drafts in the same organization.
- **Private Media Streaming (`GET /api/intake-media/[id]`)**: Streams intake photos, voice notes, and PDFs after verifying session authentication, `intake:use` permission, and `draft.organizationId === ctx.organizationId`.
- **Human Review & Correction**: Reviewers can load any `DRAFT` from the AI Intake Inbox, inspect provenance badges (`Extracted` vs `Suggested` vs `Missing`), listen to voice notes or view photos, select an existing customer or create a new customer inline, edit any field, and click **Confirm & Create Work Order** (which automatically attaches intake photos/PDFs to the created `WorkOrder` as `WorkOrderEvidence`) or **Discard Draft**.

### D. UI/UX & Honest Integration Status (`src/features/voice-desk/voice-desk-client.tsx`, `src/features/settings/settings-client.tsx`)
- Preserves the **Editorial Forest & Warm Stone** design system (`#FAF8F5`, `#141413`, `#1B4332`, `#E6E4DD`, `tabular-nums`).
- Displays live connection badges (`Connected` / `Partial` / `Not Connected`) for Google Gemini Multimodal AI, Meta WhatsApp Cloud API, and the `DEMO_RULES` fallback engine on both `/voice-desk` and `/settings#integrations`.

---

## 3. Connection Status Matrix

| Component | Current Status in Local `.env` | Active Behavior | Required Env Vars to Enable Live Connection |
| :--- | :--- | :--- | :--- |
| **Demo Rules Parser (`DEMO_RULES`)** | **Active (`AVAILABLE`)** | Deterministic Marathi/Hindi/English regex & keyword extraction (`isAI = false`) | None (built-in) |
| **Google Gemini Multimodal (`GEMINI`)** | **Not Connected** (Code complete & tested) | Automatically activates when `GEMINI_API_KEY` is set; safely falls back to `DEMO_RULES` when unset | `GEMINI_API_KEY`, optional `GEMINI_MODEL` (defaults to `gemini-2.5-flash`) |
| **Meta WhatsApp Cloud Webhook** | **Not Connected** (Route & HMAC verifier active) | Returns HTTP `503` until secrets are set; processes signed webhooks into `AIIntakeDraft` once configured | `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, optional `WHATSAPP_DEFAULT_ORG_ID` |
