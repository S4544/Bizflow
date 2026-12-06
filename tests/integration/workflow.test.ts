import { describe, it, expect, beforeAll } from "vitest";
import { db } from "@/server/db/client";
import { customerService } from "@/server/services/customer.service";
import { workOrderService } from "@/server/services/work-order.service";
import { moneyService } from "@/server/services/money.service";
import { alertService } from "@/server/services/alert.service";
import type { RequestContext } from "@/server/context";

describe("C & E. WORKFLOW & PERSISTENCE (Integration Test)", () => {
  let ctx: RequestContext;

  beforeAll(async () => {
    // Ensure organization exists from seed
    const org = await db.organization.findFirst({ orderBy: { createdAt: "asc" } });
    if (!org) throw new Error("Database not seeded. Please run npm run db:seed first.");
    ctx = { organizationId: org.id, actor: "Automated Integration Tester", userId: null, role: "OWNER", membershipId: null };
  });

  it("executes the full job lifecycle from customer creation to payment and passport audit", async () => {
    const uniquePhone = `9822${Math.floor(100000 + Math.random() * 900000)}`;

    // 1. Create Customer
    const customer = await customerService.create(ctx, {
      fullName: "Test Customer Lifecycle",
      phone: uniquePhone,
      city: "Pune",
      address: "Shivajinagar, Pune",
      notes: "Test customer account",
    });
    expect(customer.id).toBeDefined();

    // Verify duplicate phone prevention
    await expect(
      customerService.create(ctx, {
        fullName: "Duplicate Phone Check",
        phone: uniquePhone,
      })
    ).rejects.toThrow(/already exists/);

    // 2. Fetch an active technician
    const tech = await db.staffMember.findFirst({
      where: { organizationId: ctx.organizationId, role: "TECHNICIAN", active: true },
    });
    expect(tech).toBeDefined();

    // 3. Create Work Order
    const wo = await workOrderService.create(ctx, {
      template: "REPAIR",
      workMode: "IN_SHOP",
      customerId: customer.id,
      technicianId: tech!.id,
      title: "MacBook Battery Replacement",
      reportedIssue: "Battery swelling and shuts down unexpectedly",
      priority: "HIGH",
      agreedAmount: "5500", // ₹5,500
      language: "en",
    });
    expect(wo.id).toBeDefined();
    expect(wo.ticketNumber).toMatch(/^[A-Z]{2}-\d+$/);
    expect(wo.agreedAmountPaise).toBe(550000);

    // 4. Update status: Received -> Diagnosing -> Repairing
    await workOrderService.changeStatus(ctx, wo.id, {
      status: "DIAGNOSING",
      note: "Opened case, verified OEM battery model",
    });

    await workOrderService.changeStatus(ctx, wo.id, {
      status: "REPAIRING",
      note: "Installing replacement battery",
    });

    // 5. Add Note & Record Payment
    await workOrderService.addNote(ctx, wo.id, {
      note: "Bench testing voltage and thermal response",
    });

    const payment = await moneyService.recordPayment(ctx, {
      workOrderId: wo.id,
      amount: "3000", // ₹3,000 cash advance
      method: "CASH",
      kind: "PAYMENT",
      notes: "Advance payment received by technician",
      technicianId: tech!.id,
    });
    expect(payment.id).toBeDefined();

    // 6. Record Job Cost
    const cost = await moneyService.addCost(ctx, {
      workOrderId: wo.id,
      category: "PARTS",
      amount: "2800", // ₹2,800 battery component cost
      description: "OEM replacement battery",
      paidInCash: false,
    });
    expect(cost.id).toBeDefined();

    // 7. Complete job (DELIVERED for repair template)
    await workOrderService.changeStatus(ctx, wo.id, {
      status: "DELIVERED",
      note: "Delivered to customer after final checks",
    });

    // 8. Open Job Passport & verify chronological append-only event trail
    const fullWo = await workOrderService.get(ctx, wo.id);
    expect(fullWo).toBeDefined();
    expect(fullWo!.status).toBe("DELIVERED");
    expect(fullWo!.collectedPaise).toBe(300000); // ₹3,000
    expect(fullWo!.outstandingPaise).toBe(250000); // ₹2,500 pending
    expect(fullWo!.costsPaise).toBe(280000); // ₹2,800
    expect(fullWo!.estimatedProfitPaise).toBe(270000); // 5500 - 2800 = ₹2,700

    const eventTypes = fullWo!.events.map((e) => e.type);
    expect(eventTypes).toContain("JOB_CREATED");
    expect(eventTypes).toContain("COMPLAINT_RECORDED");
    expect(eventTypes).toContain("TECHNICIAN_ASSIGNED");
    expect(eventTypes).toContain("STATUS_CHANGED");
    expect(eventTypes).toContain("WORK_STARTED");
    expect(eventTypes).toContain("NOTE");
    expect(eventTypes).toContain("PAYMENT_RECEIVED");
    expect(eventTypes).toContain("COST_ADDED");
    expect(eventTypes).toContain("JOB_COMPLETED");
    expect(eventTypes).toContain("WARRANTY_CREATED");

    // 9. Verify Early Warnings generation for completed job with outstanding balance
    await alertService.refresh(ctx);
    const alerts = await alertService.list(ctx, "OPEN");
    const balanceAlert = alerts.find(
      (a) => a.workOrderId === wo.id && a.type === "OUTSTANDING_PAYMENT"
    );
    expect(balanceAlert).toBeDefined();

    // 10. Resolve the alert with a note and verify it moves to history
    await alertService.resolve(ctx, {
      alertId: balanceAlert!.id,
      note: "Followed up with customer; remaining ₹2,500 promised on Friday.",
    });

    const openAfterResolve = await alertService.list(ctx, "OPEN");
    expect(openAfterResolve.some((a) => a.id === balanceAlert!.id)).toBe(false);

    const historyAfterResolve = await alertService.list(ctx, "RESOLVED");
    expect(historyAfterResolve.some((a) => a.id === balanceAlert!.id)).toBe(true);
  });
});
