# BizFlow — UI/UX Redesign Implementation Roadmap

This roadmap sequences the UI/UX transformation into safe, independently verifiable milestones that **preserve all 11 backend services, integer-paise domain logic, RBAC permissions, and Supabase PostgreSQL/RLS integrations**.

---

## Milestone U1 — Design System Foundation & Editorial Theme
- **Scope:**
  - Update `src/app/globals.css` with the Editorial Forest & Warm Stone palette (`#FAF8F5` surface, `#141413` charcoal ink, `#1B4332` forest-green brand tokens, `#E6E4DD` borders, `tabular-nums` utility) and load `Manrope` + `Inter` via `next/font/google` (with local fallback).
  - Refine `src/components/ui/card.tsx`, `src/components/ui/button.tsx`, and `src/components/ui/form.tsx` for crisp `1px` borders, subtle shadows, and tabular financial numerals.
- **Verification:** `npm run typecheck`, `npm run lint`, visual check across existing dashboard pages.

---

## Milestone U2 — Role-Aware Application Shell, Workspace Switcher & User Profile
- **Scope:**
  - Upgrade `src/components/layout/app-shell.tsx` to filter sidebar navigation items by `userRole` (`OWNER`, `MANAGER`, `STAFF`, `RECEPTIONIST`, `TECHNICIAN`) and render the sidebar template selector as read-only when the user lacks `settings:manage`.
  - Add standalone `/workspaces` page (`src/app/(dashboard)/workspaces/page.tsx`) and `/profile` user account page (`src/app/(dashboard)/profile/page.tsx`) using existing `getUserOrganizations()`, `switchOrganizationAction`, and `resetPasswordAction`.
  - Refine `/login`, `/register`, `/forgot-password`, `/reset-password`, and `/onboarding` with the editorial split-frame layout.
- **Verification:** Role navigation unit tests + `npm run typecheck` + `npm run lint`.

---

## Milestone U3 — Core Application UX Polish (Dashboard, Work Orders, MoneyGuard)
- **Scope:**
  - Reorganize `/dashboard` into clearly labeled *Operational Pulse* and *Financial Accountability (MoneyGuard)* sections with role-appropriate emphasis and quick `+ Create Work Order` CTA.
  - Restructure `/work-orders/[id]` into a scannable 2-column operational layout and hide unauthorized mutation forms (`VoidPaymentButton`, `CostForm`, `AcknowledgeButton`) for roles that lack those permissions (while keeping server-side `assertPermission` guards intact).
  - Polish `/money-guard`, `/money-guard/ledger`, `/money-guard/settlements`, `/customers`, `/early-warnings`, `/voice-desk`, `/staff`, `/reports`, and `/settings`.
- **Verification:** `npm test`, `npm run typecheck`, `npm run lint`.

---

## Milestone U4 — Public Marketing Website & Industry Solutions Pages
- **Scope:**
  - Build a shared public marketing layout (`src/components/marketing/public-shell.tsx`) with auth-aware navigation and editorial footer.
  - Implement `/`'s 12-section homepage (`src/app/page.tsx`) featuring the interactive live workflow template preview (powered by `src/templates/`) instead of blindly redirecting unauthenticated visitors to `/login`.
  - Implement public pages:
    - `/features`
    - `/solutions` + `/solutions/repair-centers`, `/solutions/home-services`, `/solutions/salons`, `/solutions/coaching`, `/solutions/retail`, `/solutions/agencies`
    - `/pricing`
    - `/about`, `/contact`, `/help`, `/privacy`, `/terms`
  - Update `src/lib/supabase/middleware.ts` `PUBLIC_PATHS` to allow unauthenticated visitors to browse the public marketing routes (`/`, `/features`, `/solutions/*`, `/pricing`, `/about`, `/contact`, `/help`, `/privacy`, `/terms`).
- **Verification:** Full HTTP smoke test across all public, auth, and protected routes + `npm run typecheck` + `npm run lint` + `npx next build --webpack`.
