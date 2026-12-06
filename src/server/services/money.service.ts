import { db } from "../db/client";
import { AppError } from "@/lib/errors";
import { cashPosition } from "@/domain/calculations/cash";
import { collectedByMethod, formatINR, totalCollected } from "@/domain/calculations/money";
import { appendAudit, appendEvent } from "../repositories/events.repository";
import { costSchema, paymentSchema, settlementSchema, voidPaymentSchema } from "../validation/schemas";
import { assertPermission } from "../auth/permissions";
import type { RequestContext } from "../context";
import type { Tx } from "../repositories/events.repository";

async function technicianCash(tx: Tx, organizationId: string, technicianId: string) {
  const [payments, costs, settlements] = await Promise.all([
    tx.payment.findMany({ where: { organizationId, technicianId } }),
    tx.jobCost.findMany({ where: { organizationId, technicianId } }),
    tx.cashSettlement.findMany({ where: { organizationId, technicianId } }),
  ]);
  return cashPosition(payments, costs, settlements.map((s) => s.amountPaise));
}

export const moneyService = {
  async recordPayment(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "money:record_payment");
    const input = paymentSchema.parse(raw);
    return db.$transaction(async (tx) => {
      if (input.idempotencyKey) {
        const existing = await tx.payment.findUnique({
          where: { organizationId_idempotencyKey: { organizationId: ctx.organizationId, idempotencyKey: input.idempotencyKey } },
        });
        if (existing) return existing;
      }
      const wo = await tx.workOrder.findFirst({ where: { id: input.workOrderId, organizationId: ctx.organizationId }, include: { payments: true } });
      if (!wo) throw new AppError("Work order not found.", "NOT_FOUND");
      const technicianId = input.technicianId ?? wo.technicianId ?? undefined;
      if (technicianId) {
        const t = await tx.staffMember.findFirst({ where: { id: technicianId, organizationId: ctx.organizationId } });
        if (!t) throw new AppError("Technician not found.", "NOT_FOUND");
      }
      if (input.kind === "REFUND" && input.amount > totalCollected(wo.payments)) {
        throw new AppError("Refund cannot exceed the amount collected for this job.");
      }
      const payment = await tx.payment.create({
        data: {
          organizationId: ctx.organizationId,
          workOrderId: wo.id,
          customerId: wo.customerId,
          technicianId,
          amountPaise: input.amount,
          kind: input.kind,
          method: input.method,
          notes: input.notes,
          idempotencyKey: input.idempotencyKey,
        },
      });
      const label = input.kind === "REFUND" ? "Refund" : "Payment";
      await appendEvent(tx, {
        organizationId: ctx.organizationId,
        workOrderId: wo.id,
        actor: ctx.actor,
        type: "PAYMENT_RECEIVED",
        description: `${label} of ${formatINR(input.amount)} recorded via ${input.method} (not bank-verified).`,
        relatedType: "Payment",
        relatedId: payment.id,
      });
      return payment;
    });
  },

  /** Payments are never deleted. Voiding keeps the row, requires a reason and writes an audit event. */
  async voidPayment(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "money:void_payment");
    const input = voidPaymentSchema.parse(raw);
    return db.$transaction(async (tx) => {
      const p = await tx.payment.findFirst({ where: { id: input.paymentId, organizationId: ctx.organizationId } });
      if (!p) throw new AppError("Payment not found.", "NOT_FOUND");
      if (p.status === "VOIDED") throw new AppError("This payment is already voided.", "CONFLICT");
      const updated = await tx.payment.update({ where: { id: p.id }, data: { status: "VOIDED", voidReason: input.reason, voidedAt: new Date() } });
      await appendEvent(tx, {
        organizationId: ctx.organizationId,
        workOrderId: p.workOrderId,
        actor: ctx.actor,
        type: "PAYMENT_VOIDED",
        description: `Payment of ${formatINR(p.amountPaise)} (${p.method}) voided. Reason: ${input.reason}`,
        relatedType: "Payment",
        relatedId: p.id,
      });
      await appendAudit(tx, { organizationId: ctx.organizationId, action: "PAYMENT_VOIDED", entityType: "Payment", entityId: p.id, actor: ctx.actor, detail: input.reason });
      return updated;
    });
  },

  async addCost(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "money:add_cost");
    const input = costSchema.parse(raw);
    return db.$transaction(async (tx) => {
      const wo = await tx.workOrder.findFirst({ where: { id: input.workOrderId, organizationId: ctx.organizationId } });
      if (!wo) throw new AppError("Work order not found.", "NOT_FOUND");
      const technicianId = input.technicianId ?? wo.technicianId ?? undefined;
      if (input.paidInCash && !technicianId) throw new AppError("A cash expense needs a technician who paid it.");
      const cost = await tx.jobCost.create({
        data: {
          organizationId: ctx.organizationId,
          workOrderId: wo.id,
          category: input.category,
          description: input.description,
          amountPaise: input.amount,
          paidInCash: input.paidInCash,
          technicianId: input.paidInCash ? technicianId : undefined,
        },
      });
      await appendEvent(tx, {
        organizationId: ctx.organizationId,
        workOrderId: wo.id,
        actor: ctx.actor,
        type: "COST_ADDED",
        description: `${input.category} cost of ${formatINR(input.amount)} recorded${input.description ? ": " + input.description : ""}.`,
        relatedType: "JobCost",
        relatedId: cost.id,
      });
      return cost;
    });
  },

  async createSettlement(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "money:settle_cash");
    const input = settlementSchema.parse(raw);
    return db.$transaction(async (tx) => {
      const [tech, receiver] = await Promise.all([
        tx.staffMember.findFirst({ where: { id: input.technicianId, organizationId: ctx.organizationId } }),
        tx.staffMember.findFirst({ where: { id: input.receivedById, organizationId: ctx.organizationId } }),
      ]);
      if (!tech || !receiver) throw new AppError("Technician or receiver not found.", "NOT_FOUND");
      if (tech.id === receiver.id) throw new AppError("Technician and receiver must be different staff members.");
      if (receiver.role !== "OWNER" && receiver.role !== "MANAGER") {
        throw new AppError("Cash settlement must be received by an Owner or Manager.");
      }
      const pos = await technicianCash(tx, ctx.organizationId, tech.id);
      if (input.amount > pos.awaitingSettlementPaise) {
        throw new AppError(`Amount exceeds the cash awaiting settlement (${formatINR(Math.max(0, pos.awaitingSettlementPaise))}).`);
      }
      const s = await tx.cashSettlement.create({
        data: { organizationId: ctx.organizationId, technicianId: tech.id, receivedById: receiver.id, amountPaise: input.amount, notes: input.notes },
      });
      await appendAudit(tx, { organizationId: ctx.organizationId, action: "CASH_SETTLED", entityType: "CashSettlement", entityId: s.id, actor: ctx.actor, detail: `${tech.name} handed ${formatINR(input.amount)} to ${receiver.name}` });
      return s;
    });
  },

  technicianCash: (ctx: RequestContext, technicianId: string) => technicianCash(db, ctx.organizationId, technicianId),

  async overview(ctx: RequestContext) {
    const [staff, payments, wos] = await Promise.all([
      db.staffMember.findMany({ where: { organizationId: ctx.organizationId } }),
      db.payment.findMany({ where: { organizationId: ctx.organizationId } }),
      db.workOrder.findMany({ where: { organizationId: ctx.organizationId }, include: { payments: true, jobCosts: true } }),
    ]);
    const allPositions = await Promise.all(
      staff
        .filter((s) => s.role !== "OWNER")
        .map(async (t) => ({ technician: t, ...(await technicianCash(db, ctx.organizationId, t.id)) })),
    );
    const techs = allPositions.filter(
      (p) =>
        p.technician.role === "TECHNICIAN" ||
        p.cashCollectedPaise > 0 ||
        p.eligibleCashExpensesPaise > 0 ||
        p.handedOverPaise > 0 ||
        p.awaitingSettlementPaise !== 0,
    );
    const overpaid = wos.filter((w) => totalCollected(w.payments) > w.agreedAmountPaise && w.agreedAmountPaise >= 0 && w.payments.length > 0);
    return { technicians: techs, byMethod: collectedByMethod(payments), overpaid };
  },
};
