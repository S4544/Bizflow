# BizFlow — Database Schema & Data Models

BizFlow stores all data in a local SQLite database (`prisma/dev.db`) during development, designed for a direct migration to PostgreSQL (Supabase).

## 1. Core Principles

- **Integer Currency**: All monetary fields are suffixed with `Paise` (e.g. `amountPaise`, `agreedAmountPaise`). `₹1,500.50` is stored as `150050`. Floating-point currency arithmetic is prohibited.
- **Tenant Scoping**: Every business entity carries an `organizationId` foreign key with an index.
- **Audit Preservation**: Deleting financial records (`Payment`, `CashSettlement`) or historical events (`WorkOrderEvent`) is disabled. Payments support a soft `VOIDED` status with mandatory reason logging.

## 2. Models Summary

| Model | Purpose | Key Relations |
|---|---|---|
| `Organization` | Workspace / Tenant root | Profile, Members, Customers, WorkOrders |
| `OrganizationMember` | Future Supabase Auth user linkage | Belongs to `Organization` |
| `BusinessProfile` | Company name, logo, contact, default workflow | 1:1 with `Organization` |
| `Customer` | Client directory, normalized phone | Has many `WorkOrders`, `Payments`, `Assets` |
| `Site` | On-site service or installation location | Belongs to `Customer` |
| `Asset` | Equipment / device serviced (Phone, RO, AC, CCTV) | Belongs to `Customer` |
| `StaffMember` | Technicians, managers, receptionists | Work orders, settlements, payments |
| `WorkOrder` | Central job ticket entity | Customer, Technician, Asset, Site |
| `WorkOrderEvent` | Append-only Job Passport chronological history | Belongs to `WorkOrder` |
| `WorkOrderEvidence` | Uploaded before/after photos, notes, GPS | Belongs to `WorkOrder` |
| `CustomerApproval` | Quotation and approval sign-off | Belongs to `WorkOrder` |
| `Payment` | Customer payments (Cash, UPI, Card, Net Banking) | WorkOrder, Customer, Technician |
| `JobCost` | Direct parts, labour, and travel expenses | Belongs to `WorkOrder` |
| `CashSettlement` | Technician cash handover to owner/manager | Technician, ReceivedBy Staff |
| `Alert` | Deterministic operational exception records | Customer, WorkOrder, Technician |
| `AIIntakeDraft` | Multilingual VoiceDesk transcription drafts | Belongs to `Organization` |
| `ServiceContract` | Annual Maintenance Contracts (AMC) | Customer, Asset |
| `ScheduledVisit` | Scheduled technician field appointments | WorkOrder, Technician |
| `AuditLog` | System-wide audit log for administrative changes | Belongs to `Organization` |
| `CommunicationLog` | Disconnected interface for future WhatsApp / SMS | Customer, WorkOrder |
