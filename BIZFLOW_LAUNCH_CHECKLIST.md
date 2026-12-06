# BizFlow — Production Launch Checklist (`BIZFLOW_LAUNCH_CHECKLIST.md`)

**Date:** 2026-12-01  
**Project:** BizFlow — *Work. Trust. Achieve.*  
**Supabase Target:** Project `uokxnxiscuqtujljsvye` (`ap-south-1` Mumbai), PostgreSQL `17.12` (`79` tables, `274` RLS policies), Private Storage Bucket `evidence-vault`

---

## Stage A — Mandatory Environment Variables (Production Host)

Set these securely in your production runtime (Vercel / Cloud Run / Node host — **never commit `.env`**):

- [ ] `DATABASE_URL` = Supabase Transaction Pooler URL (`postgresql://bizflow_app.uokxnxiscuqtujljsvye:<ENCODED_PASSWORD>@aws-1-ap-south-1.pooler.supabase.com:6543/postgres?pgbouncer=true`)
- [ ] `DIRECT_URL` = Supabase Session Pooler URL (`postgresql://bizflow_app.uokxnxiscuqtujljsvye:<ENCODED_PASSWORD>@aws-1-ap-south-1.pooler.supabase.com:5432/postgres`)
- [ ] `NEXT_PUBLIC_SUPABASE_URL` = `https://uokxnxiscuqtujljsvye.supabase.co`
- [ ] `NEXT_PUBLIC_SUPABASE_ANON_KEY` = Public Supabase anon key
- [ ] `SUPABASE_SERVICE_ROLE_KEY` = Server-only secret key (strictly server-side)
- [ ] `NEXT_PUBLIC_APP_URL` & `NEXT_PUBLIC_SITE_URL` = `https://<your-production-domain>`
- [ ] `ALLOW_DEMO_RESET` = Unset or `false` (**MUST NOT be `true` in production**)
- [ ] `NODE_ENV` = `production`

### Optional / Commercial Feature Environment Variables
- [ ] **Razorpay Payments:** `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
- [ ] **Gemini AI Intake:** `GEMINI_API_KEY`, `GEMINI_MODEL="gemini-2.5-flash"` (falls back cleanly to `DEMO_RULES` if omitted)
- [ ] **Meta WhatsApp Webhook:** `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_DEFAULT_ORG_ID`
- [ ] **Brand Contact Addresses:** `NEXT_PUBLIC_SUPPORT_EMAIL`, `NEXT_PUBLIC_SECURITY_EMAIL`

---

## Stage B — Supabase Platform & Database Pre-Flight

- [ ] Enable **Leaked Password Protection** in Supabase Dashboard (`Authentication -> Providers -> Email`).
- [ ] Configure **Custom SMTP** in Supabase Auth Settings so signup confirmations, password resets, and email OTPs use your production domain with high deliverability.
- [ ] Verify Supabase **Site URL** and **Additional Redirect URLs** include `https://<your-production-domain>/auth/callback` and `https://<your-production-domain>/reset-password`.
- [ ] Confirm automated Supabase **PITR / Daily Backups** are enabled prior to public traffic.
- [ ] Verify zero unapproved DDL changes: `79` tables, `79` RLS enabled, `274` RLS policies, and `SmartFix Mobile & Laptop Care` (`cmw3bifnf000072d4zd8c7t08`) untouched (`8` customers, `10` work orders, `7` payments, `6` staff, `8` audit logs).

---

## Stage C — Webhook Registrations (If Enabled)

- [ ] **Razorpay Dashboard:** Register webhook URL `https://<your-production-domain>/api/webhooks/razorpay` for subscription/payment events using `RAZORPAY_WEBHOOK_SECRET`.
- [ ] **Meta App Dashboard:** Register webhook URL `https://<your-production-domain>/api/webhooks/whatsapp` with `WHATSAPP_VERIFY_TOKEN` and subscribe to WhatsApp Business messages.

---

## Stage D — Final Release Verification Gate (Before Switching DNS / Public Traffic)

- [x] `npm run typecheck` -> exit `0` (`0` errors)
- [x] `npm run lint` -> exit `0` (`0` errors, `1` pre-existing React Compiler warning)
- [x] `npm test` -> exit `0` (`17/17` suites, `68/68` tests)
- [x] `npx vitest run --config vitest.postgres.config.ts` -> exit `0` (live Supabase PostgreSQL runtime verification passing)
- [x] `npx next build --webpack` -> exit `0` (`58` routes built)
- [x] `npx playwright test --reporter=list` -> exit `0` (`8/8` real-browser QA suites passing across Desktop, Tablet & Mobile)
- [ ] Deploy staging build to preview URL -> perform live manual interactive test as authenticated `OWNER` & `TECHNICIAN` across `/dashboard`, `/command-centre`, `/billing`, `/partners`, `/work-orders`, and `/verticals/*`.
- [ ] Probe `/api/health` on live production deployment -> verify HTTP `200` with `{ "status": "ok", "database": "reachable", "provider": "postgresql" }`.
- [ ] Probe `/robots.txt` and `/sitemap.xml` on live production domain -> verify canonical HTTPS domain URLs.

---

## Stage E — Rollback Plan (Zero-Data-Loss Protocol)

1. **Application Rollback:** Redeploy the previous known-good container/build artifact in your hosting control panel (takes < 2 minutes; zero PostgreSQL DDL migrations were introduced in Milestones 0–10 so code rollback is clean).
2. **Database Recovery:** Restore via Supabase Point-In-Time Recovery (PITR) or verified daily snapshot if needed. **Never run destructive `DROP` / `TRUNCATE` scripts or point production traffic back to local SQLite (`prisma/dev.db`),** which remains strictly archived as the untouched pre-cutover baseline (`SHA-256: 42055BB300AB8234723DE498578B329DBEB32710E39ADB41C53BB163AA3C0A36`).
3. **Kill Switches:** Remove `RAZORPAY_*`, `GEMINI_API_KEY`, or `WHATSAPP_*` env vars to immediately revert any external adapter back to safe controlled/fallback mode without affecting core ERP operations.
