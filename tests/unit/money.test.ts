import { describe, it, expect } from "vitest";
import {
  rupeesToPaise,
  paiseToRupees,
  formatINR,
  totalCollected,
  outstandingBalance,
  estimatedProfit,
  marginBasisPoints,
  type PaymentLike,
  type CostLike,
} from "@/domain/calculations/money";
import { cashPosition, type CashExpenseLike } from "@/domain/calculations/cash";

describe("A. MONEY CALCULATIONS (Prompt Specification)", () => {
  it("computes total collected, outstanding balance, and estimated profit accurately", () => {
    // Agreed amount: ₹2,000 (200000 paise)
    const agreedPaise = rupeesToPaise(2000)!;
    expect(agreedPaise).toBe(200000);

    // Payment 1: ₹500 cash
    // Payment 2: ₹1,000 UPI
    const payments: PaymentLike[] = [
      { amountPaise: 50000, kind: "PAYMENT", method: "CASH", status: "RECORDED" },
      { amountPaise: 100000, kind: "PAYMENT", method: "UPI", status: "RECORDED" },
    ];

    // Expected: Total collected = ₹1,500. Outstanding = ₹500.
    const collected = totalCollected(payments);
    expect(collected).toBe(150000);
    expect(paiseToRupees(collected)).toBe("1500.00");
    expect(formatINR(collected)).toBe("₹1,500");

    const outstanding = outstandingBalance(agreedPaise, payments);
    expect(outstanding).toBe(50000);
    expect(paiseToRupees(outstanding)).toBe("500.00");
    expect(formatINR(outstanding)).toBe("₹500");

    // Job costs: Parts = ₹400. Labour = ₹300. Travel = ₹100.
    const costs: CostLike[] = [
      { category: "PARTS", amountPaise: 40000 },
      { category: "LABOUR", amountPaise: 30000 },
      { category: "TRAVEL", amountPaise: 10000 },
    ];

    // Expected estimated profit = ₹1,200.
    const profit = estimatedProfit(agreedPaise, costs);
    expect(profit).toBe(120000);
    expect(paiseToRupees(profit)).toBe("1200.00");
    expect(formatINR(profit)).toBe("₹1,200");

    // Margin = 1200 / 2000 = 60.00% = 6000 bps
    const margin = marginBasisPoints(agreedPaise, costs);
    expect(margin).toBe(6000);
  });

  it("excludes voided payments and accounts for refunds in total collected", () => {
    const payments: PaymentLike[] = [
      { amountPaise: 50000, kind: "PAYMENT", method: "CASH", status: "RECORDED" },
      { amountPaise: 30000, kind: "PAYMENT", method: "UPI", status: "VOIDED" }, // voided
      { amountPaise: 10000, kind: "REFUND", method: "CASH", status: "RECORDED" }, // refund
    ];
    expect(totalCollected(payments)).toBe(40000); // 500 - 100 = 400
  });
});

describe("B. CASH SETTLEMENT (Prompt Specification)", () => {
  it("calculates technician cash awaiting settlement accurately", () => {
    // Cash collected = ₹500 (50000 paise).
    // Cash refund = ₹0.
    // Eligible cash expenses = ₹100 (10000 paise).
    // Cash handed over = ₹300 (30000 paise).
    // Expected outstanding cash = ₹100 (10000 paise).
    const payments: PaymentLike[] = [
      { amountPaise: 50000, kind: "PAYMENT", method: "CASH", status: "RECORDED" },
    ];
    const expenses: CashExpenseLike[] = [
      { amountPaise: 10000, paidInCash: true },
    ];
    const handedOverPaise = [30000];

    const pos = cashPosition(payments, expenses, handedOverPaise);

    expect(pos.cashCollectedPaise).toBe(50000);
    expect(pos.cashRefundsPaise).toBe(0);
    expect(pos.eligibleCashExpensesPaise).toBe(10000);
    expect(pos.handedOverPaise).toBe(30000);
    expect(pos.awaitingSettlementPaise).toBe(10000);
    expect(formatINR(pos.awaitingSettlementPaise)).toBe("₹100");
  });
});
