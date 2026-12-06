import { describe, expect, it } from "vitest";
import {
  applyBpsPaise,
  calculateAppointmentBillPaise,
  calculateAttendanceSummary,
  calculateExamGrade,
  calculateProjectProfitabilityPaise,
  calculateRetailInvoiceSummaryPaise,
  calculateSparePartConsumptionPaise,
  calculateStylistCommissionPaise,
  calculateTimeEntryAmountsPaise,
  computeStockAfterMovement,
  generateFeeInstallmentSchedulePaise,
} from "@/domain/calculations/multibusiness";

describe("Multi-Business Pure Domain Calculation Engines (Integer Paise)", () => {
  it("applies basis points with round-half-up integer paise accuracy", () => {
    expect(applyBpsPaise(100_000, 1800)).toBe(18_000); // 18% of ₹1,000 = ₹180
    expect(applyBpsPaise(99_999, 1500)).toBe(15_000);
    expect(applyBpsPaise(0, 1800)).toBe(0);
    expect(applyBpsPaise(100_000, -100)).toBe(0);
  });

  describe("1. Mobile & Laptop Repair — Spare Part Consumption", () => {
    it("calculates cost, sell price, and margin in integer paise", () => {
      const res = calculateSparePartConsumptionPaise(
        2,
        125_000, // ₹1,250
        190_000, // ₹1,900
      );
      expect(res.quantity).toBe(2);
      expect(res.totalCostPaise).toBe(250_000);
      expect(res.totalPricePaise).toBe(380_000);
      expect(res.marginPaise).toBe(130_000);
    });
  });

  describe("2. Salons & Beauty Studios — Appointment Bill & Stylist Commission", () => {
    it("calculates subtotal, discount, tax, and total across services", () => {
      const bill = calculateAppointmentBillPaise(
        [
          { pricePaise: 85_000, discountPaise: 5_000 },
          { pricePaise: 120_000, discountPaise: 10_000 },
        ],
        0,
        1800, // 18% GST
      );
      expect(bill.subtotalPaise).toBe(205_000);
      expect(bill.discountPaise).toBe(15_000);
      expect(bill.taxablePaise).toBe(190_000);
      expect(bill.taxPaise).toBe(34_200);
      expect(bill.totalPaise).toBe(224_200);
    });

    it("calculates stylist commission in integer paise using basis points or flat rate", () => {
      expect(calculateStylistCommissionPaise(150_000, "PERCENTAGE", 2000)).toBe(30_000); // 20% of ₹1,500 = ₹300
      expect(calculateStylistCommissionPaise(150_000, "FLAT", 0, 25_000)).toBe(25_000);
    });
  });

  describe("3. Coaching & Training Institutes — Fee Installment Schedule, Attendance & Exam Grading", () => {
    it("generates an installment schedule whose sum exactly equals netFeePaise without rounding drift", () => {
      const start = new Date("2026-06-01T00:00:00.000Z");
      const schedule = generateFeeInstallmentSchedulePaise(
        4_500_000, // ₹45,000
        500_000, // ₹5,000 scholarship
        3,
        start,
        30,
      );

      expect(schedule.netFeePaise).toBe(4_000_000); // ₹40,000 split across 3 installments
      expect(schedule.installments).toHaveLength(3);
      const sum = schedule.installments.reduce((s, i) => s + i.amountPaise, 0);
      expect(sum).toBe(4_000_000);
      // Last installment absorbs the 1-paisa remainder (1333333 + 1333333 + 1333334 = 4000000)
      expect(schedule.installments[0]!.amountPaise).toBe(1_333_333);
      expect(schedule.installments[1]!.amountPaise).toBe(1_333_333);
      expect(schedule.installments[2]!.amountPaise).toBe(1_333_334);
    });

    it("computes attendance percentage", () => {
      const summary = calculateAttendanceSummary([
        { status: "PRESENT" },
        { status: "PRESENT" },
        { status: "LATE" },
        { status: "ABSENT" },
        { status: "ABSENT" },
      ]);
      expect(summary.total).toBe(5);
      expect(summary.presentCount).toBe(3);
      expect(summary.absentCount).toBe(2);
      expect(summary.percentage).toBe(60);
    });

    it("computes exam pass/fail and grade bands accurately", () => {
      expect(calculateExamGrade(92, 100, 35)).toEqual({
        percentage: 92,
        passed: true,
        grade: "A+",
      });
      expect(calculateExamGrade(30, 100, 35)).toEqual({
        percentage: 30,
        passed: false,
        grade: "F",
      });
    });
  });

  describe("4. Retail & Wholesale Shops — Stock Movement & GST POS Billing", () => {
    it("computes stock after movement and rejects negative stock when disallowed", () => {
      expect(computeStockAfterMovement(10, 5)).toBe(15);
      expect(computeStockAfterMovement(15, -4)).toBe(11);
      expect(() => computeStockAfterMovement(2, -5, false)).toThrow(/Insufficient stock/);
    });

    it("calculates retail POS invoice totals, GST, COGS, and gross profit in integer paise", () => {
      const summary = calculateRetailInvoiceSummaryPaise([
        {
          quantity: 2,
          unitPricePaise: 100_000, // ₹1,000 each
          unitCostPaise: 65_000, // ₹650 cost each
          discountPaise: 10_000, // ₹100 line discount
          taxRateBps: 1800, // 18% GST
        },
      ]);

      expect(summary.subtotalPaise).toBe(200_000);
      expect(summary.discountPaise).toBe(10_000);
      expect(summary.taxPaise).toBe(34_200);
      expect(summary.totalPaise).toBe(224_200);
      expect(summary.cogsPaise).toBe(130_000);
      expect(summary.grossProfitPaise).toBe(60_000); // ₹1,900 net ex-tax - ₹1,300 COGS = ₹600
    });
  });

  describe("5. Agencies & Studios — Time Entries & Project Profitability", () => {
    it("calculates billable value and labor cost from minutes and hourly paise rates", () => {
      const entry = calculateTimeEntryAmountsPaise(
        90, // 1.5 hours
        80_000, // ₹800/hr cost
        200_000, // ₹2,000/hr billable
        true,
      );
      expect(entry.billableValuePaise).toBe(300_000);
      expect(entry.laborCostPaise).toBe(120_000);
    });

    it("calculates project profitability and budget burn %", () => {
      const prof = calculateProjectProfitabilityPaise({
        budgetPaise: 10_000_000, // ₹1,00,000
        invoicedPaise: 8_000_000, // ₹80,000
        collectedPaise: 5_000_000, // ₹50,000
        timeEntries: [
          { durationMins: 600, hourlyCostPaise: 150_000, hourlyBillPaise: 300_000, isBillable: true },
          { durationMins: 120, hourlyCostPaise: 150_000, hourlyBillPaise: 300_000, isBillable: false },
        ],
        expenses: [{ amountPaise: 700_000, isBillable: true }],
      });

      expect(prof.totalMins).toBe(720);
      expect(prof.billableMins).toBe(600);
      expect(prof.laborCostPaise).toBe(1_800_000); // 12 hrs * ₹1,500
      expect(prof.directExpensePaise).toBe(700_000);
      expect(prof.totalCostPaise).toBe(2_500_000);
      expect(prof.netProfitPaise).toBe(5_500_000); // ₹80,000 - ₹25,000
      expect(prof.budgetBurnPct).toBe(37); // (₹30,000 billable time + ₹7,000 expense) / ₹1,00,000
    });
  });
});
