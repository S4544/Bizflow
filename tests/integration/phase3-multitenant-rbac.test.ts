import { describe, it, expect } from "vitest";
import { organizationService } from "@/server/services/organization.service";
import { customerService } from "@/server/services/customer.service";
import { workOrderService } from "@/server/services/work-order.service";
import { moneyService } from "@/server/services/money.service";
import { staffService, settingsService } from "@/server/services/staff-settings.service";
import { evidenceService } from "@/server/services/evidence.service";
import type { RequestContext } from "@/server/context";

describe("Phase 3 M2 & M3 — Multi-Tenant Isolation & RBAC Enforcement", () => {
  it("isolates tenants across onboarding, org switching, customers, work orders, payments, and evidence", async () => {
    const userA = `user-a-${Date.now()}`;
    const userB = `user-b-${Date.now()}`;

    const orgA = await organizationService.createForUser(userA, "Owner A", {
      businessName: "Alpha Repairs",
      ownerName: "Owner A",
      template: "REPAIR",
      ticketPrefix: "AL",
    });
    const orgB = await organizationService.createForUser(userB, "Owner B", {
      businessName: "Beta Cooling",
      ownerName: "Owner B",
      template: "AC_SERVICE",
      ticketPrefix: "BT",
    });

    // Org switching enforces membership
    await expect(organizationService.switchForUser(userA, orgA.id)).resolves.toBe(orgA.id);
    await expect(organizationService.switchForUser(userA, orgB.id)).rejects.toThrow(/Forbidden/);

    const ctxA: RequestContext = {
      organizationId: orgA.id,
      actor: "Owner A",
      userId: userA,
      role: "OWNER",
      membershipId: null,
    };
    const ctxB: RequestContext = {
      organizationId: orgB.id,
      actor: "Owner B",
      userId: userB,
      role: "OWNER",
      membershipId: null,
    };

    const custA = await customerService.create(ctxA, {
      fullName: "Alpha Customer",
      phone: `9911${Math.floor(100000 + Math.random() * 900000)}`,
    });
    const woA = await workOrderService.create(ctxA, {
      template: "REPAIR",
      workMode: "IN_SHOP",
      customerId: custA.id,
      title: "Confidential Org A Repair",
      agreedAmount: "2500",
    });
    const payA = await moneyService.recordPayment(ctxA, {
      workOrderId: woA.id,
      amount: "1000",
      method: "UPI",
    });
    const validPng = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
    const evA = await evidenceService.add(
      ctxA,
      { workOrderId: woA.id, type: "BEFORE_PHOTO", note: "Org A photo" },
      { name: "a.png", type: "image/png", size: validPng.length, bytes: validPng },
    );

    // Org B cannot see or mutate any Org A entity
    expect(await customerService.getProfile(ctxB, custA.id)).toBeNull();
    expect(await workOrderService.get(ctxB, woA.id)).toBeNull();
    expect(await evidenceService.read(ctxB, evA.id)).toBeNull();
    await expect(
      moneyService.recordPayment(ctxB, { workOrderId: woA.id, amount: "500", method: "CASH" }),
    ).rejects.toThrow(/not found/);
    await expect(
      moneyService.voidPayment(ctxB, { paymentId: payA.id, reason: "Cross-tenant void attack" }),
    ).rejects.toThrow(/not found/);
    await expect(
      workOrderService.addNote(ctxB, woA.id, { note: "Cross-tenant note attack" }),
    ).rejects.toThrow(/not found/);
  });

  it("blocks unauthorized roles from restricted financial and admin service operations", async () => {
    const userId = `user-rbac-${Date.now()}`;
    const org = await organizationService.createForUser(userId, "RBAC Owner", {
      businessName: "RBAC Test Shop",
      ownerName: "RBAC Owner",
      template: "REPAIR",
      ticketPrefix: "RB",
    });

    const ownerCtx: RequestContext = { organizationId: org.id, actor: "Owner", userId, role: "OWNER", membershipId: null };
    const managerCtx: RequestContext = { ...ownerCtx, actor: "Manager", role: "MANAGER" };
    const staffCtx: RequestContext = { ...ownerCtx, actor: "Staff", role: "STAFF" };
    const receptionistCtx: RequestContext = { ...ownerCtx, actor: "Receptionist", role: "RECEPTIONIST" };
    const techCtx: RequestContext = { ...ownerCtx, actor: "Tech", role: "TECHNICIAN" };

    const cust = await customerService.create(ownerCtx, {
      fullName: "RBAC Customer",
      phone: `9922${Math.floor(100000 + Math.random() * 900000)}`,
    });
    const wo = await workOrderService.create(ownerCtx, {
      template: "REPAIR",
      workMode: "IN_SHOP",
      customerId: cust.id,
      title: "RBAC Job",
      agreedAmount: "1500",
    });
    const payment = await moneyService.recordPayment(techCtx, {
      workOrderId: wo.id,
      amount: "500",
      method: "CASH",
    });

    // Restricted roles cannot void payments, create staff, update settings, or export data
    for (const deniedCtx of [staffCtx, receptionistCtx, techCtx]) {
      await expect(
        moneyService.voidPayment(deniedCtx, { paymentId: payment.id, reason: "Unauthorized void" }),
      ).rejects.toThrow(/Forbidden/);
      await expect(
        staffService.create(deniedCtx, { name: "Rogue Staff", role: "MANAGER", active: true }),
      ).rejects.toThrow(/Forbidden/);
      await expect(settingsService.setTemplate(deniedCtx, "RO_SERVICE")).rejects.toThrow(/Forbidden/);
      await expect(settingsService.exportAll(deniedCtx)).rejects.toThrow(/Forbidden/);
    }

    // MANAGER can void payments
    const voided = await moneyService.voidPayment(managerCtx, {
      paymentId: payment.id,
      reason: "Manager approved void",
    });
    expect(voided.status).toBe("VOIDED");
  });
});
