# BizFlow — Production Readiness & Deployment Assessment (`BIZFLOW_PRODUCTION_READINESS.md`)

**Assessment Date:** 2026-11-29  
**Target Region:** India First (`ap-south-1` Mumbai · Default Currency `INR` Integer Paise · Timezone `Asia/Kolkata` · GST Ready)

---

## 1. Environment Variable Inventory (Zero Secret Values Printed)

| Variable Name | Scope | Purpose | Current Status |
| :--- | :---: | :--- | :---: |
| `DATABASE_URL` | Server-Only | Supabase Supavisor Transaction Pooler (`:6543?pgbouncer=true&connection_limit=10`) | **CONFIGURED & VERIFIED** |
| `DIRECT_URL` | Server-Only | Supabase Session Pooler (`:5432`) for schema inspections & migrations | **CONFIGURED & VERIFIED** |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Supabase project URL (`https://uokxnxiscuqtujljsvye.supabase.co`) | **CONFIGURED & VERIFIED** |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Supabase publishable anon key (RLS-enforced) | **CONFIGURED & VERIFIED** |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-Only | Server-side private storage vault (`evidence-vault`) upload/download | **CONFIGURED & VERIFIED** |
| `GEMINI_API_KEY` | Server-Only | Optional live Gemini multimodal voice/image extraction | **OPTIONAL (DETERMINISTIC FALLBACK ACTIVE)** |
| `WHATSAPP_APP_SECRET` / `WHATSAPP_ACCESS_TOKEN` / `WHATSAPP_VERIFY_TOKEN` | Server-Only | Optional Meta WhatsApp Cloud API webhook & media download | **OPTIONAL (MANUAL REVIEW FALLBACK ACTIVE)** |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` / `RAZORPAY_WEBHOOK_SECRET` | Server-Only | Optional Razorpay subscription checkout & webhook verification | **OPTIONAL (CONTROLLED FREE/TRIAL MODE ACTIVE)** |
| `NEXT_PUBLIC_SITE_URL` / `NEXT_PUBLIC_SUPPORT_EMAIL` | Public | Canonical SEO URL and configurable public support contact email | **DEFAULTED SAFELY (`https://bizflow.app`, `support@bizflow.app`)** |

---

## 2. Production Infrastructure & Backup Readiness

1. **Database Connection Pooling (`PASS`):**
   - `src/server/db/client.ts` enforces `connection_limit >= 10`, `pool_timeout >= 30`, and interactive `transactionOptions: { maxWait: 15_000, timeout: 30_000 }`.
2. **Health & Readiness Probe (`PASS`):**
   - `GET /api/health` executes a live `SELECT current_database(), version()` query against Supabase PostgreSQL and returns HTTP `200` (`{"status":"ok","database":"reachable","provider":"postgresql"}`) or HTTP `503` on failure.
3. **Backup & Point-in-Time Recovery (`PASS`):**
   - Verified pre-cutover snapshot (`backups/pre-pg-verify-20261128/dev.db`), idempotent SQL export (`backups/pre-pg-verify-20261128/sqlite-data-export.sql`), and documented recovery procedures (`backups/pre-pg-verify-20261128/RESTORE.md`).
