import type { PaymentLike } from "./money";

export interface CashExpenseLike {
  amountPaise: number;
  paidInCash: boolean;
}

export interface CashPosition {
  cashCollectedPaise: number;
  cashRefundsPaise: number;
  eligibleCashExpensesPaise: number;
  handedOverPaise: number;
  awaitingSettlementPaise: number;
}

/**
 * Cash awaiting settlement =
 *   cash collected - cash refunds - eligible cash expenses - cash handed over.
 * Only CASH, non-voided payments count.
 */
export function cashPosition(
  payments: PaymentLike[],
  expenses: CashExpenseLike[],
  handedOverPaise: number[],
): CashPosition {
  let collected = 0;
  let refunds = 0;
  for (const p of payments) {
    if (p.method !== "CASH" || p.status === "VOIDED") continue;
    if (p.kind === "REFUND") refunds += p.amountPaise;
    else collected += p.amountPaise;
  }
  const eligible = expenses.filter((e) => e.paidInCash).reduce((s, e) => s + e.amountPaise, 0);
  const handed = handedOverPaise.reduce((s, a) => s + a, 0);
  return {
    cashCollectedPaise: collected,
    cashRefundsPaise: refunds,
    eligibleCashExpensesPaise: eligible,
    handedOverPaise: handed,
    awaitingSettlementPaise: collected - refunds - eligible - handed,
  };
}
