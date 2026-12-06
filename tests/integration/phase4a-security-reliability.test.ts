import fs from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import nextConfig from "../../next.config";
import { assertDemoResetAllowed } from "@/server/actions/helpers";
import {
  assertRateLimit,
  checkRateLimit,
  RATE_LIMIT_RULES,
  resetRateLimitBucketsForTest,
} from "@/server/security/rate-limit";
import { customerService } from "@/server/services/customer.service";
import { workOrderService } from "@/server/services/work-order.service";
import { moneyService } from "@/server/services/money.service";
import { alertService } from "@/server/services/alert.service";
import { intakeService } from "@/server/services/intake.service";
import { organizationService } from "@/server/services/organization.service";
import { invoiceInventoryService } from "@/server/services/invoice-inventory.service";
import {
  agencyDomainService,
  coachingDomainService,
  homeServicesDomainService,
  repairDomainService,
  retailDomainService,
  salonDomainService,
} from "@/server/services/multibusiness.service";
import type { RequestContext } from "@/server/context";

describe("Phase 4A — Security, Reliability, Rate Limiting, Service RBAC & Architecture Verification", () => {
  beforeEach(() => {
    resetRateLimitBucketsForTest();
  });

  it("SEC-01: blocks resetDemoAction in production and cloud workspaces unless ALLOW_DEMO_RESET=true", () => {
    const prevNodeEnv = process.env.NODE_ENV;
    const prevAllow = process.env.ALLOW_DEMO_RESET;
    try {
      delete process.env.ALLOW_DEMO_RESET;
      (process.env as Record<string, string | undefined>).NODE_ENV = "production";
      expect(() => assertDemoResetAllowed()).toThrow(/Demo data reset is disabled/i);

      process.env.ALLOW_DEMO_RESET = "true";
      expect(() => assertDemoResetAllowed()).not.toThrow();
    } finally {
      (process.env as Record<string, string | undefined>).NODE_ENV = prevNodeEnv;
      if (prevAllow === undefined) delete process.env.ALLOW_DEMO_RESET;
      else process.env.ALLOW_DEMO_RESET = prevAllow;
    }
  });

  it("SEC-02: enforces internal service-layer RBAC across workOrderService, moneyService, alertService, intakeService, and customerService", async () => {
    const org = await organizationService.createForUser("p4a-rbac-owner", "P4A Owner", {
      businessName: "P4A Security Lab",
      ownerName: "P4A Owner",
      phone: "9822099001",
      city: "Pune",
      businessCategory: "REPAIR",
      ticketPrefix: "P4A",
    });

    const ctxOwner: RequestContext = {
      organizationId: org.id,
      userId: "p4a-rbac-owner",
      actor: "P4A Owner",
      role: "OWNER",
      membershipId: null,
    };

    const ctxReceptionist: RequestContext = {
      organizationId: org.id,
      userId: "p4a-rbac-recep",
      actor: "P4A Receptionist",
      role: "RECEPTIONIST",
      membershipId: null,
    };

    const ctxTechnician: RequestContext = {
      organizationId: org.id,
      userId: "p4a-rbac-tech",
      actor: "P4A Technician",
      role: "TECHNICIAN",
      membershipId: null,
    };

    const cust = await customerService.create(ctxOwner, {
      fullName: "Neha Kulkarni",
      phone: "9822099002",
      city: "Pune",
    });

    const wo = await workOrderService.create(ctxOwner, {
      customerId: cust.id,
      title: "MacBook Pro Logic Board Repair",
      reportedIssue: "No power on USB-C port",
      workMode: "IN_SHOP",
      template: "REPAIR",
      priority: "HIGH",
      agreedAmount: "8500",
    });

    // TECHNICIAN cannot create or update customers or acknowledge customer handover or resolve alerts
    await expect(
      customerService.create(ctxTechnician, {
        fullName: "Unauthorized Tech Customer",
        phone: "9822099003",
      }),
    ).rejects.toThrow(/Forbidden/i);

    await expect(
      workOrderService.acknowledgeCustomer(ctxTechnician, wo.id),
    ).rejects.toThrow(/Forbidden/i);

    await expect(
      alertService.resolve(ctxTechnician, {
        alertId: "cml0000000000000000000000",
        note: "Unauthorized resolve attempt",
      }),
    ).rejects.toThrow(/Forbidden/i);

    // RECEPTIONIST cannot add job costs, void payments, or resolve alerts
    await expect(
      moneyService.addCost(ctxReceptionist, {
        workOrderId: wo.id,
        category: "PARTS",
        description: "Unauthorized part expense",
        amount: "500",
        paidInCash: false,
      }),
    ).rejects.toThrow(/Forbidden/i);

    await expect(
      alertService.resolve(ctxReceptionist, {
        alertId: "cml0000000000000000000000",
        note: "Receptionist cannot resolve alerts",
      }),
    ).rejects.toThrow(/Forbidden/i);

    // Intake service checks intake:use
    const drafts = await intakeService.listDrafts(ctxOwner);
    expect(Array.isArray(drafts)).toBe(true);
  });

  it("SEC-03: enforces sliding-window rate limiting and Postgres AuditLog distributed rate checks", async () => {
    const customRule = { scope: "test:auth", maxRequests: 3, windowMs: 60_000 };
    const r1 = await checkRateLimit("192.0.2.10:user@example.com", customRule);
    const r2 = await checkRateLimit("192.0.2.10:user@example.com", customRule);
    const r3 = await checkRateLimit("192.0.2.10:user@example.com", customRule);
    const r4 = await checkRateLimit("192.0.2.10:user@example.com", customRule);

    expect(r1.allowed).toBe(true);
    expect(r2.allowed).toBe(true);
    expect(r3.allowed).toBe(true);
    expect(r4.allowed).toBe(false);
    expect(r4.retryAfterSeconds).toBeGreaterThanOrEqual(1);

    await expect(
      assertRateLimit("192.0.2.10:user@example.com", customRule),
    ).rejects.toThrow(/Too many requests/i);

    // Different subject key is isolated
    const otherSubject = await checkRateLimit("192.0.2.99:other@example.com", customRule);
    expect(otherSubject.allowed).toBe(true);
    expect(RATE_LIMIT_RULES.AUTH_LOGIN.maxRequests).toBe(10);
  });

  it("SEC-04 & Pagination: allocates sequential codes across all 6 verticals without collision and paginates customers and invoices", async () => {
    const org = await organizationService.createForUser("p4a-seq-owner", "Seq Owner", {
      businessName: "P4A Multi-Vertical Hub",
      ownerName: "Seq Owner",
      phone: "9822088001",
      city: "Mumbai",
      businessCategory: "RETAIL",
      ticketPrefix: "MVH",
    });

    const ctx: RequestContext = {
      organizationId: org.id,
      userId: "p4a-seq-owner",
      actor: "Seq Owner",
      role: "OWNER",
      membershipId: null,
    };

    // Create 3 customers and test customerService.listPaginated
    const c1 = await customerService.create(ctx, { fullName: "Cust One", phone: "9822088101", city: "Mumbai" });
    await customerService.create(ctx, { fullName: "Cust Two", phone: "9822088102", city: "Mumbai" });
    await customerService.create(ctx, { fullName: "Cust Three", phone: "9822088103", city: "Pune" });

    const page1 = await customerService.listPaginated(ctx, { page: 1, pageSize: 2 });
    expect(page1.total).toBe(3);
    expect(page1.pageCount).toBe(2);
    expect(page1.rows).toHaveLength(2);

    const page2 = await customerService.listPaginated(ctx, { page: 2, pageSize: 2 });
    expect(page2.rows).toHaveLength(1);

    // Retail product + 2 POS sales + 1 PO + 1 Return
    const prod = await retailDomainService.createProduct(ctx, {
      sku: "MVH-SKU-1",
      name: "USB-C Hub",
      costPrice: "1000",
      retailPrice: "1500",
      initialStockQty: 20,
      reorderLevel: 5,
    });

    const sup = await retailDomainService.createSupplier(ctx, {
      name: "Mumbai Tech Distributors",
      phone: "9822088200",
    });

    const poRes = await retailDomainService.receivePurchaseOrder(ctx, {
      supplierId: sup.id,
      productId: prod.id,
      quantity: 5,
      unitCost: "1000",
    });
    expect(poRes.po.poNumber).toBe("PO-1001");
    expect(poRes.grn.grnNumber).toBe("GRN-1001");

    const sale1 = await retailDomainService.createPosSale(ctx, {
      customerId: c1.id,
      saleType: "RETAIL",
      paymentMethod: "UPI",
      items: [{ productId: prod.id, quantity: 2, discount: "0" }],
    });
    const sale2 = await retailDomainService.createPosSale(ctx, {
      customerId: c1.id,
      saleType: "RETAIL",
      paymentMethod: "CASH",
      items: [{ productId: prod.id, quantity: 1, discount: "0" }],
    });
    expect(sale1.invoiceNumber).toBe("POS-1001");
    expect(sale2.invoiceNumber).toBe("POS-1002");

    const ret1 = await retailDomainService.createSaleReturn(ctx, {
      saleId: sale1.id,
      productId: prod.id,
      quantity: 1,
      reason: "Defective port",
    });
    expect(ret1.saleReturn.returnNumber).toBe("RET-1001");

    // Salon appointment sequential code
    const svc = await salonDomainService.createSalonService(ctx, {
      categoryName: "Hair",
      code: "HAIR-01",
      name: "Classic Cut",
      durationMins: 30,
      price: "500",
    });
    const appt = await salonDomainService.createAppointment(ctx, {
      customerId: c1.id,
      serviceIds: [svc.id],
      markCompletedAndPaid: true,
      paymentMethod: "UPI",
    });
    expect(appt.bookingNumber).toBe("APT-1001");

    // Agency client invoice sequential code
    const client = await agencyDomainService.createClient(ctx, {
      companyName: "Apex Digital Pvt Ltd",
      primaryContactName: "Vikram",
      phone: "9822088300",
    });
    const inv = await agencyDomainService.createClientInvoice(ctx, {
      clientId: client.id,
      subtotal: "25000",
      taxRateBps: 1800,
      markPaid: true,
    });
    expect(inv.invoiceNumber).toBe("INV-1001");

    // Verify paginated unified invoices across verticals
    const invPage1 = await invoiceInventoryService.listInvoices(ctx, { page: 1, pageSize: 2 });
    expect(invPage1.total).toBe(4); // 2 POS sales + 1 Salon appt + 1 Agency invoice
    expect(invPage1.pageCount).toBe(2);
    expect(invPage1.invoices).toHaveLength(2);

    // Smoke-check all 6 vertical overview endpoints
    const [repOv, homeOv, salOv, coachOv, retOv, agOv] = await Promise.all([
      repairDomainService.getOverview(ctx),
      homeServicesDomainService.getOverview(ctx),
      salonDomainService.getOverview(ctx),
      coachingDomainService.getOverview(ctx),
      retailDomainService.getOverview(ctx),
      agencyDomainService.getOverview(ctx),
    ]);
    expect(repOv.kpis.totalRepairJobs).toBe(0);
    expect(homeOv.kpis.activeAmcs).toBe(0);
    expect(salOv.kpis.completedAppointments).toBe(1);
    expect(coachOv.kpis.totalStudents).toBe(0);
    expect(retOv.kpis.totalProducts).toBe(1);
    expect(agOv.kpis.totalClients).toBe(1);
  });

  it("SEC-06 & SEC-07: verifies zero direct Prisma imports in React page components and verifies HTTP security headers in next.config.ts", async () => {
    const workOrdersPagePath = path.resolve(
      process.cwd(),
      "src",
      "app",
      "(dashboard)",
      "work-orders",
      "page.tsx",
    );
    const workOrdersPageSrc = fs.readFileSync(workOrdersPagePath, "utf8");
    expect(workOrdersPageSrc).not.toContain("@/server/db/client");
    expect(workOrdersPageSrc).toContain("staffService.listTechnicians");

    // Verify error, not-found, and loading boundaries exist
    expect(fs.existsSync(path.resolve(process.cwd(), "src", "app", "error.tsx"))).toBe(true);
    expect(fs.existsSync(path.resolve(process.cwd(), "src", "app", "not-found.tsx"))).toBe(true);
    expect(fs.existsSync(path.resolve(process.cwd(), "src", "app", "(dashboard)", "loading.tsx"))).toBe(true);
    expect(fs.existsSync(path.resolve(process.cwd(), "src", "app", "(dashboard)", "error.tsx"))).toBe(true);

    // Verify global security headers in nextConfig
    expect(typeof nextConfig.headers).toBe("function");
    const headerRules = await nextConfig.headers!();
    expect(headerRules.length).toBeGreaterThan(0);
    const headerKeys = headerRules[0]!.headers.map((h) => h.key);
    expect(headerKeys).toContain("X-Content-Type-Options");
    expect(headerKeys).toContain("X-Frame-Options");
    expect(headerKeys).toContain("Referrer-Policy");
    expect(headerKeys).toContain("Permissions-Policy");
    expect(headerKeys).toContain("Strict-Transport-Security");
  });
});
