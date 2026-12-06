# Google Gemini Multimodal Integration Guide

**Adapter Path:** `src/server/adapters/gemini-intake.adapter.ts`  
**Service Orchestrator:** `src/server/services/intake.service.ts`

---

## 1. Architecture & Security Guarantees

1. **Server-Only Isolation**:
   `src/server/adapters/gemini-intake.adapter.ts` begins with `import "server-only";`. Next.js build fails immediately if any client component attempts to import the adapter.
2. **Header-Based Authentication**:
   The API key (`GEMINI_API_KEY`) is transmitted via the `x-goog-api-key` request header to `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`—never embedded in query parameters or client payloads.
3. **Strict Output Schema Validation**:
   Gemini is invoked with `generationConfig.responseMimeType = "application/json"` and `temperature = 0.1`. The returned JSON is parsed and validated server-side against `extractedIntakeSchema` (`src/features/voice-desk/intake-parser.ts`).
4. **Non-Invention & Provenance Rules**:
   The system instruction mandates that missing fields (`customerName`, `customerPhone`, `agreedAmountRupees`, `brand`, `model`, `customerInstructions`, `appointmentDetails`) must remain `""` and be tagged as `"MISSING"` in `fieldProvenance`. Inferred fields (such as recommended `businessCategory` or `workMode`) are tagged `"AI_SUGGESTED"`, while explicitly stated facts are tagged `"EXTRACTED"`.

---

## 2. Supported Multimodal Inputs

| Input Category | MIME Types Accepted | Max Size | Validation Method |
| :--- | :--- | :--- | :--- |
| **Text Transcripts** | Marathi (`mr`), Hindi (`hi`), English (`en`), Mixed Hinglish/Marathi-English | 4,000 chars | `intakeParseSchema` / `intakeMultimodalParseSchema` |
| **Device / Product Photos** | `image/jpeg`, `image/png`, `image/webp` | 5 MB | Magic-byte header check (`sniffMatches`) + extension check |
| **Voice Notes / Audio** | `audio/ogg`, `audio/mpeg`, `audio/wav`, `audio/webm`, `audio/mp4` | 5 MB | Magic-byte header check (`OggS`, `RIFF..WAVE`, `ID3`/ADTS, EBML, `ftyp`) |
| **Documents / Screenshots** | `application/pdf` | 5 MB | `%PDF` magic-byte header check |

---

## 3. Environment Configuration

Add the following variables to your server `.env` file (never prefix with `NEXT_PUBLIC_`):

```env
GEMINI_API_KEY="your-google-ai-studio-api-key"
GEMINI_MODEL="gemini-2.5-flash"
```

When `GEMINI_API_KEY` is present:
- `/voice-desk` and `/settings#integrations` automatically display **Gemini Multimodal AI: Connected (`gemini-2.5-flash`)**.
- New submissions in `AUTO` or `GEMINI` mode are processed by `GeminiIntakeParser`.
- If `GEMINI_API_KEY` is blank, the UI honestly reports **Not Connected** and uses `DEMO_RULES` (`DemoRulesParser`).
