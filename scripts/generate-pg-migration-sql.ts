import fs from "node:fs";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

function q(val: unknown): string {
  if (val === null || val === undefined) return "NULL";
  if (typeof val === "boolean") return val ? "TRUE" : "FALSE";
  if (typeof val === "number") return String(val);
  if (val instanceof Date) return `'${val.toISOString()}'::timestamptz`;
  return `'${String(val).replace(/'/g, "''")}'`;
}

function insertRows(table: string, cols: string[], rows: Array<Record<string, unknown>>): string {
  if (rows.length === 0) return `-- ${table}: 0 rows\n`;
  const colList = cols.map((c) => `"${c}"`).join(", ");
  const values = rows
    .map((r) => `(${cols.map((c) => q(r[c])).join(", ")})`)
    .join(",\n  ");
  return `INSERT INTO "${table}" (${colList}) VALUES\n  ${values}\nON CONFLICT DO NOTHING;\n\n`;
}

async function main() {
  const [
    orgs,
    members,
    profiles,
    customers,
    sites,
    assets,
    staff,
    workOrders,
    events,
    evidence,
    approvals,
    payments,
    costs,
    settlements,
    alerts,
    drafts,
    contracts,
    visits,
    comms,
    audits,
  ] = await Promise.all([
    db.organization.findMany(),
    db.organizationMember.findMany(),
    db.businessProfile.findMany(),
    db.customer.findMany(),
    db.site.findMany(),
    db.asset.findMany(),
    db.staffMember.findMany(),
    db.workOrder.findMany(),
    db.workOrderEvent.findMany(),
    db.workOrderEvidence.findMany(),
    db.customerApproval.findMany(),
    db.payment.findMany(),
    db.jobCost.findMany(),
    db.cashSettlement.findMany(),
    db.alert.findMany(),
    db.aIIntakeDraft.findMany(),
    db.serviceContract.findMany(),
    db.scheduledVisit.findMany(),
    db.communicationLog.findMany(),
    db.auditLog.findMany(),
  ]);

  let sql = "BEGIN;\n\n";
  sql += insertRows("Organization", ["id", "name", "template", "ticketPrefix", "createdAt", "updatedAt"], orgs);
  sql += insertRows("OrganizationMember", ["id", "organizationId", "userRef", "role", "createdAt"], members);
  sql += insertRows("BusinessProfile", ["id", "organizationId", "businessName", "ownerName", "phone", "email", "address", "city", "state", "logoUrl", "currency", "language", "dateFormat", "defaultWorkflow", "updatedAt"], profiles);
  sql += insertRows("Customer", ["id", "organizationId", "fullName", "phone", "altPhone", "email", "address", "city", "state", "notes", "createdAt", "updatedAt"], customers);
  sql += insertRows("Site", ["id", "organizationId", "customerId", "label", "address", "city", "latitude", "longitude", "createdAt"], sites);
  sql += insertRows("Asset", ["id", "organizationId", "customerId", "kind", "brand", "model", "serialNumber", "notes", "createdAt"], assets);
  sql += insertRows("StaffMember", ["id", "organizationId", "name", "phone", "role", "joiningDate", "active", "createdAt"], staff);
  sql += insertRows("WorkOrder", ["id", "organizationId", "ticketNumber", "template", "workType", "workMode", "customerId", "siteId", "assetId", "technicianId", "title", "reportedIssue", "diagnosis", "workPerformed", "partsUsed", "priority", "agreedAmountPaise", "status", "scheduledAt", "expectedCompletionAt", "completedAt", "warrantyUntil", "language", "createdAt", "updatedAt"], workOrders);
  sql += insertRows("WorkOrderEvent", ["id", "organizationId", "workOrderId", "type", "description", "actor", "source", "relatedType", "relatedId", "correctsEventId", "createdAt"], events);
  sql += insertRows("WorkOrderEvidence", ["id", "organizationId", "workOrderId", "type", "note", "fileName", "mimeType", "sizeBytes", "filePath", "latitude", "longitude", "createdBy", "createdAt"], evidence);
  sql += insertRows("CustomerApproval", ["id", "organizationId", "workOrderId", "kind", "status", "amountPaise", "requestedAt", "respondedAt", "note"], approvals);
  sql += insertRows("Payment", ["id", "organizationId", "workOrderId", "customerId", "technicianId", "amountPaise", "kind", "method", "status", "notes", "voidReason", "voidedAt", "idempotencyKey", "paidAt", "createdAt"], payments);
  sql += insertRows("JobCost", ["id", "organizationId", "workOrderId", "category", "description", "amountPaise", "paidInCash", "technicianId", "createdAt"], costs);
  sql += insertRows("CashSettlement", ["id", "organizationId", "technicianId", "amountPaise", "receivedById", "settledAt", "notes", "createdAt"], settlements);
  sql += insertRows("Alert", ["id", "organizationId", "dedupeKey", "type", "severity", "description", "recommendedAction", "customerId", "workOrderId", "technicianId", "status", "resolutionNote", "createdAt", "resolvedAt"], alerts);
  sql += insertRows("AIIntakeDraft", ["id", "organizationId", "customerId", "language", "transcript", "parser", "extractedJson", "status", "workOrderId", "createdAt", "confirmedAt"], drafts);
  sql += insertRows("ServiceContract", ["id", "organizationId", "customerId", "assetId", "kind", "startsAt", "endsAt", "nextServiceDue", "amountPaise", "active", "notes"], contracts);
  sql += insertRows("ScheduledVisit", ["id", "organizationId", "workOrderId", "technicianId", "scheduledAt", "status", "notes"], visits);
  sql += insertRows("CommunicationLog", ["id", "organizationId", "customerId", "workOrderId", "channel", "direction", "body", "deliveryStatus", "consentGiven", "createdAt"], comms);
  sql += insertRows("AuditLog", ["id", "organizationId", "action", "entityType", "entityId", "actor", "detail", "createdAt"], audits);
  sql += "COMMIT;\n";

  const outPath = "C:/Users/Swapnil/.gemini/antigravity/brain/5af592c7-3c2c-48ad-842b-2d3be9d996f6/scratch/migrate-data.sql";
  fs.writeFileSync(outPath, sql, "utf8");
  console.log(`Wrote ${sql.length} bytes to ${outPath}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
