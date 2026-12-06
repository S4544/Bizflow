# BizFlow — User Personas & Role Architecture

Primary launch audience: **Small and medium repair and technical service businesses** (mobile/laptop repair centers, RO water purifier agencies, AC service teams, CCTV & solar installers), expanding progressively to home services, salons, coaching, retail, and agencies.

---

## 1. Business Owner (`OWNER`)
- **Profile:** Proprietor running 1–3 service outlets with 3–15 staff members. Often away from the counter; checks numbers morning and evening on mobile or laptop.
- **Main Goals:**
  - Know exactly how much cash and UPI was collected today.
  - Ensure technicians hand over field cash promptly.
  - Spot overdue jobs, unapproved quotes, and low-margin jobs before customers complain.
- **Important Information:** Cash awaiting handover, pending customer balances, overdue active jobs, estimated profit, high-severity Early Warnings, and audit history.
- **Primary Actions:** Record/verify cash settlements, void erroneous payments with a reason, manage staff & roles, configure business settings, review reports, and export workspace data.
- **Navigation Visibility:** Full navigation (Overview, Work Orders, Customers, MoneyGuard, Early Warnings, VoiceDesk, Team, Reports, Settings, Workspace Switcher).
- **Permission Restrictions:** None (sole role permitted to run `data:reset` and manage `OrganizationMember` owners).
- **Ideal Landing Screen:** `/dashboard` (Executive & Financial Overview).

---

## 2. Shop / Operations Manager (`MANAGER`)
- **Profile:** Runs daily floor and field dispatch, handles escalations, reconciles technician cash at shift end, and approves quotations.
- **Main Goals:**
  - Keep jobs moving from intake to delivery without bottlenecks.
  - Assign/reassign technicians based on active workload.
  - Collect and settle cash from field technicians.
- **Important Information:** Unassigned and overdue work orders, waiting-for-approval jobs, technician active job counts, and unsettled technician cash.
- **Primary Actions:** Create/edit work orders, assign technicians, record/void payments, receive cash settlements, resolve Early Warnings, and manage staff roster.
- **Navigation Visibility:** Full navigation (Overview, Work Orders, Customers, MoneyGuard, Early Warnings, VoiceDesk, Team, Reports, Settings).
- **Permission Restrictions:** Blocked server-side from `data:reset` (`resetDemoAction`) and owner-level membership deletion.
- **Ideal Landing Screen:** `/dashboard` (with prominent operational exceptions & dispatch queue).

---

## 3. Operations Staff (`STAFF`) & Front-Desk Receptionist (`RECEPTIONIST`)
- **Profile:** Counter staff greeting walk-in customers, logging device condition, printing intake receipts, following up on quotes, and collecting counter payments.
- **Main Goals:**
  - Log a new customer and work order in under 60 seconds.
  - Print or share a clean receipt immediately.
  - Check job status when a customer calls or walks in.
- **Important Information:** Customer search by phone/name, ticket status, quotation approval state, balance due on delivery, and printable receipt.
- **Primary Actions:**
  - Both `STAFF` & `RECEPTIONIST`: Create/edit customers, create/edit work orders, advance status, record customer approval/acknowledgement, upload intake photos, record payments, use VoiceDesk intake.
  - `STAFF` additionally: Record job costs (`money:add_cost`), resolve alerts (`alert:resolve`), and view reports (`reports:view`).
- **Navigation Visibility:**
  - `RECEPTIONIST`: Overview, Work Orders, Customers, MoneyGuard (Collections view only — no void/settlement controls), VoiceDesk. (Hide Team management, Settings, and Reports).
  - `STAFF`: Overview, Work Orders, Customers, MoneyGuard, Early Warnings, VoiceDesk, Reports. (Hide Team management and Settings).
- **Permission Restrictions:** Blocked server-side from `money:void_payment`, `money:settle_cash`, `staff:manage`, `settings:manage`, `data:export`, and `data:reset`.
- **Ideal Landing Screen:** `/work-orders` (with quick "+ New Work Order" and phone search bar focused).

---

## 4. Field / Bench Technician (`TECHNICIAN`)
- **Profile:** Repairs devices at the bench or visits customer sites for RO/AC/CCTV/Solar work. Uses a smartphone on-site with one hand.
- **Main Goals:**
  - See assigned jobs and customer/site address clearly.
  - Record diagnosis, parts used, before/after photos, and cash collected without paperwork.
- **Important Information:** Assigned open work orders, reported complaint, scheduled time, site address, and personal unsettled cash balance.
- **Primary Actions:** Update job status, enter diagnosis & parts used, upload before/after evidence photos, add job costs (including cash expenses), record customer payment, and parse voice/text notes via VoiceDesk.
- **Navigation Visibility:** Overview (Technician focus), Work Orders, VoiceDesk, MoneyGuard (Personal cash position & payment recording). (Hide Team management, Settings, Reports, and Early Warnings resolution).
- **Permission Restrictions:** Blocked server-side from `work_order:ack`, `money:void_payment`, `money:settle_cash`, `alert:resolve`, `staff:manage`, `settings:manage`, `reports:view`, `data:export`, and `data:reset`.
- **Ideal Landing Screen:** `/work-orders?technicianId=<self>` (My Assigned Jobs queue).

---

## 5. Future Customer-Facing Service Tracking User *(Roadmap — Not Yet Implemented)*
- **Profile:** End customer checking repair status, viewing quotation, or downloading warranty receipt via a read-only link.
- **Status:** Architectural boundary only (`CustomerApproval` and printable receipt exist for staff use; no public customer portal route exists yet).
