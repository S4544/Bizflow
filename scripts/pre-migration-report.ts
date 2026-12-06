import fs from "node:fs";
import crypto from "node:crypto";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

function sha256(filePath: string): string {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

async function main() {
  const integrity = await db.$queryRawUnsafe<Array<{ integrity_check: string }>>("PRAGMA integrity_check;");
  const fkViolations = await db.$queryRawUnsafe<Array<unknown>>("PRAGMA foreign_key_check;");

  const counts = {
    Organization: await db.organization.count(),
    OrganizationMember: await db.organizationMember.count(),
    BusinessProfile: await db.businessProfile.count(),
    Customer: await db.customer.count(),
    Site: await db.site.count(),
    Asset: await db.asset.count(),
    StaffMember: await db.staffMember.count(),
    WorkOrder: await db.workOrder.count(),
    WorkOrderEvent: await db.workOrderEvent.count(),
    WorkOrderEvidence: await db.workOrderEvidence.count(),
    CustomerApproval: await db.customerApproval.count(),
    Payment: await db.payment.count(),
    JobCost: await db.jobCost.count(),
    CashSettlement: await db.cashSettlement.count(),
    Alert: await db.alert.count(),
    AIIntakeDraft: await db.aIIntakeDraft.count(),
    ServiceContract: await db.serviceContract.count(),
    ScheduledVisit: await db.scheduledVisit.count(),
    CommunicationLog: await db.communicationLog.count(),
    AuditLog: await db.auditLog.count(),
  };

  const [workOrders, payments, costs, settlements, orgs] = await Promise.all([
    db.workOrder.findMany({ select: { id: true, ticketNumber: true, status: true, agreedAmountPaise: true }, orderBy: { createdAt: "asc" } }),
    db.payment.findMany({ select: { id: true, amountPaise: true, kind: true, method: true, status: true } }),
    db.jobCost.findMany({ select: { id: true, amountPaise: true, paidInCash: true } }),
    db.cashSettlement.findMany({ select: { id: true, amountPaise: true } }),
    db.organization.findMany({ select: { id: true, name: true, template: true, ticketPrefix: true } }),
  ]);

  const totalsPaise = {
    workOrderAgreedAll: workOrders.reduce((s, w) => s + w.agreedAmountPaise, 0),
    workOrderAgreedNonCancelled: workOrders.filter((w) => w.status !== "CANCELLED").reduce((s, w) => s + w.agreedAmountPaise, 0),
    paymentsRecordedPositive: payments.filter((p) => p.status !== "VOIDED" && p.kind === "PAYMENT").reduce((s, p) => s + p.amountPaise, 0),
    paymentsRefunds: payments.filter((p) => p.status !== "VOIDED" && p.kind === "REFUND").reduce((s, p) => s + p.amountPaise, 0),
    paymentsVoided: payments.filter((p) => p.status === "VOIDED").reduce((s, p) => s + p.amountPaise, 0),
    jobCostsAll: costs.reduce((s, c) => s + c.amountPaise, 0),
    jobCostsPaidInCash: costs.filter((c) => c.paidInCash).reduce((s, c) => s + c.amountPaise, 0),
    cashSettlementsTotal: settlements.reduce((s, x) => s + x.amountPaise, 0),
  };

  const devDbHash = sha256("prisma/dev.db");
  const backupPath = "backups/phase2-20261114-143455/dev.db";
  const backupHash = fs.existsSync(backupPath) ? sha256(backupPath) : null;

  console.log(
    JSON.stringify(
      {
        integrity,
        fkViolations,
        devDbHash,
        backupHash,
        counts,
        totalsPaise,
        organizations: orgs,
        sampleWorkOrders: workOrders.slice(0, 5),
      },
      null,
      2,
    ),
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
