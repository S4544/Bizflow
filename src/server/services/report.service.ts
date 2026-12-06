import { db } from "../db/client";
import type { DateRange } from "@/lib/date-range";
import type { RequestContext } from "../context";
import type { Prisma } from "@prisma/client";

export interface PaymentFilter {
  range?: DateRange;
  technicianId?: string;
  method?: string;
  workOrderId?: string;
  customerId?: string;
  includeVoided?: boolean;
}

export const reportService = {
  async payments(ctx: RequestContext, f: PaymentFilter = {}) {
    const where: Prisma.PaymentWhereInput = { organizationId: ctx.organizationId };
    if (f.range) where.paidAt = { gte: f.range.from, lt: f.range.to };
    if (f.technicianId) where.technicianId = f.technicianId;
    if (f.method) where.method = f.method;
    if (f.workOrderId) where.workOrderId = f.workOrderId;
    if (f.customerId) where.customerId = f.customerId;
    const rows = await db.payment.findMany({
      where,
      orderBy: { paidAt: "desc" },
      include: { workOrder: { select: { ticketNumber: true } }, customer: { select: { fullName: true } }, technician: { select: { name: true } } },
    });
    const valid = rows.filter((r) => r.status !== "VOIDED");
    const sum = (list: typeof rows) => list.reduce((s, p) => s + (p.kind === "REFUND" ? -p.amountPaise : p.amountPaise), 0);
    const group = (key: (r: (typeof rows)[number]) => string) => {
      const m = new Map<string, number>();
      for (const r of valid) m.set(key(r), (m.get(key(r)) ?? 0) + (r.kind === "REFUND" ? -r.amountPaise : r.amountPaise));
      return [...m.entries()].map(([label, amountPaise]) => ({ label, amountPaise })).sort((a, b) => b.amountPaise - a.amountPaise);
    };
    return {
      rows: f.includeVoided === false ? valid : rows,
      totalPaise: sum(valid),
      byMethod: group((r) => r.method),
      byTechnician: group((r) => r.technician?.name ?? "Unassigned"),
      byCustomer: group((r) => r.customer.fullName),
      byWorkOrder: group((r) => r.workOrder.ticketNumber),
      byDate: group((r) => r.paidAt.toISOString().slice(0, 10)).sort((a, b) => (a.label < b.label ? 1 : -1)),
    };
  },

  settlements(ctx: RequestContext) {
    return db.cashSettlement.findMany({
      where: { organizationId: ctx.organizationId },
      orderBy: { settledAt: "desc" },
      include: { technician: true, receivedBy: true },
    });
  },

  async multiBusinessSummary(ctx: RequestContext) {
    const orgId = ctx.organizationId;
    const [
      jobCosts,
      allocations,
      sales,
      appointments,
      commissions,
      feeAccounts,
      clientInvoices,
      projectExpenses,
    ] = await Promise.all([
      db.jobCost.findMany({ where: { organizationId: orgId } }),
      db.paymentAllocation.findMany({ where: { organizationId: orgId } }),
      db.sale.findMany({ where: { organizationId: orgId, status: "COMPLETED" } }),
      db.appointment.findMany({ where: { organizationId: orgId, status: "COMPLETED" } }),
      db.commission.findMany({ where: { organizationId: orgId } }),
      db.studentFeeAccount.findMany({ where: { organizationId: orgId } }),
      db.clientInvoice.findMany({ where: { organizationId: orgId, status: { not: "VOID" } } }),
      db.projectExpense.findMany({ where: { organizationId: orgId } }),
    ]);

    const allocationsByTarget = new Map<string, number>();
    for (const a of allocations) {
      allocationsByTarget.set(a.targetType, (allocationsByTarget.get(a.targetType) ?? 0) + a.amountPaise);
    }

    const jobCostsByCategory = new Map<string, number>();
    for (const c of jobCosts) {
      jobCostsByCategory.set(c.category, (jobCostsByCategory.get(c.category) ?? 0) + c.amountPaise);
    }

    return {
      verticalCollections: [...allocationsByTarget.entries()].map(([targetType, amountPaise]) => ({
        targetType,
        amountPaise,
      })),
      jobCostsByCategory: [...jobCostsByCategory.entries()].map(([category, amountPaise]) => ({
        category,
        amountPaise,
      })),
      retailPosSummary: {
        salesCount: sales.length,
        revenuePaise: sales.reduce((s, x) => s + x.totalPaise, 0),
        taxPaise: sales.reduce((s, x) => s + x.taxPaise, 0),
        cogsPaise: sales.reduce((s, x) => s + x.cogsPaise, 0),
      },
      salonSummary: {
        completedAppointments: appointments.length,
        revenuePaise: appointments.reduce((s, a) => s + a.paidPaise, 0),
        commissionsPaise: commissions.reduce((s, c) => s + c.commissionPaise, 0),
      },
      coachingSummary: {
        enrolledAccounts: feeAccounts.length,
        netFeeBilledPaise: feeAccounts.reduce((s, f) => s + f.netFeePaise, 0),
        collectedPaise: feeAccounts.reduce((s, f) => s + f.paidPaise, 0),
        pendingPaise: feeAccounts.reduce((s, f) => s + f.balancePaise, 0),
      },
      agencySummary: {
        invoicesCount: clientInvoices.length,
        invoicedPaise: clientInvoices.reduce((s, i) => s + i.totalPaise, 0),
        collectedPaise: clientInvoices.reduce((s, i) => s + i.paidPaise, 0),
        expensesPaise: projectExpenses.reduce((s, e) => s + e.amountPaise, 0),
      },
    };
  },
};
