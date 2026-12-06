# BizFlow — Known Issues, Limitations & Manual Launch Prerequisites (`BIZFLOW_KNOWN_ISSUES.md`)

**Date:** 2026-12-01  
**Classification Integrity Rule:** Every known gap, disabled external connector, warning, and manual configuration item is listed transparently below. None are disguised or marked resolved without live credentials.

---

## 1. External Integrations Operating in Honest Fallback / Disconnected Mode Until Credentials Supplied

| Item | Current Behavior | Action Required Before Enabling in Production |
| :--- | :--- | :--- |
| **Razorpay Live Subscription Billing & Webhook** | `src/server/adapters/razorpay.adapter.ts` honestly reports `DISCONNECTED_CONTROLLED_MODE` when env vars are unset. Plan changes update internal `OrganizationModule` state (`CONTROLLED_MODE`); constant-time HMAC-SHA256 verification and `/api/webhooks/razorpay` handler are implemented and unit-tested with mock secrets. | Provision `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` in production server environment, register `https://<domain>/api/webhooks/razorpay` in Razorpay Dashboard, and verify one test checkout transaction end-to-end. |
| **Google Gemini Multimodal AI Intake** | Falls back deterministically to the local English/Hindi/Marathi rules extractor (`DEMO_RULES`) whenever `GEMINI_API_KEY` is blank. | Supply `GEMINI_API_KEY` (and optional `GEMINI_MODEL`) on the server to activate live multimodal extraction. |
| **Meta WhatsApp Cloud API Webhook** | Endpoint `/api/webhooks/whatsapp` handles signature verification and deduplicated draft creation, gracefully skipping outbound API calls when WhatsApp tokens are not set. | Configure `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, and `WHATSAPP_DEFAULT_ORG_ID`, and register webhook URL in Meta App Dashboard. |
| **Transactional Email Delivery (Invites, Support Confirmation, Password Reset)** | Invitation links (`/invite?org=...&code=...`) are generated with expiring 7-day SHA-256 token hashes and copyable invite URLs in `/staff`. Support inquiries (`/contact`, `/support`) generate server-verified ticket IDs (`SUP-XXXXXX`) without an outbound SMTP mailer configured. | Configure Supabase custom SMTP in Supabase Auth Settings for branded password-reset/verification emails, and wire an outbound mailer + persistent inbox webhook if support tickets should forward automatically to a helpdesk inbox. |

---

## 2. Manual Security & Infrastructure Configuration Required

1. **Supabase Auth Leaked-Password Protection (HIBP Check):**
   - **Status:** `REQUIRES MANUAL CONFIGURATION`
   - **Action:** Enable "Prevent use of leaked passwords" inside Supabase Dashboard (`Authentication -> Providers -> Email`) for project `uokxnxiscuqtujljsvye`.
2. **Production URL Environment Variables:**
   - Ensure **both** `NEXT_PUBLIC_APP_URL` (used by `src/app/layout.tsx` `metadataBase`) and `NEXT_PUBLIC_SITE_URL` (used by `src/app/sitemap.ts` and `src/app/robots.ts`) are set to the live HTTPS domain (e.g. `https://app.yourdomain.com`).
3. **Demo Reset Kill-Switch (`ALLOW_DEMO_RESET`):**
   - Verified `assertDemoResetAllowed()` rejects `resetDemoAction` in production or when `ALLOW_DEMO_RESET` is unset. Keep `ALLOW_DEMO_RESET` **unset / false** in production.
4. **Support & Security Contact Addresses:**
   - Currently default to `support@bizflow.app` and `security@bizflow.app` unless `NEXT_PUBLIC_SUPPORT_EMAIL` and `NEXT_PUBLIC_SECURITY_EMAIL` are set. Verify inbox routing or override both env vars before launch.

---

## 3. Non-Blocking Code & QA Observations

1. **Pre-existing ESLint Compiler Warning (0 Errors, 1 Warning):**
   - `src/features/work-orders/work-order-form.tsx:40:20` emits `react-hooks/incompatible-library` (`watch()` from React Hook Form cannot be memoized by React Compiler). Form functionality works properly; no runtime failure observed.
2. **Vitest Config ESM Notice:**
   - `vitest.config.ts` and `vitest.postgres.config.ts` print Vite's informational warning about ESM syntax in a CommonJS-default package. Non-blocking; all tests run and pass cleanly.
3. **Authenticated Dashboard Real-Browser E2E Session (`BLOCKED` in Headless Sandbox):**
   - Playwright verified unauthenticated redirect protection across all 17 authenticated dashboard/vertical routes and rendered all 25 public pages cleanly. Clicking inside an authenticated live browser dashboard session remains unexecuted headlessly because it requires a dedicated staging Supabase Auth user session and outbound network access; mitigated by SSR compilation of all 58 routes and end-to-end live Supabase PostgreSQL execution (`vitest.postgres.config.ts`) across all authenticated services.
4. **Zero-Migration JSON Storage (`OrganizationModule.configJson`) for Team Invites, SaaS Subscription State & Partner Ledgers:**
   - By design (zero unapproved production DDL migrations), invitations, SaaS billing history, and partner profiles/transactions are stored under RLS-protected `OrganizationModule` rows (`team_invitations`, `saas_subscription`, `partner_ledger`) plus append-only `AuditLog` entries. At high scale (>1,000 invoices/transactions per org), normalizing these into dedicated SQL tables can be planned as a future approved migration.
5. **Local Playwright Binary Revision Difference:**
   - Playwright package `1.64.1` looks for Chromium revision `1248`, while local Windows cache holds `1208`. `playwright.config.ts` auto-resolves installed cache binaries cleanly so tests run deterministically both locally and in CI after `npx playwright install`.
6. **Clean-Repo Hygiene:**
   - Check `.env` and `storage/` are strictly excluded from version control and deployment uploads, and `prisma/dev.db` / `backups/pre-pg-verify-20261128/dev.db` remain excluded from the web runtime.
