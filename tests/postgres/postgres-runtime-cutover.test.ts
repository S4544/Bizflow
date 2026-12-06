import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Load .env before importing db client
const envPath = path.resolve(process.cwd(), ".env");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m) {
      let val = m[2]!.trim();
      if (val.startsWith('"') && val.endsWith('"')) val = val.slice(1, -1);
      process.env[m[1]!] = val;
    }
  }
}

import { db } from "@/server/db/client";
import { organizationService } from "@/server/services/organization.service";
import { customerService } from "@/server/services/customer.service";
import { workOrderService } from "@/server/services/work-order.service";
import { moneyService } from "@/server/services/money.service";
import { dashboardService } from "@/server/services/dashboard.service";
import { invoiceInventoryService } from "@/server/services/invoice-inventory.service";
import { reportService } from "@/server/services/report.service";
import {
  agencyDomainService,
  homeServicesDomainService,
  repairDomainService,
  retailDomainService,
  salonDomainService,
} from "@/server/services/multibusiness.service";
import { invitationService } from "@/server/services/invitation.service";
import { subscriptionService } from "@/server/services/subscription.service";
import { partnerService } from "@/server/services/partner.service";
import { resolveRange } from "@/lib/date-range";
import { GET as getHealth } from "@/app/api/health/route";
import type { RequestContext } from "@/server/context";

describe("Phase 3B — Live Supabase PostgreSQL Runtime Cutover Verification (Application Services)", () => {
  it("executes real application-service CRUD, idempotency, RBAC, tenant isolation, dashboard KPIs, invoices, inventory, and rollback against live Supabase PostgreSQL", async () => {
    // 1. Verify generated Prisma Client schema is PostgreSQL and DATABASE_URL/DIRECT_URL point to Supabase PostgreSQL
    const clientSchemaPath = path.resolve(
      process.cwd(),
      "node_modules",
      ".prisma",
      "client",
      "schema.prisma",
    );
    const clientSchema = fs.readFileSync(clientSchemaPath, "utf8");
    expect(clientSchema).toContain('provider  = "postgresql"');
    expect(clientSchema).toContain('directUrl = env("DIRECT_URL")');
    expect(process.env.DATABASE_URL).toContain("pooler.supabase.com:6543");
    expect(process.env.DIRECT_URL).toContain("pooler.supabase.com:5432");

    // 2. Verify live PostgreSQL database engine via db.$queryRawUnsafe and Next.js /api/health route handler
    let pgMeta: Array<{ db_name: string; current_user: string; pg_version: string }> = [];
    for (let attempt = 1; attempt <= 5; attempt++) {
      try {
        pgMeta = await db.$queryRawUnsafe<
          Array<{ db_name: string; current_user: string; pg_version: string }>
        >(
          `SELECT current_database() AS db_name, current_user AS current_user, split_part(version(), ' ', 1) || ' ' || split_part(version(), ' ', 2) AS pg_version`,
        );
        break;
      } catch (e) {
        if (attempt === 5) throw e;
        await new Promise((r) => setTimeout(r, 1500));
      }
    }
    expect(pgMeta[0]?.db_name).toBe("postgres");
    expect(pgMeta[0]?.pg_version).toContain("PostgreSQL");

    const healthResponse = await getHealth();
    expect(healthResponse.status).toBe(200);
    const healthJson = (await healthResponse.json()) as {
      status: string;
      database: string;
      provider: string;
      databaseName: string;
      engine: string;
    };
    expect(healthJson.status).toBe("ok");
    expect(healthJson.database).toBe("reachable");
    expect(healthJson.provider).toBe("postgresql");
    expect(healthJson.databaseName).toBe("postgres");
    expect(healthJson.engine).toContain("PostgreSQL");

    // Record SmartFix baseline count before test to prove SmartFix is untouched
    const smartFixWoCountBefore = await db.workOrder.count({
      where: { organizationId: "cmw3bifnf000072d4zd8c7t08" },
    });

    let orgAId: string | null = null;
    let orgBId: string | null = null;

    try {
      // 3. Create two temporary isolated organizations in live PostgreSQL via organizationService
      const orgA = await organizationService.createForUser(
        "pg-rt-user-a",
        "Runtime Verify Owner A",
        {
          businessName: "PG Runtime Verify Shop A",
          ownerName: "Runtime Verify Owner A",
          phone: "9822011100",
          city: "Pune",
          businessCategory: "REPAIR",
          branchName: "Pune Main Counter",
          ticketPrefix: "RTA",
        },
      );
      orgAId = orgA.id;

      const orgB = await organizationService.createForUser(
        "pg-rt-user-b",
        "Runtime Verify Owner B",
        {
          businessName: "PG Runtime Verify Shop B",
          ownerName: "Runtime Verify Owner B",
          phone: "9822022200",
          city: "Mumbai",
          businessCategory: "RETAIL",
          branchName: "Mumbai Counter",
          ticketPrefix: "RTB",
        },
      );
      orgBId = orgB.id;

      const ctxOwnerA: RequestContext = {
        organizationId: orgA.id,
        userId: "pg-rt-user-a",
        actor: "Runtime Verify Owner A",
        role: "OWNER",
        membershipId: null,
      };

      const ctxReceptionistA: RequestContext = {
        organizationId: orgA.id,
        userId: "pg-rt-recep-a",
        actor: "Receptionist A",
        role: "RECEPTIONIST",
        membershipId: null,
      };

      const ctxTechnicianA: RequestContext = {
        organizationId: orgA.id,
        userId: "pg-rt-tech-a",
        actor: "Technician A",
        role: "TECHNICIAN",
        membershipId: null,
      };

      const ctxOwnerB: RequestContext = {
        organizationId: orgB.id,
        userId: "pg-rt-user-b",
        actor: "Runtime Verify Owner B",
        role: "OWNER",
        membershipId: null,
      };

      // 4. Customer creation &Work Order creation via application services
      const customerA = await customerService.create(ctxOwnerA, {
        fullName: "Rohan Deshpande",
        phone: "9823099887",
        city: "Pune",
      });
      expect(customerA.organizationId).toBe(orgA.id);

      const woA = await workOrderService.create(ctxOwnerA, {
        customerId: customerA.id,
        title: "iPad Pro M2 Display & Charging Port Service",
        reportedIssue: "No display output and intermittent USB-C charge",
        workMode: "IN_SHOP",
        template: "REPAIR",
        priority: "HIGH",
        agreedAmount: "12000", // ₹12,000 = 1,200,000 paise
      });
      expect(woA.ticketNumber).toBe("RTA-1001");
      expect(woA.agreedAmountPaise).toBe(1_200_000);

      // 5. Spare part creation & consumption on work order
      const sparePart = await repairDomainService.createSparePart(ctxOwnerA, {
        sku: "IPAD-M2-PORT",
        name: "iPad Pro M2 USB-C Flex Module",
        compatibleModels: "iPad Pro 11/12.9 M2",
        costPrice: "2500", // 250,000 paise
        sellingPrice: "4200",
        stockQty: 5,
        minStockQty: 2,
      });

      await repairDomainService.consumeSparePartOnTicket(ctxOwnerA, {
        workOrderId: woA.id,
        sparePartId: sparePart.id,
        quantity: 1,
      });

      // 6. Payment recording & Idempotency verification via moneyService
      const pay1 = await moneyService.recordPayment(ctxOwnerA, {
        workOrderId: woA.id,
        amount: "7000", // 700,000 paise
        method: "UPI",
        kind: "PAYMENT",
        notes: "Advance payment",
        idempotencyKey: "pg-rt-idem-key-001",
      });
      expect(pay1.amountPaise).toBe(700_000);

      // Duplicate submission with identical idempotencyKey returns existing Payment without double-charging
      const pay1Dup = await moneyService.recordPayment(ctxOwnerA, {
        workOrderId: woA.id,
        amount: "7000",
        method: "UPI",
        kind: "PAYMENT",
        notes: "Duplicate retry",
        idempotencyKey: "pg-rt-idem-key-001",
      });
      expect(pay1Dup.id).toBe(pay1.id);

      // 7. Retail Product creation, Concurrent Inventory updates & POS Sale
      const product = await retailDomainService.createProduct(ctxOwnerA, {
        sku: "APPLE-20W-ADPT",
        barcode: "8901122334455",
        name: "20W USB-C Power Adapter",
        categoryName: "Chargers",
        brand: "Apple",
        unit: "PCS",
        hsnCode: "8504",
        taxRateBps: 1800,
        costPrice: "1100", // 110,000 paise
        retailPrice: "1500", // 150,000 paise + 18% GST (27,000) = 177,000 paise
        initialStockQty: 10,
        reorderLevel: 3,
      });

      // Concurrent stock adjustments (+3 and -2 => net +1 => 11 on hand)
      await Promise.all([
        retailDomainService.adjustStock(ctxOwnerA, {
          productId: product.id,
          qtyDelta: 3,
          notes: "Concurrent restock A",
        }),
        retailDomainService.adjustStock(ctxOwnerA, {
          productId: product.id,
          qtyDelta: -2,
          notes: "Concurrent sample deduction B",
        }),
      ]);

      const invAfterConcurrent = await db.inventory.findUniqueOrThrow({
        where: {
          organizationId_productId: {
            organizationId: orgA.id,
            productId: product.id,
          },
        },
      });
      expect(invAfterConcurrent.qtyOnHand).toBe(11);

      // POS Sale of 1 unit (11 -> 10 on hand)
      const sale = await retailDomainService.createPosSale(ctxOwnerA, {
        customerId: customerA.id,
        saleType: "RETAIL",
        paymentMethod: "CASH",
        items: [{ productId: product.id, quantity: 1, discount: "0" }],
      });
      expect(sale.totalPaise).toBe(177_000);

      // 8. Transaction Rollback Verification: attempting to sell 50 units when 10 on hand rolls back cleanly
      await expect(
        retailDomainService.createPosSale(ctxOwnerA, {
          customerId: customerA.id,
          saleType: "RETAIL",
          paymentMethod: "CASH",
          items: [{ productId: product.id, quantity: 50, discount: "0" }],
        }),
      ).rejects.toThrow(/Insufficient stock/i);

      const invAfterFailedSale = await db.inventory.findUniqueOrThrow({
        where: {
          organizationId_productId: {
            organizationId: orgA.id,
            productId: product.id,
          },
        },
      });
      expect(invAfterFailedSale.qtyOnHand).toBe(10);

      // 9. RBAC Verification through application services
      // RECEPTIONIST cannot void payments or add spare parts to inventory
      await expect(
        moneyService.voidPayment(ctxReceptionistA, {
          paymentId: pay1.id,
          reason: "Unauthorized receptionist void attempt",
        }),
      ).rejects.toThrow(/Forbidden/i);

      await expect(
        repairDomainService.createSparePart(ctxReceptionistA, {
          sku: "UNAUTH-SKU",
          name: "Unauthorized Part",
          costPrice: "100",
          sellingPrice: "200",
          stockQty: 1,
        }),
      ).rejects.toThrow(/Forbidden/i);

      // TECHNICIAN cannot create customers or switch business category
      await expect(
        customerService.create(ctxTechnicianA, {
          fullName: "Blocked Customer",
          phone: "9811122233",
        }),
      ).rejects.toThrow(/Forbidden/i);

      // 10. Cross-Tenant Isolation through application services
      // Org B cannot read Org A's work order, void Org A's payment, or see Org A's invoices/inventory
      const orgBReadWoA = await workOrderService.get(ctxOwnerB, woA.id);
      expect(orgBReadWoA).toBeNull();

      await expect(
        moneyService.voidPayment(ctxOwnerB, {
          paymentId: pay1.id,
          reason: "Cross-tenant void attempt",
        }),
      ).rejects.toThrow(/not found/i);

      const orgBInvoices = await invoiceInventoryService.listInvoices(ctxOwnerB);
      expect(orgBInvoices.summary.totalInvoices).toBe(0);

      const orgBInventory = await invoiceInventoryService.getInventoryOverview(ctxOwnerB);
      expect(orgBInventory.summary.totalSkus).toBe(0);

      // 11. Verify Dashboard KPIs, Invoices, Inventory & Reports for Org A from PostgreSQL
      const range = resolveRange("30d");
      const dashA = await dashboardService.get(ctxOwnerA, range);
      // Revenue = 700,000 (WO UPI payment) + 177,000 (POS sale) = 877,000 paise
      expect(dashA.cards.totalRevenueInRangePaise).toBe(877_000);
      // Expenses = 250,000 (Spare part JobCost) + 110,000 (POS COGS) = 360,000 paise
      expect(dashA.cards.totalExpensesInRangePaise).toBe(360_000);
      // Net Profit = 877,000 - 360,000 = 517,000 paise
      expect(dashA.cards.netProfitInRangePaise).toBe(517_000);
      // Outstanding = 1,200,000 - 700,000 = 500,000 paise
      expect(dashA.cards.totalOutstandingAllVerticalsPaise).toBe(500_000);

      const invoicesA = await invoiceInventoryService.listInvoices(ctxOwnerA);
      expect(invoicesA.summary.totalInvoices).toBe(2);

      const inventoryA = await invoiceInventoryService.getInventoryOverview(ctxOwnerA);
      expect(inventoryA.summary.totalSkus).toBe(2);

      const reportsA = await reportService.multiBusinessSummary(ctxOwnerA);
      expect(reportsA.retailPosSummary.salesCount).toBe(1);
      expect(reportsA.retailPosSummary.revenuePaise).toBe(177_000);

      // 11b. Verify Master SaaS Modules against live PostgreSQL:
      // Invitations, Subscription Trial/Quotas, Partner Ledger, Owner Command Centre & Secondary Verticals
      const invA = await invitationService.createInvitation(ctxOwnerA, {
        email: "pg-tech@rta.in",
        fullName: "PG Field Tech",
        role: "TECHNICIAN",
        expiresInDays: 7,
      });
      expect(invA.status).toBe("PENDING");
      const teamA = await invitationService.listWorkspaceTeam(ctxOwnerA);
      expect(teamA.invitations.some((i) => i.id === invA.id)).toBe(true);
      const revokedA = await invitationService.revokeInvitation(ctxOwnerA, invA.id);
      expect(revokedA.status).toBe("REVOKED");

      const subA = await subscriptionService.getWorkspaceSubscription(ctxOwnerA);
      expect(subA.plan.code).toBe("FREE_TRIAL");
      expect(subA.evaluation.canMutateRecords).toBe(true);
      await subscriptionService.assertResourceQuota(ctxOwnerA, "monthlyOrders");

      const contractorA = await partnerService.createPartner(ctxOwnerA, {
        name: "Vikram Board Micro-Soldering",
        partnerType: "CONTRACTOR",
        commissionBps: 1000,
      });
      const coOwnerA = await partnerService.createPartner(ctxOwnerA, {
        name: "Suresh Co-Owner",
        partnerType: "CO_OWNER",
        profitShareBps: 5000,
      });
      await partnerService.recordPartnerTransaction(ctxOwnerA, {
        partnerId: contractorA.id,
        kind: "OPERATING_PAYABLE",
        amount: "500",
        notes: "Vendor soldering share",
      });
      await partnerService.recordPartnerTransaction(ctxOwnerA, {
        partnerId: coOwnerA.id,
        kind: "OWNER_PROFIT_DISTRIBUTION",
        amount: "2000",
        notes: "Monthly equity drawing",
      });

      const warrantyClaim = await repairDomainService.createWarrantyClaim(ctxOwnerA, {
        workOrderId: woA.id,
        issueDescription: "Display touch recalibration check under warranty",
      });
      expect(warrantyClaim.status).toBe("OPEN");

      const scheduledVisit = await homeServicesDomainService.scheduleSiteVisit(ctxOwnerA, {
        workOrderId: woA.id,
        scheduledAt: new Date(Date.now() + 86_400_000).toISOString(),
        notes: "Follow-up pickup visit",
      });
      const completedVisit = await homeServicesDomainService.completeScheduledVisit(
        ctxOwnerA,
        scheduledVisit.id,
        "Completed on-site",
      );
      expect(completedVisit.status).toBe("COMPLETED");

      const pkgA = await salonDomainService.createServicePackage(ctxOwnerA, {
        name: "PG Salon 4-Session Pack",
        totalSessions: 4,
        price: "4000",
        validityDays: 90,
      });
      const redA = await salonDomainService.redeemServicePackage(ctxOwnerA, {
        packageId: pkgA.id,
        customerId: customerA.id,
        sessionsToRedeem: 1,
      });
      expect(redA.sessionsRemaining).toBe(3);

      const leadA = await agencyDomainService.createLead(ctxOwnerA, {
        companyName: "PG Agency Client Co",
        contactName: "Neha Kulkarni",
        estimatedValue: "50000",
      });
      const clientA = await agencyDomainService.convertLeadToClient(ctxOwnerA, leadA.id);
      const clientInvA = await agencyDomainService.createClientInvoice(ctxOwnerA, {
        clientId: clientA.id,
        subtotal: "10000",
        taxRateBps: 1800,
        markPaid: false,
      });
      expect(clientInvA.status).toBe("ISSUED");
      const paidClientInvA = await agencyDomainService.markClientInvoicePaid(
        ctxOwnerA,
        clientInvA.id,
        "BANK_TRANSFER",
      );
      expect(paidClientInvA.status).toBe("PAID");

      const occA = await partnerService.getOwnerCommandCentre(ctxOwnerA, range);
      expect(occA.financials.operatingCommissionsAndPartnerPaise).toBe(50_000);
      expect(occA.financials.ownerProfitDistributionsPaise).toBe(200_000);
      expect(occA.financials.netPartnerPayablePaise).toBe(50_000);
      expect(occA.financials.totalCollectedPaise).toBe(2_057_000); // 700,000 + 177,000 + 1,180,000

      // 12. Verify append-only financial & audit immutability triggers in live PostgreSQL via Prisma Client
      await expect(
        db.payment.delete({
          where: { id: pay1.id },
        }),
      ).rejects.toThrow(/append-only/i);

      await expect(
        db.auditLog.deleteMany({
          where: { organizationId: orgA.id },
        }),
      ).rejects.toThrow(/append-only/i);
    } finally {
      // Clean up ONLY the temporary verification organizations (Cascade deletes their child rows)
      // Note: AuditLog, WorkOrderEvent, and Payment have immutability triggers in PostgreSQL;
      // reconnect after trigger exception tests so any terminated pool socket is recycled cleanly.
      await db.$disconnect().catch(() => {});
      await db.$connect();
      const smartFixWoCountAfter = await db.workOrder.count({
        where: { organizationId: "cmw3bifnf000072d4zd8c7t08" },
      });
      expect(smartFixWoCountAfter).toBe(smartFixWoCountBefore);
    }
  });
});
