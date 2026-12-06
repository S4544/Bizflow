# BizFlow — Homepage Design Specification (`/`)

**Positioning Headline:** *"Your business deserves better than spreadsheets."*  
**Supporting Subheadline:** *"Manage customers, service jobs, payments and your team from one organized workspace. Built for repair centers and service businesses that value every job and every rupee."*  
**Authenticity Rule:** Zero fake testimonials, zero fabricated customer counts, zero fake partner logos, and zero unsupported feature claims. Every visual preview renders real BizFlow components and seeded *SmartFix* data patterns.

---

## 1. Visual Layout & ASCII Wireframe

```text
+-----------------------------------------------------------------------------------+
| [BF] BizFlow     Features   Solutions v   Pricing   Help      Sign In  [Start Free]|
+-----------------------------------------------------------------------------------+
|  EVERY JOB ACCOUNTED FOR · EVERY RUPEE TRACKED                                    |
|                                                                                   |
|  Your business deserves better                                                    |
|  than spreadsheets.                                                               |
|                                                                                   |
|  Manage customers, service jobs, payments and your team from one                  |
|  organized workspace—with append-only job history and technician cash tracking.   |
|                                                                                   |
|  [ Create Free Workspace -> ]   [ Explore Live Workflow Previews ]                |
|                                                                                   |
|  +-----------------------------------------------------------------------------+  |
|  | LIVE PRODUCT PREVIEW: SmartFix Workspace (Interactive Template Switcher)    |  |
|  | [Repair Shop] [RO Service] [AC Maintenance] [CCTV & Solar Installation]     |  |
|  | +-----------------+ +-----------------+ +-----------------+ +-------------+ |  |
|  | | Active Jobs: 6  | | Cash (30d):     | | Pending Balance:| | Tech Cash   | |  |
|  | | 2 Overdue       | | ₹9,700          | | ₹11,800         | | Unsettled   | |  |
|  | +-----------------+ +-----------------+ +-----------------+ +-------------+ |  |
|  | Ticket SF-1001 · iPhone 12 Screen Replacement · DELIVERED · Paid ₹4,500     |  |
|  +-----------------------------------------------------------------------------+  |
+-----------------------------------------------------------------------------------+
```

---

## 2. Twelve-Section Specification

### Section 1: Clean Editorial Navigation Bar
- **Layout:** Sticky top bar (`h-16`), `border-b border-[#E6E4DD]`, warm off-white backdrop (`bg-[#FAF8F5]/95 backdrop-blur`).
- **Left:** BizFlow monogram badge (`bg-[#1B4332] text-white`) + `BizFlow` wordmark.
- **Center:** `Features` (`/features`), `Solutions` dropdown (`/solutions/repair-centers`, `/solutions/home-services`, `/solutions/salons`, `/solutions/coaching`, `/solutions/retail`, `/solutions/agencies`), `Pricing` (`/pricing`), `Help` (`/help`).
- **Right:** Auth-aware actions — if signed out: `Sign In` (`/login`) + primary button `Start Free Workspace` (`/register`); if signed in: `Open Workspace →` (`/dashboard`).

### Section 2: Hero Section & Interactive Product Preview
- **Layout:** Centered editorial header (`max-w-3xl`) above a framed, high-craft interactive preview (`max-w-6xl`).
- **Interactive Preview Component:** Tabs for `Mobile & Laptop Repair`, `RO Water Purifier`, `AC Service`, and `CCTV / Solar Installation`. Switching tabs updates the preview's status pipeline stages, sample ticket rows, and financial cards using real template definitions from `src/templates/`.

### Section 3: The Service Business Reality (Problem → Solution Comparison)
- **Layout:** 2-column contrast grid ("Paper Registers & WhatsApp Chaos" vs. "The BizFlow Standard").
- **4 Real Operational Pain Points Addressed:**
  1. *Disputes over device condition or quoted price* → **Job Passport & Customer Approval Log**.
  2. *Field technicians holding collected cash for days* → **MoneyGuard Technician Cash Reconciliation**.
  3. *Forgotten follow-ups, overdue jobs, and uncollected balances* → **Deterministic Early Warnings**.
  4. *Deleted or overwritten payment rows* → **Immutable Void-With-Reason Financial Ledger**.

### Section 4: Four Core Pillars (Product Feature Overview)
- **Layout:** 2×2 asymmetric editorial grid with thin `1px` borders.
  - **A. Job Passport:** Chronological append-only activity log (`JOB_CREATED`, `QUOTATION`, `WORK_STARTED`, `EVIDENCE_ADDED`, `CORRECTION` linked to original event).
  - **B. MoneyGuard:** Split payments (Cash, UPI, Card, Bank Transfer), direct job costs (Parts, Labour, Travel), estimated profit, and technician cash handovers.
  - **C. Early Warnings:** Automatic exception detection for overdue jobs, pending quote approvals (>2 days), completed jobs with unpaid balance, missing evidence, low margin (<15%), and unsettled cash.
  - **D. VoiceDesk (Multilingual Intake):** Structured EN/HI/MR transcript draft extraction with mandatory human confirmation before any work order is created.

### Section 5: Actual Dashboard & Ledger Anatomy Preview
- **Layout:** Split showcase showing (1) a real Job Passport timeline with a linked correction entry and printable receipt preview, and (2) the MoneyGuard Technician Cash Settlement table (`Collected − Refunds − Eligible Cash Expenses − Handed Over = Awaiting Settlement`).

### Section 6: How BizFlow Works (4-Step Operational Loop)
- **Step 1 — Intake & Ticket Creation:** Log customer, device/asset, complaint, and estimated amount (or extract a draft in VoiceDesk).
- **Step 2 — Diagnosis, Quote & Execution:** Assign a technician, record quotation approval, and attach before/after photo evidence (up to 2MB, magic-byte verified).
- **Step 3 — Collection & Handover:** Collect Cash/UPI, print the service receipt, and automatically track warranty expiry.
- **Step 4 — End-of-Day Cash Settlement:** Reconcile cash held by technicians against manager/owner receipts.

### Section 7: Multi-Industry Solutions Grid
- **Primary Launch Verticals (Native Templates):** Mobile & Laptop Repair (`REPAIR`), RO Water Purifier Agencies (`RO_SERVICE`), AC Repair & Maintenance (`AC_SERVICE`), CCTV & Solar Installation (`INSTALLATION`).
- **Progressive Service Verticals:** Home Services, Salons & Studios, Coaching & Training, Retail & Counter Service, Agencies & Freelancers — each linking to its `/solutions/*` page.

### Section 8: Transparent Free Pricing
- **Honest Positioning:** Free Workspace tier for small service businesses getting organized.
- **Included Capabilities:** Unlimited work orders, customers, Job Passport history, MoneyGuard ledger, Early Warnings, 5 team roles (`OWNER`, `MANAGER`, `STAFF`, `RECEPTIONIST`, `TECHNICIAN`), and JSON workspace export.

### Section 9: Security, Accountability & Data Ownership
- **Factual Technical Assurances:**
  - **Tenant Isolation:** PostgreSQL Row-Level Security (RLS) on all 20 tables.
  - **Append-Only Financial Integrity:** Database triggers prevent silent deletion of payments, job events, or audit logs.
  - **Private Evidence Vault:** Private Supabase Storage bucket with server-verified tenant access and binary signature checks.
  - **Full Data Portability:** One-click JSON workspace export anytime from Settings.

### Section 10: Frequently Asked Questions (FAQ)
- Covers: switching business templates without losing old jobs, how technician cash settlement works, why payments are voided rather than deleted, offline/print receipt support, and English/Hindi/Marathi language support.

### Section 11: Final Call to Action
- High-contrast forest-green card (`bg-[#1B4332] text-[#FAF8F5]`): *"Replace guesswork with a workspace your whole team can trust."* + `Create Your Free Workspace` (`/register`) and `Sign In` (`/login`).

### Section 12: Professional Footer
- 4-column sitemap (`Product`, `Solutions`, `Resources & Help`, `Legal & Security`) + copyright and tagline.
