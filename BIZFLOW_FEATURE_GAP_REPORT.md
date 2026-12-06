# BizFlow — Comprehensive Feature Gap Report (`BIZFLOW_FEATURE_GAP_REPORT.md`)

**Audit Date:** 2026-11-29  
**Purpose:** Identifies every exact gap between the current BizFlow codebase (post-Phase 4A) and the Master SaaS Completion specification (Parts 4–24), along with the zero-destructive-schema engineering solution for each gap.

---

## 1. Multi-Tenant Invitations & Organization Membership Gaps (Part 4)

| Gap ID | Gap Description | Current State | Safe Zero-Migration Solution |
| :--- | :--- | :--- | :--- |
| **GAP-MT-01** | Staff workspace invitations (`Invite`, `Accept`, `Expire`, `Revoke`) & member removal | `StaffMember` records are created in `/staff`, and `OrganizationMember` links authenticated Supabase `user.id` values to workspaces, but there is no UI/service flow to invite another user by email/token into `OrganizationMember` or remove a member. | Persist signed, expiring invitation records inside `OrganizationModule` (`moduleKey = "team_invitations"`, `configJson`) + `AuditLog`, and provide `createInvitationAction`, `revokeInvitationAction`, `acceptInvitationAction`, and `removeMemberAction` with an `/invite` claim UI and `/staff` team membership panel. |
| **GAP-MT-02** | Branch-level assignment & filtering | `Branch` and `BranchAccess` tables exist in PostgreSQL (`MAIN` branch created automatically on onboarding; additional branches created in `/settings`), but branch assignment and branch-level performance summary are not exposed in the Owner Command Centre. | Expose branch performance breakdown and branch access assignment in `/settings` and the Owner Command Centre. |

---

## 2. Subscription, Entitlements & Razorpay Gateway Readiness Gaps (Part 5)

| Gap ID | Gap Description | Current State | Safe Zero-Migration Solution |
| :--- | :--- | :--- | :--- |
| **GAP-SUB-01** | Configurable SaaS Plans (`FREE_TRIAL`, `STARTER`, `GROWTH`, `BUSINESS`, `ENTERPRISE`) & Central Entitlement Engine | `/pricing` shows a single free tier; no central entitlement engine exists. | Create pure domain module `src/domain/calculations/subscription.ts` + service `src/server/services/subscription.service.ts` storing organization subscription state & invoice history in `OrganizationModule` (`moduleKey = "saas_subscription"`) + `AuditLog`. |
| **GAP-SUB-02** | Usage Tracking, Quota Enforcement & Billing Dashboard (`/billing`) | Usage counters (branches, active staff, work orders/invoices, storage bytes) are not aggregated into a billing & entitlement view. | Build `/billing` dashboard inside `(dashboard)` showing live usage vs. plan limits, trial countdown, plan upgrade/downgrade/cancel/renew actions, grace-period handling, and billing invoice history. |
| **GAP-SUB-03** | India-First Razorpay Server-Side Adapter & Webhook Endpoint | No payment gateway adapter exists. | Build `src/server/adapters/razorpay.adapter.ts` (server-side order creation, HMAC-SHA256 payment signature verification, webhook signature verification, idempotency) and `POST /api/webhooks/razorpay`. Clearly reports `BLOCKED BY EXTERNAL CREDENTIALS` until `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` are configured. |

---

## 3. Six Business Categories — Secondary Workflow Gaps (Part 6)

| Gap ID | Business Category | Missing Secondary Workflow | Solution |
| :--- | :--- | :--- | :--- |
| **GAP-V1-01** | 1. Mobile & Laptop Repair | Logging a `WarrantyClaim` against an issued `Warranty` in `/verticals/repair` | Add `createWarrantyClaim` in `repairDomainService`, `createWarrantyClaimAction`, and a Warranty Claims card in `RepairVerticalClient`. |
| **GAP-V2-01** | 2. RO, AC & Home Services | Completing a `ScheduledVisit` / `MaintenanceSchedule` visit in `/verticals/home-services` | Add `completeScheduledVisit` in `homeServicesDomainService`, `completeScheduledVisitAction`, and a 1-click "Mark Visit Completed" button in `HomeServicesVerticalClient`. |
| **GAP-V3-01** | 3. Salons & Beauty Studios | Redeeming a session from a `ServicePackage` (`PackageRedemption`) and settling Stylist `Commission` (`EARNED -> PAID`) | Add `redeemServicePackage` and `settleStylistCommission` in `salonDomainService` and wire them in `SalonVerticalClient`. |
| **GAP-V6-01** | 6. Agencies & Studios | Converting a `Lead` to a `Client` (`convertLeadToClient`) and marking an `ISSUED` `ClientInvoice` as `PAID` (`markClientInvoicePaid`) | Add `convertLeadToClient` and `markClientInvoicePaid` in `agencyDomainService` and wire them in `AgencyVerticalClient`. |

---

## 4. Shared Partner Management & Owner Command Centre Gaps (Parts 7 & 8)

| Gap ID | Gap Description | Current State | Solution |
| :--- | :--- | :--- | :--- |
| **GAP-PRT-01** | Partner & Payables Management (Suppliers, Contractors, Freelancers, Referral Agents, Co-Owner Profit Distributions) | `Supplier`, `PurchaseOrder`, and `Commission` exist, but partner settlements and co-owner profit distributions are not unified or separated from operating expenses. | Build `partnerService` (`src/server/services/partner.service.ts`) and `/partners` page tracking Suppliers, Contractors/Freelancers, Referral Agents, and Co-Owners, ensuring owner profit distributions are strictly separated from operating expenses and never double-counted. |
| **GAP-OCC-01** | BizFlow Owner Command Centre (`/command-centre`) | `/dashboard` shows operational KPIs, but owners need a dedicated executive Command Centre distinguishing **Earned Revenue**, **Cash Collected**, **Outstanding Receivables**, **Operating Expenses**, **Gross Profit**, **Operating Profit**, **Partner/Supplier Payables**, **Branch Performance**, and **Subscription Status**. | Build `/command-centre` (`src/app/(dashboard)/command-centre/page.tsx`) backed by traceable integer-paise accounting rules. |

---

## 5. Public Marketing Website, Legal Pages & SEO Gaps (Parts 10 & 18)

| Gap ID | Gap Description | Current State | Solution |
| :--- | :--- | :--- | :--- |
| **GAP-WEB-01** | Dedicated `/faq`, `/security`, `/refund-policy`, `/cookies`, and `/support` public pages | Currently covered only partially inside `/help`, `/privacy`, `/terms`, and `/contact`. | Create dedicated `/faq`, `/security`, `/refund-policy`, `/cookies`, and `/support` pages under `src/app/(marketing)/` and link them in `PublicNavbar` and `PublicFooter`. |
| **GAP-WEB-02** | Server-side Contact & Support Inquiry Action with Spam Protection | `/contact` validates client-side and triggers `mailto:`. | Add `submitContactInquiryAction` (`src/server/actions/contact.ts`) with Zod validation, honeypot spam rejection, and sliding-window rate limiting. |
| **GAP-SEO-01** | `sitemap.ts`, `robots.ts`, OpenGraph metadata, and private dashboard `noindex` | Missing `src/app/sitemap.ts` and `src/app/robots.ts`. | Create `src/app/sitemap.ts` (all 21 public marketing routes), `src/app/robots.ts` (allowing public pages, disallowing `/dashboard`, `/work-orders`, `/customers`, `/invoices`, `/money-guard`, `/inventory`, `/staff`, `/reports`, `/settings`, `/verticals`, `/command-centre`, `/partners`, `/billing`, `/api`), and add `robots: { index: false, follow: false }` to `(dashboard)/layout.tsx`. |
