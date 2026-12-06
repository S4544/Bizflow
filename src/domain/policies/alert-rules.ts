import type { AlertType, Severity } from "@/domain/models/constants";
import { estimatedProfit, marginBasisPoints, outstandingBalance, formatINR, type CostLike, type PaymentLike } from "../calculations/money";
import { getTemplate } from "@/templates";

/** Deterministic Early Warning rules. Pure functions: no I/O, fully explainable from input data. */

export interface AlertJobSnapshot {
  id: string;
  ticketNumber: string;
  title: string;
  template: string;
  status: string;
  customerId: string;
  customerName: string;
  agreedAmountPaise: number;
  expectedCompletionAt: Date | null;
  completedAt: Date | null;
  warrantyUntil: Date | null;
  createdAt: Date;
  payments: PaymentLike[];
  costs: CostLike[];
  evidenceCount: number;
  pendingApprovalSince: Date | null;
  assetId: string | null;
}

export interface AlertContractSnapshot {
  id: string;
  customerId: string;
  customerName: string;
  nextServiceDue: Date | null;
  active: boolean;
}

export interface TechnicianCashSnapshot {
  technicianId: string;
  technicianName: string;
  awaitingPaise: number;
  oldestUnsettledAt: Date | null;
}

export interface AlertCandidate {
  dedupeKey: string;
  type: AlertType;
  severity: Severity;
  description: string;
  recommendedAction: string;
  customerId?: string;
  workOrderId?: string;
  technicianId?: string;
}

export const THRESHOLDS = {
  approvalPendingDays: 2,
  lowMarginBps: 1500, // 15%
  warrantyWarnDays: 14,
  amcWarnDays: 14,
  cashUnsettledDays: 2,
  cashUnsettledMinPaise: 1,
  repeatComplaintDays: 90,
  paymentGraceDays: 0,
};

const DAY = 86_400_000;

export function evaluateAlerts(
  jobs: AlertJobSnapshot[],
  contracts: AlertContractSnapshot[],
  techCash: TechnicianCashSnapshot[],
  now: Date,
): AlertCandidate[] {
  const out: AlertCandidate[] = [];

  for (const j of jobs) {
    const tpl = getTemplate(j.template);
    const closed = tpl.closedStatuses.includes(j.status);
    const completed = j.status === tpl.completionStatus || j.completedAt !== null;
    const base = { customerId: j.customerId, workOrderId: j.id };

    if (!closed && j.expectedCompletionAt && j.expectedCompletionAt < now) {
      const days = Math.max(1, Math.floor((now.getTime() - j.expectedCompletionAt.getTime()) / DAY));
      const expectedDay = j.expectedCompletionAt.toISOString().slice(0, 10);
      out.push({
        ...base,
        dedupeKey: `OVERDUE_JOB:${j.id}:${expectedDay}`,
        type: "OVERDUE_JOB",
        severity: days >= 3 ? "HIGH" : "MEDIUM",
        description: `${j.ticketNumber} "${j.title}" for ${j.customerName} was expected ${days} day(s) ago and is still ${j.status}.`,
        recommendedAction: "Contact the technician and update the customer about the new date.",
      });
    }

    if (j.pendingApprovalSince && now.getTime() - j.pendingApprovalSince.getTime() > THRESHOLDS.approvalPendingDays * DAY) {
      out.push({
        ...base,
        dedupeKey: `PENDING_APPROVAL:${j.id}`,
        type: "PENDING_APPROVAL",
        severity: "MEDIUM",
        description: `${j.ticketNumber}: customer ${j.customerName} has not approved the quotation sent on ${j.pendingApprovalSince.toDateString()}.`,
        recommendedAction: "Call the customer to get approval or cancel the quotation.",
      });
    }

    const outstanding = outstandingBalance(j.agreedAmountPaise, j.payments);
    if (completed && outstanding > 0) {
      out.push({
        ...base,
        dedupeKey: `OUTSTANDING_PAYMENT:${j.id}`,
        type: "OUTSTANDING_PAYMENT",
        severity: outstanding >= 500000 ? "HIGH" : "MEDIUM",
        description: `${j.ticketNumber} is completed but ${j.customerName} still owes ${formatINR(outstanding)}.`,
        recommendedAction: "Collect the balance and record the payment in MoneyGuard.",
      });
    }

    if (completed && j.evidenceCount === 0) {
      out.push({
        ...base,
        dedupeKey: `MISSING_EVIDENCE:${j.id}`,
        type: "MISSING_EVIDENCE",
        severity: "LOW",
        description: `${j.ticketNumber} was completed without any photo, note or document as evidence.`,
        recommendedAction: "Ask the technician to add completion evidence to the Job Passport.",
      });
    }

    const margin = marginBasisPoints(j.agreedAmountPaise, j.costs);
    if (margin !== null && j.costs.length > 0 && margin < THRESHOLDS.lowMarginBps) {
      out.push({
        ...base,
        dedupeKey: `LOW_MARGIN:${j.id}`,
        type: "LOW_MARGIN",
        severity: margin < 0 ? "HIGH" : "MEDIUM",
        description: `${j.ticketNumber} estimated profit is ${formatINR(estimatedProfit(j.agreedAmountPaise, j.costs))} (${(margin / 100).toFixed(1)}% margin) on an agreed ${formatINR(j.agreedAmountPaise)}.`,
        recommendedAction: "Review recorded costs and pricing for this job type.",
      });
    }

    if (j.warrantyUntil && j.warrantyUntil > now && j.warrantyUntil.getTime() - now.getTime() <= THRESHOLDS.warrantyWarnDays * DAY) {
      out.push({
        ...base,
        dedupeKey: `WARRANTY_EXPIRING:${j.id}`,
        type: "WARRANTY_EXPIRING",
        severity: "LOW",
        description: `Warranty for ${j.ticketNumber} (${j.customerName}) expires on ${j.warrantyUntil.toDateString()}.`,
        recommendedAction: "Remind the customer; offer a service plan or check-up.",
      });
    }
  }

  // Repeat complaint: same customer + same asset (or same title) within window.
  const byKey = new Map<string, AlertJobSnapshot[]>();
  for (const j of jobs) {
    const key = `${j.customerId}:${j.assetId ?? j.title.toLowerCase()}`;
    byKey.set(key, [...(byKey.get(key) ?? []), j]);
  }
  for (const group of byKey.values()) {
    if (group.length < 2) continue;
    const sorted = [...group].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    const latest = sorted[0];
    const previous = sorted[1];
    if (latest.createdAt.getTime() - previous.createdAt.getTime() <= THRESHOLDS.repeatComplaintDays * DAY && now.getTime() - latest.createdAt.getTime() <= THRESHOLDS.repeatComplaintDays * DAY) {
      out.push({
        customerId: latest.customerId,
        workOrderId: latest.id,
        dedupeKey: `REPEAT_COMPLAINT:${latest.id}`,
        type: "REPEAT_COMPLAINT",
        severity: "MEDIUM",
        description: `${latest.customerName} raised ${latest.ticketNumber} again within ${THRESHOLDS.repeatComplaintDays} days of ${previous.ticketNumber} for the same item/issue.`,
        recommendedAction: "Review the earlier repair; check warranty and root cause.",
      });
    }
  }

  for (const c of contracts) {
    if (!c.active || !c.nextServiceDue) continue;
    if (c.nextServiceDue.getTime() - now.getTime() <= THRESHOLDS.amcWarnDays * DAY) {
      const overdue = c.nextServiceDue < now;
      out.push({
        customerId: c.customerId,
        dedupeKey: `AMC_DUE:${c.id}`,
        type: "AMC_DUE",
        severity: overdue ? "MEDIUM" : "LOW",
        description: `AMC service for ${c.customerName} is ${overdue ? "overdue since" : "due on"} ${c.nextServiceDue.toDateString()}.`,
        recommendedAction: "Schedule a maintenance visit.",
      });
    }
  }

  for (const t of techCash) {
    if (t.awaitingPaise <= THRESHOLDS.cashUnsettledMinPaise - 1) continue;
    const aged = t.oldestUnsettledAt && now.getTime() - t.oldestUnsettledAt.getTime() > THRESHOLDS.cashUnsettledDays * DAY;
    if (!aged) continue;
    out.push({
      technicianId: t.technicianId,
      dedupeKey: `CASH_NOT_RECONCILED:${t.technicianId}`,
      type: "CASH_NOT_RECONCILED",
      severity: t.awaitingPaise >= 500000 ? "HIGH" : "MEDIUM",
      description: `${t.technicianName} is holding ${formatINR(t.awaitingPaise)} of unsettled cash collected more than ${THRESHOLDS.cashUnsettledDays} days ago.`,
      recommendedAction: "Receive the cash and record a settlement in MoneyGuard.",
    });
  }

  return out;
}
