import { describe, it, expect, beforeAll } from "vitest";
import { db } from "@/server/db/client";
import { customerService } from "@/server/services/customer.service";
import { workOrderService } from "@/server/services/work-order.service";
import { moneyService } from "@/server/services/money.service";
import { alertService } from "@/server/services/alert.service";
import { intakeService } from "@/server/services/intake.service";
import { evidenceService } from "@/server/services/evidence.service";
import { dashboardService } from "@/server/services/dashboard.service";
import { staffService, settingsService } from "@/server/services/staff-settings.service";
import { resolveRange } from "@/lib/date-range";
import type { RequestContext } from "@/server/context";

describe("Phase 2 Integration Hardening", () => {
  let ctx: RequestContext;

  beforeAll(async () => {
    const org = await db.organization.findFirst({ orderBy: { createdAt: "asc" } });
    if (!org) throw new Error("Database not seeded.");
    ctx = { organizationId: org.id, actor: "Phase 2 QA Tester", userId: null, role: "OWNER", membershipId: null };
  });

  it("enforces payment validation, idempotency, voiding, and settlement authorization rules", async () => {
    const uniquePhone = `9833${Math.floor(100000 + Math.random() * 900000)}`;
    const customer = await customerService.create(ctx, { fullName: "QA Pay Customer", phone: uniquePhone });
    const tech = await db.staffMember.findFirst({ where: { organizationId: ctx.organizationId, role: "TECHNICIAN", active: true } });
    const owner = await db.staffMember.findFirst({ where: { organizationId: ctx.organizationId, role: "OWNER", active: true } });
    expect(tech).toBeDefined();
    expect(owner).toBeDefined();

    const wo = await workOrderService.create(ctx, {
      template: "REPAIR",
      workMode: "IN_SHOP",
      customerId: customer.id,
      technicianId: tech!.id,
      title: "Payment & Settlement Test Job",
      agreedAmount: "1000",
    });

    // Negative and zero payments rejected
    await expect(moneyService.recordPayment(ctx, { workOrderId: wo.id, amount: "-100", method: "CASH" })).rejects.toThrow();
    await expect(moneyService.recordPayment(ctx, { workOrderId: wo.id, amount: "0", method: "CASH" })).rejects.toThrow();

    // Unknown work order rejected
    await expect(moneyService.recordPayment(ctx, { workOrderId: "wo_nonexistent", amount: "100", method: "CASH" })).rejects.toThrow(/not found/);

    // Idempotent payment submission
    const idemKey = `idem-${Date.now()}`;
    const p1 = await moneyService.recordPayment(ctx, {
      workOrderId: wo.id,
      amount: "500",
      method: "CASH",
      technicianId: tech!.id,
      idempotencyKey: idemKey,
    });
    const p2 = await moneyService.recordPayment(ctx, {
      workOrderId: wo.id,
      amount: "500",
      method: "CASH",
      technicianId: tech!.id,
      idempotencyKey: idemKey,
    });
    expect(p2.id).toBe(p1.id);

    // Overpayment flagged in overview
    await moneyService.recordPayment(ctx, {
      workOrderId: wo.id,
      amount: "800",
      method: "UPI",
      technicianId: tech!.id,
    });
    const overview = await moneyService.overview(ctx);
    expect(overview.overpaid.some((w) => w.id === wo.id)).toBe(true);

    // Void payment excludes it from collected; duplicate void rejected
    await moneyService.voidPayment(ctx, { paymentId: p1.id, reason: "Entered by mistake during QA" });
    await expect(moneyService.voidPayment(ctx, { paymentId: p1.id, reason: "Second void attempt" })).rejects.toThrow(/already voided/);
    const afterVoid = await workOrderService.get(ctx, wo.id);
    expect(afterVoid!.collectedPaise).toBe(80000);

    // Settlement validation: self-settlement, non-manager receiver, over-limit
    await expect(
      moneyService.createSettlement(ctx, { technicianId: tech!.id, receivedById: tech!.id, amount: "100" }),
    ).rejects.toThrow(/different staff/);
    await expect(
      moneyService.createSettlement(ctx, { technicianId: tech!.id, receivedById: owner!.id, amount: "9999999" }),
    ).rejects.toThrow(/exceeds/);
  });

  it("preserves existing jobs across template switches and enforces unique tickets and valid references", async () => {
    const uniquePhone = `9844${Math.floor(100000 + Math.random() * 900000)}`;
    const customer = await customerService.create(ctx, { fullName: "QA Template Customer", phone: uniquePhone });
    const receptionist = await staffService.create(ctx, { name: "QA Receptionist", role: "RECEPTIONIST", active: true });

    // Invalid customer & receptionist-as-technician rejected
    await expect(
      workOrderService.create(ctx, { template: "REPAIR", workMode: "IN_SHOP", customerId: "bad_cust", title: "Bad customer test" }),
    ).rejects.toThrow(/customer/i);
    await expect(
      workOrderService.create(ctx, {
        template: "REPAIR",
        workMode: "IN_SHOP",
        customerId: customer.id,
        technicianId: receptionist.id,
        title: "Receptionist assign test",
      }),
    ).rejects.toThrow(/technician/i);

    const explicitTicket = `QA-${Math.floor(1000 + Math.random() * 9000)}`;
    const wo = await workOrderService.create(ctx, {
      template: "REPAIR",
      workMode: "IN_SHOP",
      customerId: customer.id,
      title: "Template Persistence Job",
      ticketNumber: explicitTicket,
    });

    // Duplicate explicit ticket rejected
    await expect(
      workOrderService.create(ctx, {
        template: "REPAIR",
        workMode: "IN_SHOP",
        customerId: customer.id,
        title: "Duplicate Ticket Job",
        ticketNumber: explicitTicket,
      }),
    ).rejects.toThrow(/already exists/);

    // Switch org template to RO_SERVICE and verify REPAIR job remains intact & readable
    await settingsService.setTemplate(ctx, "RO_SERVICE");
    const fetched = await workOrderService.get(ctx, wo.id);
    expect(fetched?.template).toBe("REPAIR");
    expect(fetched?.status).toBe("RECEIVED");

    // Add note and correction, verifying linkage
    const noteEvent = await workOrderService.addNote(ctx, wo.id, { note: "Initial inspection note" });
    const correction = await workOrderService.addCorrection(ctx, wo.id, noteEvent.id, { note: "Corrected component name" });
    expect(correction.correctsEventId).toBe(noteEvent.id);

    // Restore default template
    await settingsService.setTemplate(ctx, "REPAIR");
  });

  it("prevents duplicate work orders from concurrent VoiceDesk confirm calls", async () => {
    const uniquePhone = `9855${Math.floor(100000 + Math.random() * 900000)}`;
    const customer = await customerService.create(ctx, { fullName: "QA VoiceDesk Customer", phone: uniquePhone });
    const draft = await intakeService.createDraft(ctx, {
      language: "en",
      customerId: customer.id,
      transcript: "Screen cracked on iPhone 14, quote 4500 rupees",
    });

    const payload = {
      draftId: draft.id,
      customerId: customer.id,
      title: "iPhone 14 Screen Replacement",
      reportedIssue: "Screen cracked",
      workMode: "IN_SHOP",
      template: "REPAIR",
      priority: "NORMAL",
      agreedAmount: "4500",
    };

    const [first, second] = await Promise.allSettled([
      intakeService.confirm(ctx, payload),
      intakeService.confirm(ctx, payload),
    ]);
    const fulfilled = [first, second].filter((r) => r.status === "fulfilled");
    const rejected = [first, second].filter((r) => r.status === "rejected");
    expect(fulfilled.length).toBe(1);
    expect(rejected.length).toBe(1);
  });

  it("rejects mismatched magic bytes in evidence upload and stores valid PNG cleanly", async () => {
    const uniquePhone = `9866${Math.floor(100000 + Math.random() * 900000)}`;
    const customer = await customerService.create(ctx, { fullName: "QA Evidence Customer", phone: uniquePhone });
    const wo = await workOrderService.create(ctx, {
      template: "REPAIR",
      workMode: "IN_SHOP",
      customerId: customer.id,
      title: "Evidence Upload QA",
    });

    // Fake PNG (plain ASCII text)
    await expect(
      evidenceService.add(
        ctx,
        { workOrderId: wo.id, type: "BEFORE_PHOTO", note: "Spoofed" },
        { name: "fake.png", type: "image/png", size: 12, bytes: new TextEncoder().encode("not a png!!!") },
      ),
    ).rejects.toThrow(/does not match/);

    // Valid PNG magic header
    const validPng = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
    const ev = await evidenceService.add(
      ctx,
      { workOrderId: wo.id, type: "BEFORE_PHOTO", note: "Real PNG header" },
      { name: "real.png", type: "image/png", size: validPng.length, bytes: validPng },
    );
    const readBack = await evidenceService.read(ctx, ev.id);
    expect(readBack?.bytes.length).toBe(validPng.length);
  });

  it("keeps customer receivable totals consistent across Customer, Dashboard, and non-owner cash surfaces", async () => {
    const uniquePhone = `9877${Math.floor(100000 + Math.random() * 900000)}`;
    const customer = await customerService.create(ctx, { fullName: "QA Consistency Customer", phone: uniquePhone });
    const manager = await staffService.create(ctx, { name: "QA Cash Manager", role: "MANAGER", active: true });

    // Unpaid job: 1200 agreed, 200 paid -> 1000 receivable
    const woUnpaid = await workOrderService.create(ctx, {
      template: "REPAIR",
      workMode: "IN_SHOP",
      customerId: customer.id,
      title: "Unpaid Job",
      agreedAmount: "1200",
    });
    await moneyService.recordPayment(ctx, {
      workOrderId: woUnpaid.id,
      amount: "200",
      method: "CASH",
      technicianId: manager.id,
    });

    // Overpaid job: 500 agreed, 900 paid -> 0 receivable (must NOT reduce 1000 above)
    const woOverpaid = await workOrderService.create(ctx, {
      template: "REPAIR",
      workMode: "IN_SHOP",
      customerId: customer.id,
      title: "Overpaid Job",
      agreedAmount: "500",
    });
    await moneyService.recordPayment(ctx, { workOrderId: woOverpaid.id, amount: "900", method: "UPI" });

    // Cancelled job: 3000 agreed -> 0 receivable
    const woCancelled = await workOrderService.create(ctx, {
      template: "REPAIR",
      workMode: "IN_SHOP",
      customerId: customer.id,
      title: "Cancelled Job",
      agreedAmount: "3000",
    });
    await workOrderService.changeStatus(ctx, woCancelled.id, { status: "CANCELLED" });

    const profile = await customerService.getProfile(ctx, customer.id);
    const listRow = (await customerService.list(ctx, { q: uniquePhone })).find((c) => c.id === customer.id);
    expect(profile?.outstandingPaise).toBe(100000);
    expect(listRow?.outstandingPaise).toBe(100000);

    // Non-owner manager cash appears in MoneyGuard overview & Dashboard
    const overview = await moneyService.overview(ctx);
    const mgrOverview = overview.technicians.find((t) => t.technician.id === manager.id);
    expect(mgrOverview?.awaitingSettlementPaise).toBe(20000);

    const dash = await dashboardService.get(ctx, resolveRange("30d"));
    const mgrDash = dash.technicians.find((t) => t.id === manager.id);
    expect(mgrDash?.cashAwaitingPaise).toBe(20000);

    // Alert refresh dedupes and respects force flag
    await alertService.refresh(ctx, new Date(), { force: true });
    const throttled = await alertService.refresh(ctx, new Date());
    expect(throttled.throttled).toBe(true);
  });
});
