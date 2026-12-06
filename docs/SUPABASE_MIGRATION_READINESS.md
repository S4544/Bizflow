# BizFlow — Supabase / PostgreSQL Migration Status (Phase 3)

**Current Status:**
- **Supabase Project Active:** `bizflow` (`uokxnxiscuqtujljsvye`, Region: `ap-south-1`).
- **PostgreSQL Schema & RLS Deployed:** All 20 tables, indexes, RLS policies, immutability triggers, and private `evidence-vault` Storage bucket are live on Supabase.
- **Demo Workspace Migrated & Verified:** *SmartFix Mobile & Laptop Care* (`cmw3bifnf000072d4zd8c7t08`) migrated from `prisma/dev.db` with 100% row-count and integer-paise parity (`5,170,000` agreed, `1,320,000` payments, `1,100,000` costs, `200,000` settlements).
- **SQLite Rollback Baseline Preserved:** `prisma/dev.db` was **never modified or deleted**, and a fresh pre-Milestone-4 backup is stored in `backups/pre-m4-20261125/`.

## Final Cutover Step (When Ready to Point Prisma Runtime to PostgreSQL)
Because `supabase_mcp` does not expose your PostgreSQL database password, Prisma runtime currently continues using `DATABASE_URL="file:./dev.db"` in `.env` until you complete the cutover:
1. In **Supabase Dashboard → Project Settings → Database**, copy your **Transaction Pooler** (`DATABASE_URL`, port `6543`) and **Direct Connection** (`DIRECT_URL`, port `5432`) into `.env`.
2. Copy `prisma/schema.postgresql.prisma` over `prisma/schema.prisma` and run `npx prisma generate`.
3. In **Supabase Dashboard → Authentication → URL Configuration**, ensure **Site URL** (`http://127.0.0.1:3000`) and **Redirect URLs** (`/auth/callback`, `/reset-password`) are set.
4. Register your owner account via `/register` (or link your Supabase Auth user ID in `OrganizationMember` for `cmw3bifnf000072d4zd8c7t08` to access *SmartFix Mobile & Laptop Care* directly).
