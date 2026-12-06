# BizFlow — Supabase Migration Plan

This document outlines the architectural roadmap for migrating BizFlow from local SQLite to production Supabase PostgreSQL.

---

## 1. Tables Migrating to PostgreSQL

All models currently defined in `prisma/schema.prisma` map directly to PostgreSQL tables:
- `Organization`, `OrganizationMember`, `BusinessProfile`
- `Customer`, `Site`, `Asset`
- `StaffMember`, `WorkOrder`, `WorkOrderEvent`, `WorkOrderEvidence`, `CustomerApproval`
- `Payment`, `JobCost`, `CashSettlement`
- `Alert`, `AIIntakeDraft`, `ServiceContract`, `ScheduledVisit`, `AuditLog`, `CommunicationLog`

### Required PostgreSQL Data Types
- **IDs**: UUID (`gen_random_uuid()`) or CUID.
- **Monetary amounts**: `bigint` for integer paise (supports arbitrary scale without precision loss).
- **Timestamps**: `timestamptz` (UTC timestamp with timezone).
- **Text & Transcripts**: `text`.
- **JSON Fields**: `jsonb` for `AIIntakeDraft.extractedJson`.

---

## 2. Authentication & Multi-Tenant Membership

- **Supabase Auth**: Users sign up via Supabase Auth (`auth.users`).
- **Organization Membership**:
  - `OrganizationMember.userRef` maps to `auth.users.id`.
  - Roles: `OWNER`, `MANAGER`, `TECHNICIAN`, `RECEPTIONIST`.
- **JWT Custom Claims**:
  - A Supabase Auth hook injects `organization_id` and `user_role` into the user's JWT access token:
    ```sql
    create or replace function public.custom_access_token_hook(event jsonb)
    returns jsonb language plpgsql stable as $$
    declare
      claims jsonb;
      org_id uuid;
      role_name text;
    begin
      select organization_id, role into org_id, role_name
      from public."OrganizationMember"
      where user_ref = (event->>'user_id')::uuid limit 1;

      claims := event->'claims';
      claims := jsonb_set(claims, '{organization_id}', to_jsonb(org_id));
      claims := jsonb_set(claims, '{user_role}', to_jsonb(role_name));
      event := jsonb_set(event, '{claims}', claims);
      return event;
    end;
    $$;
    ```

---

## 3. PostgreSQL Row Level Security (RLS) Policies

Every tenant table must enable RLS:

```sql
alter table "WorkOrder" enable row level security;
alter table "Customer" enable row level security;
alter table "Payment" enable row level security;
alter table "CashSettlement" enable row level security;
alter table "WorkOrderEvent" enable row level security;

-- Reusable tenant isolation policy
create policy "Tenant isolation policy" on "WorkOrder"
  for all using (
    organization_id = (auth.jwt()->>'organization_id')::uuid
  );
```

### Role-Based Restrictions
- **Technicians**: Can read jobs assigned to them, update status, and record cash payments. Cannot void payments or access organization settings.
- **Managers / Owners**: Full access to MoneyGuard ledger, settlements, and staff administration.

---

## 4. Private Storage Buckets

- **Bucket**: `evidence-vault` (Private, non-public).
- **Path Convention**: `{organization_id}/{work_order_id}/{evidence_id}.{ext}`.
- **Access Policy**: Signed URLs generated server-side with 15-minute expirations, or streaming proxy via server action with tenant verification.
- **Upload Validation**: Enforce 2MB size limit and file type allowlist in Supabase Storage policies.

---

## 5. Background Jobs & Database Triggers

- **Early Warnings Evaluation**: Scheduled cron via `pg_cron` or Supabase Edge Functions executing every 30 minutes to evaluate overdue jobs, aged cash, and expiring warranties.
- **Append-only Event Enforcement**: PostgreSQL trigger preventing updates or deletes on `WorkOrderEvent` and `AuditLog`:
  ```sql
  create or replace function prevent_event_mutation()
  returns trigger language plpgsql as $$
  begin
    raise exception 'Events and audit logs are append-only and cannot be updated or deleted.';
  end;
  $$;

  create trigger trg_immutable_events
  before update or delete on "WorkOrderEvent"
  for each row execute function prevent_event_mutation();
  ```

---

## 6. Migration Verification Checklist

1. Run automated test suite with `DATABASE_URL` pointing to staging Supabase PostgreSQL.
2. Verify cross-tenant data leakage is impossible when querying with non-matching tenant JWTs.
3. Verify payment voiding and Job Passport corrections maintain full audit integrity.
4. Verify storage bucket signed URL access expires after configured time-to-live.
