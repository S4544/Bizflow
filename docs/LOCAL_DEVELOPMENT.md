# Local Development Guide

## 1. Prerequisites
- **Node.js:** `v20.x` or `v22.x`
- **npm:** `v10+`
- **Database:** Supabase PostgreSQL (primary runtime) and SQLite (isolated Vitest test database `prisma/test.db`)

## 2. Initial Setup
```powershell
# 1. Install dependencies
npm install

# 2. Create local environment file from safe template
Copy-Item .env.example .env

# 3. Generate Prisma Client
npm run db:generate
```

## 3. Environment Configuration
Edit `.env` (never committed to Git):
- Set `DATABASE_URL` (pooled PostgreSQL) and `DIRECT_URL` (direct PostgreSQL for migrations).
- Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and server-only `SUPABASE_SERVICE_ROLE_KEY`.
- Optionally set `GEMINI_API_KEY` and `GEMINI_MODEL="gemini-2.5-flash"` for live Gemini AI responses (leave blank to use honest deterministic fallbacks).

## 4. Running Locally
```powershell
npm run dev
```
App runs at `http://127.0.0.1:3000`.

## 5. Verification Commands
```powershell
npm run typecheck           # TypeScript strict check
npm run lint                # ESLint
npm test                    # 19 Vitest suites / 75 tests (isolated SQLite)
npx next build --webpack    # Production build (recommended on Windows)
npm run test:e2e            # Playwright E2E responsive & auth checks
```
