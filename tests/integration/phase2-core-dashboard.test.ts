import { describe, expect, it } from "vitest";
import { organizationService } from "@/server/services/organization.service";
import { customerService } from "@/server/services/customer.service";
import { workOrderService } from "@/server/services/work-order.service";
import { moneyService } from "@/server/services/money.service";
import { dashboardService } from "@/server/services/dashboard.service";
import { invoiceInventoryService } from "@/server/services/invoice-inventory.service";
import { reportService } from "@/server/services/report.service";
import {
  repairDomainService,
  retailDomainService,
} from "@/server/services/multibusiness.service";
import { resolveRange } from "@/lib/date-range";
import type { RequestContext } from "@/server/context";

describe("Phase 2 Core SaaS Dashboard — Overview, Unified Invoices, Inventory, Reports & RBAC Isolation", () => {
  it("computes real database revenue, expenses, net profit, recent transactions, unified invoices, and inventory stock across modules with strict tenant isolation", async () => {
    const orgA = await organizationService.createForUser("user-dash-org-a", "Vikram Kulkarni", {
      businessName: "Kulkarni Tech & Retail Hub",
      ownerName: "Vikram Kulkarni",
      phone: "9822011223",
      city: "Pune",
      businessCategory: "REPAIR",
      branchName: "Shivajinagar Main",
      ticketPrefix: "KTR",
    });

    const orgB = await organizationService.createForUser("user-dash-org-b", "Other Owner", {
      businessName: "Isolated Tenant B",
      ownerName: "Other Owner",
      phone: "9822099887",
      city: "Mumbai",
      businessCategory: "RETAIL",
      ticketPrefix: "ITB",
    });

    const ctxA: RequestContext = {
      organizationId: orgA.id,
      userId: "user-dash-org-a",
      actor: "Vikram Kulkarni",
      role: "OWNER",
      membershipId: null,
    };

    const ctxB: RequestContext = {
      organizationId: orgB.id,
      userId: "user-dash-org-b",
      actor: "Other Owner",
      role: "OWNER",
      membershipId: null,
    };

    // 1. Create Customer + Work Order + Spare Part + Consume Part + Partial Payment
    const customer = await customerService.create(ctxA, {
      fullName: "Sneha Deshmukh",
      phone: "9823011122",
      city: "Pune",
    });

    const wo = await workOrderService.create(ctxA, {
      customerId: customer.id,
      title: "MacBook Pro 14 M3 Display Replacement",
      reportedIssue: "Cracked liquid retina display",
      workMode: "IN_SHOP",
      template: "REPAIR",
      priority: "HIGH",
      agreedAmount: "15000", // ₹15,000 = 1,500,000 paise
    });

    const sparePart = await repairDomainService.createSparePart(ctxA, {
      sku: "MBP14-M3-DISP",
      name: "MacBook Pro 14 M3 Display Assembly",
      compatibleModels: "MacBook Pro 14 M3",
      costPrice: "8000", // ₹8,000 = 800,000 paise cost
      sellingPrice: "12500",
      stockQty: 4,
      minStockQty: 2,
    });

    // Consuming 1 spare part deducts stock (4 -> 3) and records a JobCost of 800,000 paise
    await repairDomainService.consumeSparePartOnTicket(ctxA, {
      workOrderId: wo.id,
      sparePartId: sparePart.id,
      quantity: 1,
    });

    // Record ₹10,000 UPI advance payment on the Work Order (leaving ₹5,000 balance)
    await moneyService.recordPayment(ctxA, {
      workOrderId: wo.id,
      amount: "10000",
      method: "UPI",
      kind: "PAYMENT",
      notes: "Advance UPI receipt",
    });

    // 2. Also create a Retail Product SKU and complete a POS Sale
    const product = await retailDomainService.createProduct(ctxA, {
      sku: "GAN-65W-CHRG",
      barcode: "8909988776655",
      name: "65W GaN USB-C Charger",
      categoryName: "Accessories",
      brand: "Anker",
      unit: "PCS",
      hsnCode: "8504",
      taxRateBps: 1800,
      costPrice: "1000", // ₹1,000 cost
      retailPrice: "2000", // ₹2,000 + 18% GST (₹360) = ₹2,360 total
      initialStockQty: 10,
      reorderLevel: 3,
    });

    await retailDomainService.createPosSale(ctxA, {
      customerId: customer.id,
      saleType: "RETAIL",
      paymentMethod: "CASH",
      items: [{ productId: product.id, quantity: 1, discount: "0" }],
    });

    // 3. Verify Dashboard Overview aggregates real figures across both Work Orders & POS
    const range = resolveRange("30d");
    const dashA = await dashboardService.get(ctxA, range);

    // Total Revenue = ₹10,000 (Work Order payment) + ₹2,360 (POS sale) = ₹12,360 (1,236,000 paise)
    expect(dashA.cards.totalRevenueInRangePaise).toBe(1_236_000);
    // Total Expenses = ₹8,000 (Spare part JobCost) + ₹1,000 (Retail POS COGS) = ₹9,000 (900,000 paise)
    expect(dashA.cards.totalExpensesInRangePaise).toBe(900_000);
    // Net Profit = ₹12,360 - ₹9,000 = ₹3,360 (336,000 paise)
    expect(dashA.cards.netProfitInRangePaise).toBe(336_000);
    // Outstanding = ₹5,000 on Work Order (500,000 paise)
    expect(dashA.cards.totalOutstandingAllVerticalsPaise).toBe(500_000);
    expect(dashA.cards.totalCustomers).toBe(1);
    expect(dashA.recentTransactions.length).toBeGreaterThanOrEqual(2);
    expect(dashA.revenueAnalytics).toHaveLength(7);

    // 4. Verify Unified Invoices Module (/invoices)
    const invA = await invoiceInventoryService.listInvoices(ctxA);
    expect(invA.summary.totalInvoices).toBe(2); // 1 Work Order + 1 Retail POS Sale
    expect(invA.summary.totalBilledPaise).toBe(1_500_000 + 236_000);
    expect(invA.summary.totalCollectedPaise).toBe(1_000_000 + 236_000);
    expect(invA.summary.totalOutstandingPaise).toBe(500_000);

    // Filter by PARTIAL status -> returns only the Work Order
    const partialInvoices = await invoiceInventoryService.listInvoices(ctxA, { status: "PARTIAL" });
    expect(partialInvoices.invoices).toHaveLength(1);
    expect(partialInvoices.invoices[0]!.source).toBe("WORK_ORDER");

    // 5. Verify Unified Inventory Module (/inventory)
    const stockA = await invoiceInventoryService.getInventoryOverview(ctxA);
    expect(stockA.summary.totalSkus).toBe(2); // 1 SparePart + 1 Product
    expect(stockA.summary.sparePartsCount).toBe(1);
    expect(stockA.summary.retailProductsCount).toBe(1);
    // Stock value = (3 spare parts * ₹8,000) + (9 chargers * ₹1,000) = ₹24,000 + ₹9,000 = ₹33,000 (3,300,000 paise)
    expect(stockA.summary.totalStockCostValuePaise).toBe(3_300_000);

    // 6. Verify Multi-Business Reports Summary (/reports)
    const mbRepA = await reportService.multiBusinessSummary(ctxA);
    expect(mbRepA.retailPosSummary.salesCount).toBe(1);
    expect(mbRepA.retailPosSummary.revenuePaise).toBe(236_000);
    expect(mbRepA.retailPosSummary.cogsPaise).toBe(100_000);

    // 7. Verify Tenant Isolation: Org B sees zero revenue, zero invoices, and zero inventory from Org A
    const dashB = await dashboardService.get(ctxB, range);
    expect(dashB.cards.totalRevenueInRangePaise).toBe(0);
    expect(dashB.cards.totalCustomers).toBe(0);

    const invB = await invoiceInventoryService.listInvoices(ctxB);
    expect(invB.summary.totalInvoices).toBe(0);

    const stockB = await invoiceInventoryService.getInventoryOverview(ctxB);
    expect(stockB.summary.totalSkus).toBe(0);
  });
});
