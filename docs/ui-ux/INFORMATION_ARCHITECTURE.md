# BizFlow — Information Architecture & Sitemap

---

## 1. Complete Sitemap (Public Website + Auth + Application)

```mermaid
flowchart TD
  subgraph Public["Public Marketing Website (To Be Built — Planned)"]
    P_Home["/ (Homepage)"]
    P_Features["/features"]
    P_Solutions["/solutions"]
    P_Sol_Repair["/solutions/repair-centers"]
    P_Sol_Home["/solutions/home-services"]
    P_Sol_Salons["/solutions/salons"]
    P_Sol_Coaching["/solutions/coaching"]
    P_Sol_Retail["/solutions/retail"]
    P_Sol_Agencies["/solutions/agencies"]
    P_Pricing["/pricing"]
    P_About["/about"]
    P_Contact["/contact"]
    P_Help["/help"]
    P_Privacy["/privacy"]
    P_Terms["/terms"]
    P_Solutions --> P_Sol_Repair & P_Sol_Home & P_Sol_Salons & P_Sol_Coaching & P_Sol_Retail & P_Sol_Agencies
  end

  subgraph Auth["Authentication & Workspace Setup (Implemented)"]
    A_Login["/login"]
    A_Register["/register"]
    A_Forgot["/forgot-password"]
    A_Reset["/reset-password"]
    A_Callback["/auth/callback"]
    A_Onboard["/onboarding"]
    A_Workspaces["/workspaces (Planned Dedicated Selector)"]
  end

  subgraph App["Protected Application Workspace (Implemented Core)"]
    D_Overview["/dashboard (Overview)"]
    WO_List["/work-orders"]
    WO_New["/work-orders/new"]
    WO_Detail["/work-orders/[id] (Includes Costs, Evidence, Approvals)"]
    WO_Edit["/work-orders/[id]/edit"]
    WO_Passport["/work-orders/[id]/passport"]
    WO_Receipt["/work-orders/[id]/receipt"]
    C_List["/customers"]
    C_New["/customers/new"]
    C_Detail["/customers/[id]"]
    C_Edit["/customers/[id]/edit"]
    MG_Overview["/money-guard"]
    MG_Ledger["/money-guard/ledger"]
    MG_Settle["/money-guard/settlements"]
    EW_List["/early-warnings"]
    VD_Intake["/voice-desk"]
    ST_List["/staff"]
    RP_Main["/reports"]
    SE_Main["/settings"]
    PR_User["/profile (Planned User Profile)"]
  end
```

---

## 2. Role-Specific Navigation Matrix

All navigation items respect the server-side RBAC matrix in `src/server/auth/permissions.ts`. Hidden links are a UX convenience only; server actions and routes enforce permissions independently.

| Navigation Item | Route | `OWNER` | `MANAGER` | `STAFF` | `RECEPTIONIST` | `TECHNICIAN` |
| :--- | :--- | :-: | :-: | :-: | :-: | :-: |
| **Overview** | `/dashboard` | Yes | Yes | Yes | Yes | Yes |
| **Work Orders** | `/work-orders` | Yes | Yes | Yes | Yes | Yes |
| **Customers** | `/customers` | Yes | Yes | Yes | Yes | Read via Job |
| **MoneyGuard** | `/money-guard` | Full | Full | Record/Cost | Record Only | Record/Cost |
| **Early Warnings** | `/early-warnings` | Full | Full | Full | View Only | View Only |
| **VoiceDesk** | `/voice-desk` | Yes | Yes | Yes | Yes | Yes |
| **Team & Staff** | `/staff` | Manage | Manage | Hidden | Hidden | Hidden |
| **Reports** | `/reports` | Yes | Yes | Yes | Hidden | Hidden |
| **Settings** | `/settings` | Full (+Reset) | Edit (No Reset) | Hidden | Hidden | Hidden |
| **Template Switcher** | Sidebar Control | Interactive | Interactive | Read-Only Badge | Read-Only Badge | Read-Only Badge |
| **Workspace Switcher** | Sidebar / `/workspaces` | Yes | Yes | Yes | Yes | Yes |

---

## 3. Structural Improvements to Existing Application IA
1. **Separate Public Root (`/`) from Application (`/dashboard`):**
   - Update `/` to serve the public marketing homepage for unauthenticated visitors while providing an instant "Go to Workspace →" action for signed-in users.
2. **Organize Work Order Detail (`/work-orders/[id]`) into Focused Sections:**
   - **Header Strip:** Ticket #, Status Badge, Priority, Customer link, Quick Actions (Advance Status, Print Receipt, Open Full Passport, Edit).
   - **Financial Summary Bar:** 5 tabular-numeral cards (Agreed, Collected, Balance/Overpaid, Job Costs, Est. Profit).
   - **Two-Column Operational Layout:**
     - *Primary (Left 2/3):* Technical Details (Complaint, Diagnosis, Work Performed, Parts Used), Evidence Gallery & Upload, and Recent Passport Timeline.
     - *Secondary (Right 1/3):* Workflow & Customer Approval Card, Payment Ledger & Record Form, Direct Job Costs & Form.
3. **Role-Scoped Sidebar & Controls:**
   - Pass `userRole` in `AppShell` to filter top-level navigation items and disable the sidebar template-switching dropdown for roles without `settings:manage`.
