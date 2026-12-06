# BizFlow — Product Specification

**Tagline**: *Every job accounted for. Every rupee tracked. Every customer connected.*  
**Category**: Business Operations and Accountability SaaS  
**Target Market**: Small and medium-sized service businesses in India (expanding globally).

---

## 1. Initial Business Categories & Workflows

BizFlow unifies four primary business domains onto a single configurable platform:

1. **Mobile & Laptop Repair Shops**:
   - In-shop device intake, diagnosis, quotation, customer approval, component sourcing, repair bench execution, quality checks, ready for pickup, handover delivery, and warranty creation.
2. **RO Water Purifier Service Agencies**:
   - On-site routine filter/membrane replacement, scheduled visits, technician tracking, customer sign-off, water TDS verification, and AMC renewal reminders.
3. **AC Repair & Maintenance Businesses**:
   - On-site diagnostics, inspection, coil cleaning, gas recharge, compressor repairs, emergency breakdown calls, and seasonal AMC service contracts.
4. **CCTV & Solar Installation & Maintenance**:
   - Multi-phase project delivery: customer enquiry, site feasibility survey, quotation, customer approval, scheduled execution, hardware installation, commissioning tests, and customer handover.

---

## 2. Core Differentiators

### A. Job Passport
An append-only, tamper-evident chronological timeline of every event in a job's lifecycle:
- Ticket creation, reported symptoms, technician assignments, quotations, customer approval / rejection, work start, progress notes, parts used, before-and-after photo attachments, payment receipts, completion stamps, and warranty certificates.
- Audit Integrity: Historic events cannot be secretly deleted or altered. Corrections are appended as linked correction events.

### B. MoneyGuard
Complete financial accountability and technician cash reconciliation:
- **Integer Paise Storage**: All currency is stored as integer paise (`amountPaise`). Floating-point arithmetic is forbidden.
- **Payment Ledger**: Auditable log of all customer payments (Cash, UPI, Card, Net Banking). Non-destructive void workflow requiring explicit justification.
- **Job Costing**: Direct costs for replacement parts, external labour, and conveyance. Separates revenue from estimated profit.
- **Technician Cash Reconciliation**: Real-time cash-in-hand calculation:
  $$\text{Awaiting Settlement} = \text{Cash Collected} - \text{Cash Refunds} - \text{Eligible Cash Expenses} - \text{Cash Handed Over}$$
- **Formal Settlements**: Signed handover records between technicians and managers/owners.

### C. Early Warnings Exception Engine
A deterministic, rule-based exception inbox that flags operational and financial problems before they cause customer or cash loss:
- Overdue jobs past promised delivery date.
- Quotations stalled awaiting customer approval.
- Delivered jobs with unpaid balances.
- Unreconciled technician cash older than 2 days.
- Completed jobs lacking photographic or documented evidence.
- Thin or negative gross profit margins (< 15%).
- Repeat customer complaints for the same device/equipment within 90 days.
- Warranties expiring within 14 days and upcoming AMC maintenance visits.

### D. VoiceDesk Foundation
Multilingual voice and message intake interface:
- Technicians or receptionists submit messages or voice transcripts in English, Hindi, Marathi, or Hinglish.
- Deterministic regex & keyword extraction parses issues, estimated prices, urgency, and work modes.
- Human-in-the-loop: work orders are never created automatically; a staff member reviews and approves all extracted fields.
- Clean adapter architecture ready for Gemini multimodal transcription and WhatsApp Cloud API webhooks.
