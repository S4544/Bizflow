/**
 * READ-ONLY database integrity audit. Never writes. Usage:
 *   npx tsx scripts/db-audit.ts            (audits DATABASE_URL from .env)
 * Prints counts, SQLite integrity/foreign-key checks and business-rule anomalies.
 */
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  const out: Record<string, unknown> = {};
  out.integrity = await db.$queryRawUnsafe("PRAGMA integrity_check");
  out.foreignKeyViolations = await db.$queryRawUnsafe("PRAGMA foreign_key_check");

  const [orgs, customers, workOrders, events, payments, costs, settlements, alerts, evidence, staff, drafts, audit] = await Promise.all([
    db.organization.count(), db.customer.count(), db.workOrder.count(), db.workOrderEvent.count(), db.payment.count(),
    db.jobCost.count(), db.cashSettlement.count(), db.alert.count(), db.workOrderEvidence.count(), db.staffMember.count(),
    db.aIIntakeDraft.count(), db.auditLog.count(),
  ]);
  out.counts = { orgs, customers, workOrders, events, payments, costs, settlements, alerts, evidence, staff, drafts, audit };

  const anomalies: string[] = [];
  const neg = await db.payment.count({ where: { amountPaise: { lte: 0 } } });
  if (neg) anomalies.push(`${neg} payment(s) with non-positive amount`);
  const negCost = await db.jobCost.count({ where: { amountPaise: { lte: 0 } } });
  if (negCost) anomalies.push(`${negCost} cost(s) with non-positive amount`);
  const negSettle = await db.cashSettlement.count({ where: { amountPaise: { lte: 0 } } });
  if (negSettle) anomalies.push(`${negSettle} settlement(s) with non-positive amount`);
  const voidNoReason = await db.payment.count({ where: { status: "VOIDED", voidReason: "" } });
  if (voidNoReason) anomalies.push(`${voidNoReason} voided payment(s) without reason`);

  // Cross-record ownership: payment.customerId must equal its work order's customerId and same organization.
  const pays = await db.payment.findMany({ include: { workOrder: { select: { customerId: true, organizationId: true } } } });
  const mismatch = pays.filter((p) => p.customerId !== p.workOrder.customerId || p.organizationId !== p.workOrder.organizationId);
  if (mismatch.length) anomalies.push(`${mismatch.length} payment(s) whose customer/org differs from the work order`);

  const evts = await db.workOrderEvent.findMany({ include: { workOrder: { select: { organizationId: true } } } });
  const evOrg = evts.filter((e) => e.organizationId !== e.workOrder.organizationId);
  if (evOrg.length) anomalies.push(`${evOrg.length} event(s) with organization mismatch`);
  const ids = new Set(evts.map((e) => e.id));
  const badCorr = evts.filter((e) => e.correctsEventId && !ids.has(e.correctsEventId));
  if (badCorr.length) anomalies.push(`${badCorr.length} correction(s) pointing at missing events`);

  const wos = await db.workOrder.findMany({ select: { id: true, ticketNumber: true, organizationId: true, createdAt: true, _count: { select: { events: true } } } });
  const noEvents = wos.filter((w) => w._count.events === 0);
  if (noEvents.length) anomalies.push(`${noEvents.length} work order(s) with no Job Passport events`);
  const seen = new Set<string>();
  for (const w of wos) {
    const k = `${w.organizationId}:${w.ticketNumber}`;
    if (seen.has(k)) anomalies.push(`duplicate ticket ${w.ticketNumber}`);
    seen.add(k);
  }

  const custs = await db.customer.findMany({ select: { phone: true, organizationId: true } });
  const badPhone = custs.filter((c) => !/^\d{7,15}$/.test(c.phone));
  if (badPhone.length) anomalies.push(`${badPhone.length} customer(s) with non-normalized phone`);

  const openDup = await db.alert.groupBy({ by: ["dedupeKey"], where: { status: "OPEN" }, _count: { _all: true } });
  const dupAlerts = openDup.filter((g) => g._count._all > 1);
  if (dupAlerts.length) anomalies.push(`${dupAlerts.length} alert condition(s) with more than one OPEN alert`);

  const testResidue = await db.customer.count({ where: { fullName: { startsWith: "Test Customer" } } });
  if (testResidue) anomalies.push(`${testResidue} customer(s) named "Test Customer..." (automated test residue)`);

  out.anomalies = anomalies;
  console.log(JSON.stringify(out, (_k, v) => (typeof v === "bigint" ? Number(v) : v), 2));
}

main().finally(() => db.$disconnect());
