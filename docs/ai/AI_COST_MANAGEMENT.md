# BizFlow AI Cost Management & Monitoring

## 1. Built-In Cost Guardrails
- **Default Cost-Efficient Model:** `gemini-2.5-flash` (configurable via `GEMINI_MODEL`).
- **Output Token Cap:** Enforced server-side via `AI_MAX_OUTPUT_TOKENS` (default `1024`, capped at `4096`).
- **Request Timeout:** Enforced via `AI_REQUEST_TIMEOUT_MS` (default `20000` ms) with at most 1 transient retry.
- **Input Size Caps:** Every Zod input schema strictly bounds user text length (400–2000 chars) and catalog/stock arrays (max 40 catalog items, top 12 low-stock SKUs).
- **Usage Quotas:**
  - Organization daily request cap (`AI_ORG_DAILY_LIMIT`, default `120`/day, adjustable per workspace in `/settings#ai-governance`).
  - Per-user hourly request cap (`AI_USER_HOURLY_LIMIT`, default `30`/hour).
- **Duplicate Request Guard:** Rejects identical payload resubmissions within a 10-second window per user/feature.

## 2. Telemetry & Approximate Cost Tracking
In `/settings#ai-governance`, workspace owners and managers can monitor:
- Today's organization usage vs daily quota
- Total Gemini AI calls vs deterministic fallback calls
- Error count and rate-limited request count
- Cumulative prompt tokens and output tokens
- Approximate estimated cost in INR (computed from token totals as an informational estimate — always refer to Google Cloud / AI Studio billing for exact provider invoices).

## 3. Zero-Disruption Kill Switch
If a workspace exceeds its budget or prefers manual-only operations, an Owner or Manager can uncheck **Enable AI Assistants for this Organization** (or disable individual high-volume features) in `/settings#ai-governance`. All core BizFlow SaaS modules continue operating normally.
