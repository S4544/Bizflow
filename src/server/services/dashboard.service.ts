import { db } from "../db/client";
import { cashPosition } from "@/domain/calculations/cash";
import { estimatedProfit, totalCollected, totalReceivable } from "@/domain/calculations/money";
import { getTemplate, statusLabel } from "@/templates";
import type { DateRange } from "@/lib/date-range";
import type { RequestContext } from "../context";

const inRange = (d: Date | null, r: DateRange) => !!d && d >= r.from && d < r.to;

export const dashboardService = {
  /** Every figure is derived from database rows; nothing is hardcoded. */
  async get(ctx: RequestContext, range: DateRange, now: Date = new Date()) {
    const org = ctx.organizationId;
    const [
      orgRow,
      jobs,
      payments,
      settlements,
      allJobCosts,
      staff,
      alerts,
      events,
      contracts,
      customersCount,
      studentsCount,
      agencyClientsCount,
      paymentAllocations,
      projectExpenses,
      retailSales,
      appointments,
      feeAccounts,
      agencyInvoices,
      agencyProjects,
    ] = await Promise.all([
      db.organization.findUnique({ where: { id: org }, select: { businessCategory: true, businessSubtype: true, name: true } }),
      db.workOrder.findMany({ where: { organizationId: org }, include: { payments: true, jobCosts: true, customer: true, technician: true } }),
      db.payment.findMany({ where: { organizationId: org }, include: { customer: true, workOrder: { select: { id: true, ticketNumber: true } } }, orderBy: { paidAt: "desc" } }),
      db.cashSettlement.findMany({ where: { organizationId: org } }),
      db.jobCost.findMany({ where: { organizationId: org } }),
      db.staffMember.findMany({ where: { organizationId: org } }),
      db.alert.findMany({ where: { organizationId: org, status: "OPEN" } }),
      db.workOrderEvent.findMany({ where: { organizationId: org }, orderBy: { createdAt: "desc" }, take: 8, include: { workOrder: { select: { ticketNumber: true } } } }),
      db.serviceContract.findMany({ where: { organizationId: org, active: true }, include: { customer: true } }),
      db.customer.count({ where: { organizationId: org } }),
      db.student.count({ where: { organizationId: org } }),
      db.client.count({ where: { organizationId: org } }),
      db.paymentAllocation.findMany({ where: { organizationId: org }, orderBy: { createdAt: "desc" } }),
      db.projectExpense.findMany({ where: { organizationId: org } }),
      db.sale.findMany({ where: { organizationId: org, status: "COMPLETED" } }),
      db.appointment.findMany({ where: { organizationId: org, status: { notIn: ["CANCELLED", "NO_SHOW"] } } }),
      db.studentFeeAccount.findMany({ where: { organizationId: org } }),
      db.clientInvoice.findMany({ where: { organizationId: org, status: { not: "VOID" } } }),
      db.project.count({ where: { organizationId: org, status: "ACTIVE" } }),
    ]);

    const cashCosts = allJobCosts.filter((c) => c.paidInCash);

    const isClosed = (j: (typeof jobs)[number]) => getTemplate(j.template).closedStatuses.includes(j.status);
    const active = jobs.filter((j) => !isClosed(j));
    const overdue = active.filter((j) => j.expectedCompletionAt && j.expectedCompletionAt < now);
    const completedInRange = jobs.filter((j) => inRange(j.completedAt, range));

    const net = (method: string) =>
      payments
        .filter((p) => p.method === method && p.status !== "VOIDED" && inRange(p.paidAt, range))
        .reduce((s, p) => s + (p.kind === "REFUND" ? -p.amountPaise : p.amountPaise), 0);

    const pendingBalances = totalReceivable(jobs);

    const techRows = staff
      .filter((t) => t.role !== "OWNER")
      .map((t) => {
        const pos = cashPosition(
          payments.filter((p) => p.technicianId === t.id),
          cashCosts.filter((c) => c.technicianId === t.id),
          settlements.filter((s) => s.technicianId === t.id).map((s) => s.amountPaise),
        );
        const collectedInRangePaise = payments
          .filter((p) => p.technicianId === t.id && p.status !== "VOIDED" && inRange(p.paidAt, range))
          .reduce((s, p) => s + (p.kind === "REFUND" ? -p.amountPaise : p.amountPaise), 0);
        const activeJobs = active.filter((j) => j.technicianId === t.id).length;
        return {
          id: t.id,
          name: t.name,
          role: t.role,
          active: t.active,
          activeJobs,
          completedInRange: completedInRange.filter((j) => j.technicianId === t.id).length,
          cashAwaitingPaise: pos.awaitingSettlementPaise,
          collectedInRangePaise,
          hasActivity:
            (t.role === "TECHNICIAN" && t.active) ||
            pos.awaitingSettlementPaise !== 0 ||
            collectedInRangePaise !== 0 ||
            activeJobs > 0,
        };
      })
      .filter((r) => r.hasActivity);

    const statusCounts = new Map<string, { label: string; count: number }>();
    for (const j of active) {
      const key = `${j.template}:${j.status}`;
      const cur = statusCounts.get(key) ?? { label: statusLabel(j.template, j.status), count: 0 };
      cur.count++;
      statusCounts.set(key, cur);
    }
    // Merge identical labels across templates for charting.
    const byLabel = new Map<string, number>();
    for (const v of statusCounts.values()) byLabel.set(v.label, (byLabel.get(v.label) ?? 0) + v.count);

    const rangeJobs = jobs.filter((j) => inRange(j.createdAt, range) && j.status !== "CANCELLED");
    const horizon = new Date(now.getTime() + 30 * 86_400_000);

    // Core Work Order collections in range
    const collectedWorkOrderRangePaise = payments
      .filter((p) => p.status !== "VOIDED" && inRange(p.paidAt, range))
      .reduce((s, p) => s + (p.kind === "REFUND" ? -p.amountPaise : p.amountPaise), 0);

    // Vertical PaymentAllocation collections in range (Salon POS, Coaching Fee Installments, Retail POS Sales, Agency Invoices)
    const collectedVerticalRangePaise = paymentAllocations
      .filter((pa) => inRange(pa.createdAt, range))
      .reduce((s, pa) => s + pa.amountPaise, 0);

    const totalRevenueInRangePaise = collectedWorkOrderRangePaise + collectedVerticalRangePaise;

    // Expenses in range: Direct JobCosts + Retail COGS + Agency ProjectExpenses
    const jobCostsInRangePaise = allJobCosts
      .filter((c) => inRange(c.createdAt, range))
      .reduce((s, c) => s + c.amountPaise, 0);
    const retailCogsInRangePaise = retailSales
      .filter((s) => inRange(s.soldAt, range))
      .reduce((acc, s) => acc + s.cogsPaise, 0);
    const agencyExpensesInRangePaise = projectExpenses
      .filter((e) => inRange(e.incurredAt, range))
      .reduce((acc, e) => acc + e.amountPaise, 0);

    const totalExpensesInRangePaise =
      jobCostsInRangePaise + retailCogsInRangePaise + agencyExpensesInRangePaise;

    const netProfitInRangePaise = totalRevenueInRangePaise - totalExpensesInRangePaise;

    // All-time totals
    const totalVerticalAllTimePaise = paymentAllocations.reduce((s, pa) => s + pa.amountPaise, 0);
    const totalRevenueAllTimePaise = totalCollected(payments) + totalVerticalAllTimePaise;
    const totalExpensesAllTimePaise =
      allJobCosts.reduce((s, c) => s + c.amountPaise, 0) +
      retailSales.reduce((s, x) => s + x.cogsPaise, 0) +
      projectExpenses.reduce((s, e) => s + e.amountPaise, 0);

    // Outstanding receivables across Work Orders + Salon Appointments + Student Fee Accounts + Agency Invoices
    const salonOutstandingPaise = appointments.reduce(
      (s, a) => s + Math.max(0, a.totalPaise - a.paidPaise),
      0,
    );
    const coachingOutstandingPaise = feeAccounts.reduce(
      (s, f) => s + Math.max(0, f.balancePaise),
      0,
    );
    const agencyOutstandingPaise = agencyInvoices.reduce(
      (s, i) => s + Math.max(0, i.totalPaise - i.paidPaise),
      0,
    );
    const totalOutstandingAllVerticalsPaise =
      pendingBalances + salonOutstandingPaise + coachingOutstandingPaise + agencyOutstandingPaise;

    const activeAppointmentsCount = appointments.filter(
      (a) => a.status === "BOOKED" || a.status === "CONFIRMED" || a.status === "IN_SERVICE",
    ).length;

    // Recent transactions (merged from Work Order Payments + Vertical PaymentAllocations)
    const recentTransactions = [
      ...payments.slice(0, 10).map((p) => ({
        id: p.id,
        source: "WORK_ORDER" as const,
        reference: p.workOrder?.ticketNumber ?? "Work Order",
        href: p.workOrder ? `/work-orders/${p.workOrder.id}` : "/money-guard/ledger",
        partyName: p.customer?.fullName ?? "Customer",
        method: p.method,
        kind: p.kind,
        status: p.status,
        amountPaise: p.amountPaise,
        paidAt: p.paidAt,
      })),
      ...paymentAllocations.slice(0, 10).map((pa) => ({
        id: pa.id,
        source: pa.targetType as string,
        reference: pa.notes || pa.targetType,
        href: "/invoices",
        partyName: pa.targetType.replace(/_/g, " "),
        method: pa.method,
        kind: "PAYMENT",
        status: "RECORDED",
        amountPaise: pa.amountPaise,
        paidAt: pa.createdAt,
      })),
    ]
      .sort((a, b) => b.paidAt.getTime() - a.paidAt.getTime())
      .slice(0, 8);

    // Revenue & Expense Analytics Chart by Day (last 7 days or active range buckets)
    const dayBuckets = new Map<string, { label: string; revenuePaise: number; expensesPaise: number }>();
    const chartDays = 7;
    for (let i = chartDays - 1; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 86_400_000);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
      dayBuckets.set(key, { label, revenuePaise: 0, expensesPaise: 0 });
    }
    for (const p of payments) {
      if (p.status === "VOIDED") continue;
      const key = p.paidAt.toISOString().slice(0, 10);
      const bucket = dayBuckets.get(key);
      if (bucket) {
        bucket.revenuePaise += p.kind === "REFUND" ? -p.amountPaise : p.amountPaise;
      }
    }
    for (const pa of paymentAllocations) {
      const key = pa.createdAt.toISOString().slice(0, 10);
      const bucket = dayBuckets.get(key);
      if (bucket) {
        bucket.revenuePaise += pa.amountPaise;
      }
    }
    for (const c of allJobCosts) {
      const key = c.createdAt.toISOString().slice(0, 10);
      const bucket = dayBuckets.get(key);
      if (bucket) {
        bucket.expensesPaise += c.amountPaise;
      }
    }
    for (const s of retailSales) {
      const key = s.soldAt.toISOString().slice(0, 10);
      const bucket = dayBuckets.get(key);
      if (bucket) {
        bucket.expensesPaise += s.cogsPaise;
      }
    }
    for (const e of projectExpenses) {
      const key = e.incurredAt.toISOString().slice(0, 10);
      const bucket = dayBuckets.get(key);
      if (bucket) {
        bucket.expensesPaise += e.amountPaise;
      }
    }

    const revenueAnalytics = [...dayBuckets.values()].map((b) => ({
      label: b.label,
      revenueRupees: Math.round(b.revenuePaise / 100),
      expensesRupees: Math.round(b.expensesPaise / 100),
      revenuePaise: b.revenuePaise,
      expensesPaise: b.expensesPaise,
    }));

    return {
      organization: {
        name: orgRow?.name ?? "Workspace",
        businessCategory: orgRow?.businessCategory ?? "REPAIR",
        businessSubtype: orgRow?.businessSubtype ?? null,
      },
      cards: {
        activeJobs: active.length,
        activeOrdersAllVerticals: active.length + activeAppointmentsCount + agencyProjects,
        completedInRange: completedInRange.length,
        overdue: overdue.length,
        totalCustomers: customersCount + studentsCount + agencyClientsCount,
        totalRevenueInRangePaise,
        totalExpensesInRangePaise,
        netProfitInRangePaise,
        totalRevenueAllTimePaise,
        totalExpensesAllTimePaise,
        totalOutstandingAllVerticalsPaise,
        cashCollectedPaise: net("CASH"),
        upiCollectedPaise: net("UPI"),
        pendingBalancesPaise: pendingBalances,
        cashAwaitingHandoverPaise: techRows.reduce((s, t) => s + Math.max(0, t.cashAwaitingPaise), 0),
        estimatedProfitPaise: rangeJobs.reduce((s, j) => s + estimatedProfit(j.agreedAmountPaise, j.jobCosts), 0),
        collectedAllMethodsPaise: collectedWorkOrderRangePaise,
      },
      revenueAnalytics,
      recentTransactions,
      jobsByStatus: [...byLabel.entries()].map(([label, count]) => ({ label, count })),
      technicians: techRows,
      recentActivity: events,
      alertSummary: {
        total: alerts.length,
        high: alerts.filter((a) => a.severity === "HIGH").length,
        medium: alerts.filter((a) => a.severity === "MEDIUM").length,
        low: alerts.filter((a) => a.severity === "LOW").length,
      },
      warrantyExpiring: jobs
        .filter((j) => j.warrantyUntil && j.warrantyUntil > now && j.warrantyUntil <= horizon)
        .map((j) => ({ id: j.id, ticketNumber: j.ticketNumber, customerName: j.customer.fullName, warrantyUntil: j.warrantyUntil as Date })),
      serviceReminders: contracts
        .filter((c) => c.nextServiceDue && c.nextServiceDue <= horizon)
        .map((c) => ({ id: c.id, customerId: c.customerId, customerName: c.customer.fullName, nextServiceDue: c.nextServiceDue as Date, kind: c.kind })),
      totalCollectedAllTimePaise: totalCollected(payments),
    };
  },
};
