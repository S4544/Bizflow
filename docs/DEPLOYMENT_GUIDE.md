# Deployment Guide

> **Note:** BizFlow is currently in private pre-launch preparation. Do not deploy publicly without explicit owner approval and completed pre-launch checks.

## 1. Supported Hosting Targets
- **Vercel** (recommended for Next.js 16 App Router)
- **Google Cloud Run / Docker / Node.js VM** (`npm run build && npm run start`)
- **Database & Auth:** Supabase PostgreSQL 17 + Supabase Auth + Supabase Storage (`evidence-vault`)

## 2. Required Production Environment Variables
Configure exclusively in your hosting provider's secret manager (never commit `.env`):
- `DATABASE_URL` (Supabase transaction pooler, port `6543`, `?pgbouncer=true&connection_limit=1`)
- `DIRECT_URL` (Supabase direct connection, port `5432`, used for Prisma migrations)
- `NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (**server-only**)
- `GEMINI_API_KEY` & `GEMINI_MODEL="gemini-2.5-flash"` (**server-only**, optional)
- `ALLOW_DEMO_RESET="false"` (enforces demo-reset lock in production)
- Optional integrations: `WHATSAPP_*` and `RAZORPAY_*` (**server-only**)

## 3. Pre-Deployment Checklist
1. Confirm `npm run typecheck`, `npm run lint`, `npm test`, and `npx next build --webpack` all exit `0`.
2. Confirm Supabase **Leaked Password Protection** is enabled in Supabase Auth settings.
3. Confirm PostgreSQL RLS is enabled on all 79 tables (274 policies) and `evidence-vault` Storage bucket is private.
4. Confirm `/api/health` returns `200 OK` after deployment.
5. Verify no test/demo credentials or `prisma/dev.db` files are bundled in the deployment artifact.
