# BizFlow — Application & Dashboard UX Specification

---

## 1. Application Shell (`AppShell`) & Role-Aware Navigation

### 1.1 Desktop & Mobile Shell Wireframe
```text
+------------------------+----------------------------------------------------------+
| [BF] BizFlow           | [=]  SmartFix Mobile & Laptop Care   [EN v] [Bell:3] [+Job]|
| Workspace: SmartFix  v +----------------------------------------------------------+
| Template: Repair     v |                                                          |
|------------------------|  Overview                           [Today][7d][30d][Custom]
| * Overview             |                                                          |
|   Work Orders          |  OPERATIONAL PULSE                                       |
|   Customers            |  +---------------+ +---------------+ +-----------------+ |
|   MoneyGuard           |  | Active Jobs   | | Completed(30d)| | Overdue Jobs    | |
|   Early Warnings   (3) |  | 6             | | 4             | | 2  (Needs Attn) | |
|   VoiceDesk            |  +---------------+ +---------------+ +-----------------+ |
|   Team & Staff         |                                                          |
|   Reports              |  FINANCIAL ACCOUNTABILITY (MONEYGUARD)                   |
|   Settings             |  +-----------+ +-----------+ +------------+ +----------+ |
|------------------------|  | Cash (30d)| | UPI (30d) | | Pending Bal| | Tech Cash| |
| [R] Rajesh (OWNER) [->] |  | ₹9,700    | | ₹2,500    | | ₹11,800    | | ₹8,700   | |
+------------------------+----------------------------------------------------------+
```

### 1.2 Role-Aware Shell Rules
- **Workspace Switcher:** Visible to all authenticated users; lists memberships from `getUserOrganizations()` + `+ New` (`/onboarding`) and link to `/workspaces`.
- **Template Switcher:** Interactive dropdown for `OWNER` and `MANAGER` (`settings:manage`); rendered as a read-only workflow badge for `STAFF`, `RECEPTIONIST`, and `TECHNICIAN`.
- **Navigation Filtering:**
  - `STAFF`: Hides `Team & Staff` and `Settings`.
  - `RECEPTIONIST`: Hides `Team & Staff`, `Reports`, and `Settings`.
  - `TECHNICIAN`: Hides `Customers` (top-level), `Team & Staff`, `Reports`, and `Settings`.
- **User Footer:** Clicking user name/avatar opens `/profile`; logout button calls `logoutAction`.

---

## 2. Dashboard (`/dashboard`) — Role-Prioritized Specification

### 2.1 Section Hierarchy
1. **Top Action & Date Header:**
   - Page title, workspace tagline, quick `+ Create Work Order` CTA (`/work-orders/new`), and `DateRangeFilter` (`today`, `7d`, `30d`, `custom`).
2. **Row 1 — Operational & Financial KPI Grid (8 `StatCard`s, Grouped Clearly):**
   - *Operations:* `Active Jobs`, `Completed (Range)`, `Overdue Jobs` (links to `/work-orders`).
   - *MoneyGuard:* `Cash Collected (Range)`, `UPI Collected (Range)`, `Pending Customer Balances`, `Tech Cash Unsettled` (links to `/money-guard/settlements`), `Estimated Profit (Range)`.
   - *Role Adaptation:* For `TECHNICIAN` and `RECEPTIONIST`, `Estimated Profit` is de-emphasized or hidden in favor of active job & collection cards.
3. **Row 2 — Active Pipeline & Early Warnings (2:1 Split):**
   - *Left (2 cols):* `Active Jobs by Status` horizontal/vertical bar chart (`StatusChart` in forest-green `#1B4332`).
   - *Right (1 col):* `Early Warnings Summary` card with High/Medium/Low severity counts and direct link to `/early-warnings`.
4. **Row 3 — Recent Job Passport Activity & Technician Cash/Workload (2:1 Split):**
   - *Left (2 cols):* Chronological feed of the 8 most recent `WorkOrderEvent`s with clickable ticket badges linking to `/work-orders/[id]/passport`.
   - *Right (1 col):* Technician roster showing active job count, completed count, and unsettled cash held (`cashAwaitingPaise`).
5. **Row 4 — Upcoming Warranty Expiries & AMC Service Reminders (1:2 Split):**
   - Next 30 days of expiring warranties and active `ServiceContract` due dates.

---

## 3. Core Operational Screen Refinements

### 3.1 Work Order Detail (`/work-orders/[id]`)
- **Action Bar:** Back to `/work-orders`, `Job Passport` (`/passport`), `Print Receipt` (`/receipt`), `Edit` (`/edit`).
- **Role-Aware Controls:**
  - `VoidPaymentButton` (`pay.void`) is rendered only when `userRole` is `OWNER` or `MANAGER` (and always enforced server-side by `assertPermission(ctx, "money:void_payment")`).
  - `CostForm` is rendered only for `OWNER`, `MANAGER`, `STAFF`, and `TECHNICIAN` (hidden for `RECEPTIONIST`, matching `money:add_cost`).
  - `AcknowledgeButton` is rendered only for `OWNER`, `MANAGER`, `STAFF`, and `RECEPTIONIST` (hidden for `TECHNICIAN`, matching `work_order:ack`).

### 3.2 MoneyGuard (`/money-guard`, `/money-guard/ledger`, `/money-guard/settlements`)
- **Sub-Navigation (`MoneyNav`):**
  - `Overview` (`/money-guard`): Technician cash position table (`Collected`, `Refunds`, `Cash Expenses`, `Handed Over`, `Awaiting Settlement`), collection by payment method, and overpaid job warnings.
  - `Payment Ledger` (`/money-guard/ledger`): Filterable ledger with void status badges and void reason tooltips.
  - `Cash Settlements` (`/money-guard/settlements`): Visible/actionable for `OWNER` and `MANAGER` (`money:settle_cash`); read-only history for other roles.

### 3.3 States & Feedback Across All Application Pages
- **Loading State:** `src/app/(dashboard)/loading.tsx` warm stone skeleton blocks matching card grid geometry.
- **Empty State:** Dashed stone border (`border-[#D6D3C9]`) with clear explanation and primary next-step CTA where applicable.
- **Error State:** `src/app/(dashboard)/error.tsx` with non-destructive retry button and zero stack-trace leakage.
- **Confirmation Dialogs:** Required before voiding any payment (mandatory reason ≥5 chars), resolving an Early Warning (mandatory note ≥3 chars), deactivating staff, or resetting demo data (`RESET DEMO DATA`).
