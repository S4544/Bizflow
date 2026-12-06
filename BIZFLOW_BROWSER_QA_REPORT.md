# BizFlow — Real-Browser Playwright QA Report (`BIZFLOW_BROWSER_QA_REPORT.md`)

**Date:** 2026-12-01  
**Browser Engine:** Playwright `1.64.1` driving real headless Chromium (`chromium_headless_shell-1208\chrome-headless-shell-win64\chrome-headless-shell.exe`)  
**Target Under Test:** Compiled Next.js `16.4.5` production server (`npx next build --webpack` -> `node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3100`)  
**Configuration & Test Files:** [playwright.config.ts](file:///c:/Users/Swapnil/BizFlow/playwright.config.ts), [website-qa.spec.ts](file:///c:/Users/Swapnil/BizFlow/tests/e2e/website-qa.spec.ts)

---

## 1. Executive QA Result Summary

| Suite / Area Tested | Status | Result Details |
| :--- | :---: | :--- |
| Public Routes Across **Desktop (`1440×900`)** | **PASS** | `25/25` routes returned HTTP `200`, visible `<h1>`, body text > 80 chars, `0` console errors, `0` page errors, `0` failed requests (`>=400`), `0` broken `<img>`, `0px` horizontal overflow (`6.0s`). |
| Public Routes Across **Tablet (`768×1024`)** | **PASS** | `25/25` routes returned HTTP `200`, visible `<h1>`, `0` console/page/network/image errors, `0px` horizontal overflow (`6.7s`). |
| Public Routes Across **Mobile (`390×844`)** | **PASS** | `25/25` routes returned HTTP `200`, visible `<h1>`, `0` console/page/network/image errors, `0px` horizontal overflow (`6.2s`). |
| **SEO Technical Endpoints** (`/robots.txt`, `/sitemap.xml`) | **PASS** | HTTP `200`, valid `Sitemap:` directive, `/dashboard` disallowed from indexing and excluded from `sitemap.xml` (`83ms`). |
| **Homepage Interactive Controls** (`/`) | **PASS** | Announcement dismissal (`aria-label="Dismiss announcement"`), Hero dashboard mode tabs (`GST Billing`, `AI WhatsApp`), Workflow template preview tabs (`RO Water Purifier`), Zoho One 6-Business OS tabs (`Salons & Beauty Studios`), 6-Device Gallery buttons (`Desktop & Counter POS`), and FAQ accordion verified in real DOM (`2.3s`). |
| **Contact (`/contact`) & Support (`/support`) Server Forms** | **PASS** | Empty submission triggers inline Zod validation feedback (`role="alert"`); valid submission executes server action `submitContactInquiryAction` and renders confirmed `SUP-` ticket reference (`1.8s`). |
| **Auth UI & Protected Route Access Controls** | **PASS** | Password show/hide toggles verified on `/login` and `/register`; unauthenticated browser navigation to all `17` protected dashboard/vertical routes reliably redirected to `/login` (`5.4s`). |
| **Visual QA Screenshots Captured** | **PASS** | `8` desktop & mobile screenshots captured and visually inspected (`5.1s`). |
| **Authenticated Live-Browser Dashboard Clicking** | **BLOCKED** | Blocked in headless Playwright sandbox because hosted Supabase Auth login requires verified email/password credentials + outbound Supabase Auth network session. Covered via (a) full Next.js SSR build compilation across all `58` routes, and (b) live Supabase PostgreSQL application-service end-to-end tests (`vitest.postgres.config.ts`). |

**Final Playwright Run Total:** `8 passed (38.6s)`, exit code `0`.

---

## 2. Issues Discovered During Real-Browser QA & Fixed Immediately

1. **Tablet `768px` Horizontal Overflow (`scrollWidth=781` vs `clientWidth=768` on `/`)**
   - **Root Cause:** Top navigation bar showed all 7 full desktop links starting at `md:` (`768px`), causing slight horizontal overflow at tablet width.
   - **Fix Applied:** Switched the desktop navbar breakpoint from `md:flex` to `lg:flex` (`md:hidden` -> `lg:hidden` for the horizontal sub-nav strip) and added `overflow-x-clip` on `PublicShell`.
   - **Verification:** Re-ran Tablet `768×1024` 25-route sweep -> **PASS** (`0` overflow).
2. **404 Console Error on Missing Favicon (`/favicon.ico`)**
   - **Root Cause:** Browsers automatically requested `/favicon.ico` and logged `404 (Not Found)` on every route load.
   - **Fix Applied:** Added crisp vector icon `src/app/icon.svg`, compiled by Next.js to static `/icon.svg`.
   - **Verification:** Console errors across all `25` routes × `3` viewports dropped to **`0`**.
3. **Mobile Header CTA Wrapping (`390×844`)**
   - **Root Cause:** `"Start Free Workspace"` wrapped onto two lines inside the compact `390px` mobile header.
   - **Fix Applied:** Added `whitespace-nowrap` and compact `<span className="sm:hidden">Start Free</span>` label in `PublicNavbar`. Verified visually in `home-mobile.png`.
4. **Literal Backticks & Outdated Counts Observed in Visual Screenshots**
   - **Fix Applied:** Replaced literal backticks on `/security`, `/privacy`, and `/terms` with styled `<code>` elements, updated `(auth)/layout.tsx` tagline to `"Work. Trust. Achieve."` and diagram badge to `"● 79 Tables · 274 RLS"`, and aligned `/contact` card copy with server-side ticket submission.
5. **Playwright Windows Local Binary & Server Teardown Configuration**
   - **Root Cause:** Installed Playwright v`1.64.1` defaulted to revision `1248` while Chromium headless shell revision `1208` was present locally; additionally `npx` child wrapper held the Next.js server open after run end.
   - **Fix Applied:** Configured automatic local binary fallback resolution + `--no-sandbox --disable-gpu --disable-dev-shm-usage` launch flags and `PW_SKIP_WEBSERVER` clean start/stop wrapper.

---

## 3. Protected Routes Verified for Unauthenticated Redirect Behavior (17/17)

Every route below returned an unauthenticated redirect to `/login?next=...` when visited in Chromium without a session cookie:

`/dashboard`, `/command-centre`, `/billing`, `/partners`, `/work-orders`, `/customers`, `/invoices`, `/inventory`, `/staff`, `/reports`, `/settings`, `/verticals/repair`, `/verticals/home-services`, `/verticals/salon`, `/verticals/coaching`, `/verticals/retail`, `/verticals/agency`.

---

## 4. Captured Visual Screenshot Evidence

Stored in the conversation artifact directory (`qa_screenshots/`):
- `home-desktop.png` (`1440×900`)
- `home-mobile.png` (`390×844`)
- `pricing-desktop.png` (`1440×900`, full page)
- `pricing-mobile.png` (`390×844`, full page)
- `contact-desktop.png` (`1440×900`)
- `security-desktop.png` (`1440×900`)
- `login-desktop.png` (`1440×900`)
- `solutions-mobile.png` (`390×844`)
