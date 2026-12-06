import { describe, it, expect } from "vitest";
import { evaluateAlerts, type AlertJobSnapshot } from "@/domain/policies/alert-rules";

describe("D. EARLY WARNINGS RULES (Prompt Specification)", () => {
  const now = new Date("2026-11-05T12:00:00Z");
  const DAY = 86_400_000;

  it("triggers OVERDUE_JOB alert when expectedCompletionAt has passed and job is still open", () => {
    const job: AlertJobSnapshot = {
      id: "job-1",
      ticketNumber: "SF-1001",
      title: "Broken Screen",
      template: "REPAIR",
      status: "REPAIRING",
      customerId: "cust-1",
      customerName: "Rahul Verma",
      agreedAmountPaise: 200000,
      expectedCompletionAt: new Date(now.getTime() - 2 * DAY), // 2 days ago
      completedAt: null,
      warrantyUntil: null,
      createdAt: new Date(now.getTime() - 5 * DAY),
      payments: [],
      costs: [],
      evidenceCount: 1,
      pendingApprovalSince: null,
      assetId: null,
    };

    const alerts = evaluateAlerts([job], [], [], now);
    const overdue = alerts.find((a) => a.type === "OVERDUE_JOB");
    expect(overdue).toBeDefined();
    expect(overdue?.workOrderId).toBe("job-1");
    expect(overdue?.severity).toBe("MEDIUM");
  });

  it("triggers OUTSTANDING_PAYMENT alert when job is completed with positive balance", () => {
    const job: AlertJobSnapshot = {
      id: "job-2",
      ticketNumber: "SF-1002",
      title: "AC Servicing",
      template: "AC_SERVICE",
      status: "COMPLETED",
      customerId: "cust-2",
      customerName: "Anita Sharma",
      agreedAmountPaise: 250000, // ₹2,500
      expectedCompletionAt: new Date(now.getTime() - 1 * DAY),
      completedAt: new Date(now.getTime() - 1 * DAY),
      warrantyUntil: null,
      createdAt: new Date(now.getTime() - 3 * DAY),
      payments: [
        { amountPaise: 100000, kind: "PAYMENT", method: "CASH", status: "RECORDED" }, // Paid ₹1,000, pending ₹1,500
      ],
      costs: [],
      evidenceCount: 1,
      pendingApprovalSince: null,
      assetId: null,
    };

    const alerts = evaluateAlerts([job], [], [], now);
    const outstanding = alerts.find((a) => a.type === "OUTSTANDING_PAYMENT");
    expect(outstanding).toBeDefined();
    expect(outstanding?.description).toContain("₹1,500");
  });

  it("triggers MISSING_EVIDENCE alert when completed job has 0 evidence items", () => {
    const job: AlertJobSnapshot = {
      id: "job-3",
      ticketNumber: "SF-1003",
      title: "Laptop OS Install",
      template: "REPAIR",
      status: "DELIVERED",
      customerId: "cust-3",
      customerName: "Vikram Malhotra",
      agreedAmountPaise: 100000,
      expectedCompletionAt: new Date(now.getTime() - 1 * DAY),
      completedAt: new Date(now.getTime() - 1 * DAY),
      warrantyUntil: null,
      createdAt: new Date(now.getTime() - 2 * DAY),
      payments: [{ amountPaise: 100000, kind: "PAYMENT", method: "UPI", status: "RECORDED" }],
      costs: [],
      evidenceCount: 0, // No photos or notes
      pendingApprovalSince: null,
      assetId: null,
    };

    const alerts = evaluateAlerts([job], [], [], now);
    const missing = alerts.find((a) => a.type === "MISSING_EVIDENCE");
    expect(missing).toBeDefined();
    expect(missing?.severity).toBe("LOW");
  });
});
