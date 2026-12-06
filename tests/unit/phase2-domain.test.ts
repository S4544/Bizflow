import { describe, it, expect } from "vitest";
import { jobReceivable, totalReceivable } from "@/domain/calculations/money";
import { evaluateAlerts, type AlertJobSnapshot } from "@/domain/policies/alert-rules";
import {
  costSchema,
  staffSchema,
  templateSelectionSchema,
  workOrderSchema,
} from "@/server/validation/schemas";

describe("Phase 2 Unit Hardening", () => {
  it("calculates totalReceivable excluding CANCELLED and clamping overpaid jobs at zero", () => {
    const jobs = [
      // Unpaid job: 1000 - 400 = 600
      {
        status: "IN_PROGRESS",
        agreedAmountPaise: 100000,
        payments: [{ amountPaise: 40000, kind: "PAYMENT", method: "CASH", status: "RECORDED" }],
      },
      // Overpaid job: 500 - 800 = -300 -> clamped to 0, must NOT offset unpaid job
      {
        status: "DELIVERED",
        agreedAmountPaise: 50000,
        payments: [{ amountPaise: 80000, kind: "PAYMENT", method: "UPI", status: "RECORDED" }],
      },
      // Cancelled job with 0 payments -> excluded (0)
      {
        status: "CANCELLED",
        agreedAmountPaise: 200000,
        payments: [],
      },
    ];

    expect(jobReceivable("CANCELLED", 200000, [])).toBe(0);
    expect(jobReceivable("DELIVERED", 50000, jobs[1].payments)).toBe(0);
    expect(totalReceivable(jobs)).toBe(60000);
  });

  it("parses boolean strings strictly without treating 'false' as true", () => {
    const costFalse = costSchema.parse({
      workOrderId: "wo_1",
      category: "PARTS",
      amount: "100",
      paidInCash: "false",
    });
    expect(costFalse.paidInCash).toBe(false);

    const costZero = costSchema.parse({
      workOrderId: "wo_1",
      category: "PARTS",
      amount: "100",
      paidInCash: "0",
    });
    expect(costZero.paidInCash).toBe(false);

    const costTrue = costSchema.parse({
      workOrderId: "wo_1",
      category: "PARTS",
      amount: "100",
      paidInCash: "true",
    });
    expect(costTrue.paidInCash).toBe(true);

    const staffInactive = staffSchema.parse({
      name: "Ravi",
      role: "TECHNICIAN",
      active: "false",
    });
    expect(staffInactive.active).toBe(false);
  });

  it("rejects invalid template selections and malformed manual ticket numbers", () => {
    expect(() => templateSelectionSchema.parse("INVALID_TEMPLATE")).toThrow();
    expect(templateSelectionSchema.parse("RO_SERVICE")).toBe("RO_SERVICE");

    const badTicket = workOrderSchema.safeParse({
      template: "REPAIR",
      workMode: "IN_SHOP",
      customerId: "cust_1",
      title: "Screen replacement",
      ticketNumber: "sf-100/bad",
    });
    expect(badTicket.success).toBe(false);

    const goodTicket = workOrderSchema.safeParse({
      template: "REPAIR",
      workMode: "IN_SHOP",
      customerId: "cust_1",
      title: "Screen replacement",
      ticketNumber: "SF-9999",
    });
    expect(goodTicket.success).toBe(true);
  });

  it("includes expectedCompletionAt date in OVERDUE_JOB dedupeKey so slipped new deadlines alert again", () => {
    const now = new Date("2026-11-20T10:00:00Z");
    const baseJob: AlertJobSnapshot = {
      id: "wo_1",
      ticketNumber: "SF-101",
      title: "Laptop hinge repair",
      template: "REPAIR",
      status: "REPAIRING",
      customerId: "c_1",
      customerName: "Asha",
      agreedAmountPaise: 150000,
      expectedCompletionAt: new Date("2026-11-15T10:00:00Z"),
      completedAt: null,
      warrantyUntil: null,
      createdAt: new Date("2026-11-10T10:00:00Z"),
      payments: [],
      costs: [],
      evidenceCount: 1,
      pendingApprovalSince: null,
      assetId: null,
    };

    const first = evaluateAlerts([baseJob], [], [], now).find((a) => a.type === "OVERDUE_JOB");
    const rescheduled = evaluateAlerts(
      [{ ...baseJob, expectedCompletionAt: new Date("2026-11-18T10:00:00Z") }],
      [],
      [],
      now,
    ).find((a) => a.type === "OVERDUE_JOB");

    expect(first?.dedupeKey).toBe("OVERDUE_JOB:wo_1:2026-11-15");
    expect(rescheduled?.dedupeKey).toBe("OVERDUE_JOB:wo_1:2026-11-18");
    expect(first?.dedupeKey).not.toBe(rescheduled?.dedupeKey);
  });
});
