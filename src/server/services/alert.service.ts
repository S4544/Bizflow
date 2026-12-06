import { db } from "../db/client";
import { AppError } from "@/lib/errors";
import { cashPosition } from "@/domain/calculations/cash";
import { evaluateAlerts, type AlertJobSnapshot, type TechnicianCashSnapshot } from "@/domain/policies/alert-rules";
import { resolveAlertSchema } from "../validation/schemas";
import { appendAudit } from "../repositories/events.repository";
import { assertPermission } from "../auth/permissions";
import type { RequestContext } from "../context";

const REFRESH_COOLDOWN_MS = 30_000;
const lastRefreshedByOrg = new Map<string, number>();

export const alertService = {
  /**
   * Recomputes alerts from real data. Creates new open alerts, refreshes descriptions of
   * existing open ones only when changed, and auto-closes open alerts whose condition no longer holds.
   * Resolved alerts are kept as history and are not re-created for the same condition.
   */
  async refresh(ctx: RequestContext, now: Date = new Date(), opts: { force?: boolean } = {}) {
    const org = ctx.organizationId;
    const lastRun = lastRefreshedByOrg.get(org) ?? 0;
    if (!opts.force && now.getTime() - lastRun < REFRESH_COOLDOWN_MS) {
      return { created: 0, autoResolved: 0, throttled: true };
    }
    lastRefreshedByOrg.set(org, now.getTime());

    const [jobs, contracts, staff, payments, costs, settlements, approvals, existing] = await Promise.all([
      db.workOrder.findMany({ where: { organizationId: org }, include: { customer: true, payments: true, jobCosts: true, evidence: { select: { id: true } } } }),
      db.serviceContract.findMany({ where: { organizationId: org }, include: { customer: true } }),
      db.staffMember.findMany({ where: { organizationId: org } }),
      db.payment.findMany({ where: { organizationId: org, method: "CASH" } }),
      db.jobCost.findMany({ where: { organizationId: org, paidInCash: true } }),
      db.cashSettlement.findMany({ where: { organizationId: org } }),
      db.customerApproval.findMany({ where: { organizationId: org, status: "PENDING" } }),
      db.alert.findMany({ where: { organizationId: org } }),
    ]);

    const pendingByJob = new Map(approvals.map((a) => [a.workOrderId, a.requestedAt]));
    const snapshots: AlertJobSnapshot[] = jobs.map((j) => ({
      id: j.id,
      ticketNumber: j.ticketNumber,
      title: j.title,
      template: j.template,
      status: j.status,
      customerId: j.customerId,
      customerName: j.customer.fullName,
      agreedAmountPaise: j.agreedAmountPaise,
      expectedCompletionAt: j.expectedCompletionAt,
      completedAt: j.completedAt,
      warrantyUntil: j.warrantyUntil,
      createdAt: j.createdAt,
      payments: j.payments,
      costs: j.jobCosts,
      evidenceCount: j.evidence.length,
      pendingApprovalSince: pendingByJob.get(j.id) ?? null,
      assetId: j.assetId,
    }));

    const techCash: TechnicianCashSnapshot[] = staff
      .filter((t) => t.role !== "OWNER")
      .map((t) => {
        const myPayments = payments.filter((p) => p.technicianId === t.id);
        const pos = cashPosition(myPayments, costs.filter((c) => c.technicianId === t.id), settlements.filter((s) => s.technicianId === t.id).map((s) => s.amountPaise));
        const lastSettle = settlements.filter((s) => s.technicianId === t.id).reduce<Date | null>((m, s) => (!m || s.settledAt > m ? s.settledAt : m), null);
        const relevant = myPayments.filter((p) => p.status !== "VOIDED" && p.kind === "PAYMENT" && (!lastSettle || p.paidAt > lastSettle));
        const pool = relevant.length ? relevant : myPayments.filter((p) => p.status !== "VOIDED" && p.kind === "PAYMENT");
        const oldest = pool.reduce<Date | null>((m, p) => (!m || p.paidAt < m ? p.paidAt : m), null);
        return { technicianId: t.id, technicianName: t.name, awaitingPaise: pos.awaitingSettlementPaise, oldestUnsettledAt: oldest };
      });

    const candidates = evaluateAlerts(
      snapshots,
      contracts.map((c) => ({ id: c.id, customerId: c.customerId, customerName: c.customer.fullName, nextServiceDue: c.nextServiceDue, active: c.active })),
      techCash,
      now,
    );

    const keyset = new Set(candidates.map((c) => c.dedupeKey));
    let created = 0;
    let autoResolved = 0;
    for (const c of candidates) {
      const same = existing.filter((a) => a.dedupeKey === c.dedupeKey);
      const open = same.find((a) => a.status === "OPEN");
      if (open) {
        if (open.description !== c.description || open.severity !== c.severity || open.recommendedAction !== c.recommendedAction) {
          await db.alert.update({ where: { id: open.id }, data: { description: c.description, severity: c.severity, recommendedAction: c.recommendedAction } });
        }
      } else if (!same.some((a) => a.status === "RESOLVED" && !a.resolutionNote.startsWith("Auto-resolved"))) {
        await db.alert.create({ data: { organizationId: org, createdAt: now, ...c } });
        created++;
      }
    }
    for (const a of existing) {
      if (a.status === "OPEN" && !keyset.has(a.dedupeKey)) {
        await db.alert.update({ where: { id: a.id }, data: { status: "RESOLVED", resolvedAt: now, resolutionNote: "Auto-resolved: the condition is no longer true." } });
        autoResolved++;
      }
    }
    return { created, autoResolved, throttled: false };
  },

  async list(ctx: RequestContext, status: "OPEN" | "RESOLVED" = "OPEN") {
    return db.alert.findMany({
      where: { organizationId: ctx.organizationId, status },
      orderBy: [{ createdAt: "desc" }],
      include: { customer: true, workOrder: { select: { id: true, ticketNumber: true } } },
    });
  },

  async resolve(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "alert:resolve");
    const input = resolveAlertSchema.parse(raw);
    return db.$transaction(async (tx) => {
      const a = await tx.alert.findFirst({ where: { id: input.alertId, organizationId: ctx.organizationId } });
      if (!a) throw new AppError("Alert not found.", "NOT_FOUND");
      if (a.status === "RESOLVED") throw new AppError("Alert is already resolved.", "CONFLICT");
      const u = await tx.alert.update({ where: { id: a.id }, data: { status: "RESOLVED", resolvedAt: new Date(), resolutionNote: input.note } });
      await appendAudit(tx, { organizationId: ctx.organizationId, action: "ALERT_RESOLVED", entityType: "Alert", entityId: a.id, actor: ctx.actor, detail: input.note });
      return u;
    });
  },
};
