# BizFlow — Production Deployment & Cutover Checklist

Complete every item in order when you approve switching runtime traffic to Supabase PostgreSQL.

## 1. Rotate `SUPABASE_SERVICE_ROLE_KEY` (Zero-Exposure Procedure)
1. Open [Supabase Dashboard → Project Settings → API Keys](https://supabase.com/dashboard/project/uokxnxiscuqtujljsvye/settings/api-keys).
2. Under **Secret keys**, click **Create new secret key** (e.g., `bizflow-server-prod`).
3. Update `SUPABASE_SERVICE_ROLE_KEY="<new_sb_secret_...>"` in your local `.env` (and production secret store). Never place it in `NEXT_PUBLIC_*` or commit `.env`.
4. Delete/revoke the previous secret key in the Supabase Dashboard.

## 2. Configure PostgreSQL `DATABASE_URL` and `DIRECT_URL`
In `.env`, replace `DATABASE_URL="file:./dev.db"` with your Supabase Supavisor connection strings (from **Project Settings → Database**, replacing `<YOUR_DB_PASSWORD>` with your URL-encoded database password):
```env
DATABASE_URL="postgresql://postgres.uokxnxiscuqtujljsvye:<YOUR_DB_PASSWORD>@aws-0-ap-south-1.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1"
DIRECT_URL="postgresql://postgres.uokxnxiscuqtujljsvye:<YOUR_DB_PASSWORD>@aws-0-ap-south-1.pooler.supabase.com:5432/postgres"
```

## 3. Configure Auth URLs
In [Authentication → URL Configuration](https://supabase.com/dashboard/project/uokxnxiscuqtujljsvye/auth/url-configuration):
- **Site URL:** `http://127.0.0.1:3000` (or production HTTPS domain)
- **Redirect URLs:**
  - `http://127.0.0.1:3000/auth/callback`
  - `http://localhost:3000/auth/callback`
  - `http://127.0.0.1:3000/reset-password`
  - `http://localhost:3000/reset-password`
- **Password Security (Optional / Recommended on Pro):** Enable **Prevent use of leaked passwords** (HaveIBeenPwned check) under **Authentication → Attack Protection / Providers → Email**.

## 4. Prisma Runtime Cutover
1. Verify backup exists in `backups/pre-m4-20261125/`.
2. Copy `prisma/schema.postgresql.prisma` over `prisma/schema.prisma`.
3. Run `npx prisma validate` and `npx prisma generate`.
4. Build and start: `npx next build --webpack` then `npm run start`.

## 5. Owner Membership Mapping (Choose Option A or Option B)
- **Option A — Claim Migrated *SmartFix Mobile & Laptop Care* Workspace (`cmw3bifnf000072d4zd8c7t08`):**
  1. Register your owner account at `/register` and verify email.
  2. Run:
     ```powershell
     npx tsx scripts/link-smartfix-owner.ts --email <your-registered-email>
     ```
  3. Sign in at `/login` — your account will load *SmartFix Mobile & Laptop Care* as `OWNER`.
- **Option B — Fresh Production Onboarding:**
  1. Register at `/register` and sign in at `/login`.
  2. You will be automatically redirected to `/onboarding` to create a brand-new workspace as `OWNER`.
