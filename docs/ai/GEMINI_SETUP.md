# Google Gemini API Setup Guide

## 1. Prerequisites
- A Google AI Studio / Google Cloud Gemini API key (`GEMINI_API_KEY`).
- Never commit `.env` or share API keys in client-side code, logs, screenshots, or chat.

## 2. Local Development Configuration
Open your local `.env` file in the repository root (`c:\Users\Swapnil\BizFlow\.env`) and add:

```env
GEMINI_API_KEY="YOUR_REAL_GEMINI_API_KEY"
GEMINI_MODEL="gemini-2.5-flash"
AI_REQUEST_TIMEOUT_MS="20000"
AI_MAX_OUTPUT_TOKENS="1024"
AI_ORG_DAILY_LIMIT="120"
AI_USER_HOURLY_LIMIT="30"
```

Restart the Next.js server after updating `.env`.

## 3. Production Hosting Configuration (Vercel / Cloud Run / Node Host)
Add `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`, `AI_ORG_DAILY_LIMIT`, `AI_USER_HOURLY_LIMIT`) as **server-only** environment variables in your hosting provider's secret manager.
- **Never** prefix any Gemini variable with `NEXT_PUBLIC_`.

## 4. Verifying Configuration
1. Sign in to BizFlow as an `OWNER` or `MANAGER` and open `/settings#ai-governance`.
2. Confirm the status badge reads **Gemini Connected (`gemini-2.5-flash`)** (the API key itself is never displayed).
3. Test **Extract Details with AI** on `/work-orders/new` or **Explain Business Trends** on `/command-centre` and confirm the badge reads **AI Generated · Google Gemini**.

## 5. Behavior When Unconfigured
If `GEMINI_API_KEY` is blank or unset:
- BizFlow does **not** crash or block core workflows.
- `/settings` displays **Gemini Not Configured**.
- AI panels transparently run deterministic fallback templates badged **Deterministic Fallback · Not AI**.
