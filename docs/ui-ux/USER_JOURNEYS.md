# BizFlow — Core User Journeys

Every journey below maps strictly to implemented services and server actions.

---

## Journey 1: Prospective Owner → Registration → Workspace Onboarding
1. **Discovery (`/` → `/solutions/repair-centers` → `/pricing`):** Owner explores live workflow previews and transparent free workspace terms.
2. **Registration (`/register`):** Submits Full Name, Email, Password (`registerAction`). If email confirmation is required, verifies via `/auth/callback`.
3. **Onboarding (`/onboarding`):** Authenticated user with 0 memberships is routed by `DashboardLayout` to `/onboarding`. Submits Business Name, Owner Name, Phone, City, Workflow Template (`REPAIR`, `RO_SERVICE`, `AC_SERVICE`, or `INSTALLATION`), and Ticket Prefix (`createOrganizationAction`).
4. **Landing (`/dashboard`):** Atomic transaction creates `Organization`, `BusinessProfile`, `OrganizationMember` (`OWNER`), and `StaffMember` (`OWNER`), sets `bf.activeOrgId` cookie, and loads the live dashboard.

---

## Journey 2: Walk-In Customer Intake & Printable Receipt (Receptionist / Staff)
1. **Customer Lookup (`/customers` or `/work-orders/new`):** Searches by 10-digit phone number. If new, creates customer at `/customers/new` (`createCustomerAction` with phone normalization and duplicate check).
2. **Create Work Order (`/work-orders/new?customerId=<id>`):** Selects template, enters device/asset brand/model/serial, reported complaint, priority, agreed amount in rupees, and expected completion date (`createWorkOrderAction`).
3. **Upload Intake Evidence (`/work-orders/[id]`):** Uploads `BEFORE_PHOTO` (validated ≤2MB, magic-byte checked, stored in private `evidence-vault`).
4. **Advance Advance Payment & Print Receipt (`/work-orders/[id]` → `/work-orders/[id]/receipt`):** Records cash/UPI advance (`recordPaymentAction` with UUID `idempotencyKey`) and clicks `Print Receipt` (`window.print()`).

---

## Journey 3: VoiceDesk Multilingual Draft → Human Confirmation (Technician / Staff)
1. **Transcript Entry (`/voice-desk`):** Selects input language (`en`, `hi`, or `mr`), optionally picks existing customer, and pastes/types conversational message (`createDraftAction`).
2. **Human Review:** Reviews deterministic parser output (`AIIntakeDraft`) and highlighted missing fields (e.g., customer or agreed amount).
3. **Approve or Discard:** Selects customer, adjusts title/amount/template, and clicks `Approve & Create Work Order` (`confirmDraftAction` — atomic `updateMany` on `status: "DRAFT"`). Never auto-creates without human confirmation.

---

## Journey 4: Bench/Field Execution, Quotation Approval & Completion (Technician / Manager)
1. **Open Assigned Job (`/work-orders` → `/work-orders/[id]`):** Technician filters by their name and opens the ticket.
2. **Diagnosis & Quotation:** Updates diagnosis and advances status to `WAITING_APPROVAL` (`changeStatusAction`), which automatically creates a `PENDING` `CustomerApproval` record and logs a `QUOTATION` event in the Job Passport.
3. **Customer Approval:** Once customer approves, staff clicks `Record Customer Approval` (`respondApprovalAction`) and advances status to `REPAIRING` / `IN_PROGRESS` (`WORK_STARTED` event logged).
4. **Costs, After-Photo & Completion:** Records parts/travel cost (`addCostAction`), uploads `AFTER_PHOTO`, and marks status `COMPLETED` / `DELIVERED` (automatically computing `warrantyUntil` from template `warrantyDays`).
5. **Passport Correction (If Needed):** On `/work-orders/[id]/passport`, staff appends a `CORRECTION` event linked via `correctsEventId` without overwriting historical events.

---

## Journey 5: End-of-Day Cash Settlement & Payment Voiding (Manager / Owner)
1. **Review Technician Cash (`/money-guard`):** Manager checks each staff member's `awaitingSettlementPaise` (`Cash Collected − Cash Refunds − Eligible Cash Expenses − Handed Over`).
2. **Record Cash Handover (`/money-guard/settlements`):** Selects technician, receiver (`OWNER` or `MANAGER`, must be different from technician), and rupee amount ≤ awaiting settlement (`createSettlementAction`).
3. **Void Erroneous Payment (`/money-guard/ledger` or `/work-orders/[id]`):** Clicks `Void`, enters mandatory reason (≥5 chars, `voidPaymentAction`). Row remains visible as `VOIDED` with strikethrough amount and audit trail; receivable and cash balances update immediately.

---

## Journey 6: Proactive Exception Resolution (Owner / Manager / Staff)
1. **Alert Detection (`/early-warnings`):** `alertService.refresh` evaluates overdue jobs, unapproved quotes, unpaid completed jobs, unsettled cash (>2 days), missing evidence, low margin (<15%), repeat complaints, warranty expiry, and AMC due dates.
2. **Drill-Down & Action:** Clicks linked ticket (`SF-1004`) or customer (`Sunita Patil`) to collect payment or upload evidence.
3. **Manual Resolution:** Or clicks `Resolve Alert`, enters action taken (`resolveAlertAction`), moving the alert to Resolved History while preventing duplicate re-creation for the same condition.
