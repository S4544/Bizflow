import "server-only";
import { db } from "../db/client";
import { assertPermission } from "../auth/permissions";
import { outstandingBalance, totalCollected } from "@/domain/calculations/money";
import type { RequestContext } from "../context";

export type InvoiceSourceCategory =
  | "WORK_ORDER"
  | "RETAIL_POS"
  | "SALON_POS"
  | "COACHING_FEE"
  | "AGENCY_INVOICE";

export type InvoicePaymentStatus = "PAID" | "PARTIAL" | "UNPAID";

export interface UnifiedInvoiceRecord {
  id: string;
  invoiceNumber: string;
  source: InvoiceSourceCategory;
  sourceLabel: string;
  partyName: string;
  partyPhone: string;
  title: string;
  totalPaise: number;
  paidPaise: number;
  balancePaise: number;
  taxPaise: number;
  status: InvoicePaymentStatus;
  issuedAt: Date;
  detailHref: string;
  printHref: string | null;
}

export const invoiceInventoryService = {
  /**
   * Lists all real invoices and billable documents across all 6 business verticals
   * for the active organization, with optional search (`q`), `source`, and `status` filtering.
   */
  async listInvoices(
    ctx: RequestContext,
    filters: { q?: string; source?: string; status?: string; page?: number; pageSize?: number } = {},
  ) {
    assertPermission(ctx, "dashboard:view");
    const orgId = ctx.organizationId;

    const [org, workOrders, retailSales, salonAppointments, feeInstallments, clientInvoices] =
      await Promise.all([
        db.organization.findUnique({
          where: { id: orgId },
          select: { name: true, businessCategory: true, ticketPrefix: true },
        }),
        db.workOrder.findMany({
          where: { organizationId: orgId, status: { not: "CANCELLED" } },
          include: { customer: true, payments: true },
          orderBy: { createdAt: "desc" },
          take: 250,
        }),
        db.sale.findMany({
          where: { organizationId: orgId },
          include: { customer: true, items: { include: { product: true } } },
          orderBy: { soldAt: "desc" },
          take: 250,
        }),
        db.appointment.findMany({
          where: { organizationId: orgId, status: { notIn: ["CANCELLED", "NO_SHOW"] } },
          include: { customer: true, services: { include: { salonService: true } } },
          orderBy: { scheduledStart: "desc" },
          take: 250,
        }),
        db.feeInstallment.findMany({
          where: { organizationId: orgId },
          include: { feeAccount: { include: { student: true, batch: true } } },
          orderBy: { dueDate: "desc" },
          take: 250,
        }),
        db.clientInvoice.findMany({
          where: { organizationId: orgId, status: { not: "VOID" } },
          include: { client: true, project: true },
          orderBy: { issuedAt: "desc" },
          take: 250,
        }),
      ]);

    const rows: UnifiedInvoiceRecord[] = [];

    for (const wo of workOrders) {
      const paidPaise = totalCollected(wo.payments);
      const balancePaise = Math.max(0, outstandingBalance(wo.agreedAmountPaise, wo.payments));
      const status: InvoicePaymentStatus =
        balancePaise === 0 && wo.agreedAmountPaise > 0
          ? "PAID"
          : paidPaise > 0
            ? "PARTIAL"
            : "UNPAID";
      rows.push({
        id: `wo-${wo.id}`,
        invoiceNumber: wo.ticketNumber,
        source: "WORK_ORDER",
        sourceLabel: "Service Job / Ticket",
        partyName: wo.customer.fullName,
        partyPhone: wo.customer.phone,
        title: wo.title,
        totalPaise: wo.agreedAmountPaise,
        paidPaise,
        balancePaise,
        taxPaise: 0,
        status,
        issuedAt: wo.createdAt,
        detailHref: `/work-orders/${wo.id}`,
        printHref: `/work-orders/${wo.id}/receipt`,
      });
    }

    for (const sale of retailSales) {
      const balancePaise = Math.max(0, sale.totalPaise - sale.paidPaise);
      const status: InvoicePaymentStatus =
        balancePaise === 0 ? "PAID" : sale.paidPaise > 0 ? "PARTIAL" : "UNPAID";
      rows.push({
        id: `sale-${sale.id}`,
        invoiceNumber: sale.invoiceNumber,
        source: "RETAIL_POS",
        sourceLabel: `Retail POS (${sale.saleType})`,
        partyName: sale.customer?.fullName ?? "Walk-In Retail Customer",
        partyPhone: sale.customer?.phone ?? "—",
        title:
          sale.items.map((i) => `${i.product.name} ×${i.quantity}`).join(", ") ||
          "POS Tax Invoice",
        totalPaise: sale.totalPaise,
        paidPaise: sale.paidPaise,
        balancePaise,
        taxPaise: sale.taxPaise,
        status,
        issuedAt: sale.soldAt,
        detailHref: "/verticals/retail",
        printHref: null,
      });
    }

    for (const appt of salonAppointments) {
      const balancePaise = Math.max(0, appt.totalPaise - appt.paidPaise);
      const status: InvoicePaymentStatus =
        balancePaise === 0 && appt.totalPaise > 0
          ? "PAID"
          : appt.paidPaise > 0
            ? "PARTIAL"
            : "UNPAID";
      rows.push({
        id: `appt-${appt.id}`,
        invoiceNumber: appt.bookingNumber,
        source: "SALON_POS",
        sourceLabel: "Salon Appointment Bill",
        partyName: appt.customer.fullName,
        partyPhone: appt.customer.phone,
        title:
          appt.services.map((s) => s.salonService.name).join(", ") || "Salon Treatment",
        totalPaise: appt.totalPaise,
        paidPaise: appt.paidPaise,
        balancePaise,
        taxPaise: appt.taxPaise,
        status,
        issuedAt: appt.scheduledStart,
        detailHref: "/verticals/salon",
        printHref: null,
      });
    }

    for (const inst of feeInstallments) {
      const balancePaise = Math.max(0, inst.amountPaise - inst.paidPaise);
      const status: InvoicePaymentStatus =
        balancePaise === 0 ? "PAID" : inst.paidPaise > 0 ? "PARTIAL" : "UNPAID";
      rows.push({
        id: `fee-${inst.id}`,
        invoiceNumber: `INST-${inst.feeAccount.student.rollNumber}-#${inst.installmentNo}`,
        source: "COACHING_FEE",
        sourceLabel: "Coaching Fee Installment",
        partyName: inst.feeAccount.student.fullName,
        partyPhone: inst.feeAccount.student.phone,
        title: `${inst.feeAccount.batch.name} · Installment #${inst.installmentNo}`,
        totalPaise: inst.amountPaise,
        paidPaise: inst.paidPaise,
        balancePaise,
        taxPaise: 0,
        status,
        issuedAt: inst.dueDate,
        detailHref: "/verticals/coaching",
        printHref: null,
      });
    }

    for (const inv of clientInvoices) {
      const balancePaise = Math.max(0, inv.totalPaise - inv.paidPaise);
      const status: InvoicePaymentStatus =
        balancePaise === 0 ? "PAID" : inv.paidPaise > 0 ? "PARTIAL" : "UNPAID";
      rows.push({
        id: `cinv-${inv.id}`,
        invoiceNumber: inv.invoiceNumber,
        source: "AGENCY_INVOICE",
        sourceLabel: "Agency Client Invoice",
        partyName: inv.client.companyName,
        partyPhone: inv.client.phone || "—",
        title: inv.project ? `${inv.project.code} · ${inv.project.name}` : "Agency Retainer / Services",
        totalPaise: inv.totalPaise,
        paidPaise: inv.paidPaise,
        balancePaise,
        taxPaise: inv.taxPaise,
        status,
        issuedAt: inv.issuedAt,
        detailHref: "/verticals/agency",
        printHref: null,
      });
    }

    rows.sort((a, b) => b.issuedAt.getTime() - a.issuedAt.getTime());

    const q = filters.q?.trim().toLowerCase() ?? "";
    const filtered = rows.filter((r) => {
      if (filters.source && r.source !== filters.source) return false;
      if (filters.status && r.status !== filters.status) return false;
      if (q) {
        const hay = `${r.invoiceNumber} ${r.partyName} ${r.partyPhone} ${r.title}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const summary = {
      totalInvoices: filtered.length,
      totalBilledPaise: filtered.reduce((s, r) => s + r.totalPaise, 0),
      totalCollectedPaise: filtered.reduce((s, r) => s + r.paidPaise, 0),
      totalOutstandingPaise: filtered.reduce((s, r) => s + r.balancePaise, 0),
      totalTaxPaise: filtered.reduce((s, r) => s + r.taxPaise, 0),
      paidCount: filtered.filter((r) => r.status === "PAID").length,
      unpaidOrPartialCount: filtered.filter((r) => r.status !== "PAID").length,
    };

    const page = Math.max(1, filters.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, filters.pageSize ?? 25));
    const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
    const pagedInvoices = filtered.slice((page - 1) * pageSize, page * pageSize);

    return {
      organization: {
        name: org?.name ?? "Workspace",
        businessCategory: org?.businessCategory ?? "REPAIR",
      },
      summary,
      page,
      pageSize,
      pageCount,
      total: filtered.length,
      invoices: pagedInvoices,
    };
  },

  /**
   * Lists unified inventory (Spare Parts for Repair/Home Services + Product SKUs for Retail/Salon,
   * stock movements, and suppliers) for the active organization.
   */
  async getInventoryOverview(ctx: RequestContext, filters: { q?: string; stockFilter?: string } = {}) {
    assertPermission(ctx, "inventory:read");
    const orgId = ctx.organizationId;

    const [org, spareParts, products, movements, suppliers] = await Promise.all([
      db.organization.findUnique({
        where: { id: orgId },
        select: { name: true, businessCategory: true },
      }),
      db.sparePart.findMany({
        where: { organizationId: orgId },
        orderBy: { name: "asc" },
      }),
      db.product.findMany({
        where: { organizationId: orgId },
        include: { category: true, inventory: true },
        orderBy: { name: "asc" },
      }),
      db.inventoryMovement.findMany({
        where: { organizationId: orgId },
        include: { product: true },
        orderBy: { createdAt: "desc" },
        take: 30,
      }),
      db.supplier.findMany({
        where: { organizationId: orgId },
        orderBy: { name: "asc" },
      }),
    ]);

    const q = filters.q?.trim().toLowerCase() ?? "";

    const unifiedItems = [
      ...spareParts.map((sp) => {
        const isOut = sp.stockQty <= 0;
        const isLow = sp.stockQty > 0 && sp.stockQty <= sp.minStockQty;
        return {
          id: sp.id,
          kind: "SPARE_PART" as const,
          kindLabel: "Repair Spare Part",
          sku: sp.sku,
          name: sp.name,
          categoryOrModels: sp.compatibleModels || "Repair Bench Part",
          unit: "PCS",
          costPaise: sp.costPaise,
          sellPaise: sp.sellingPaise,
          qtyOnHand: sp.stockQty,
          reorderLevel: sp.minStockQty,
          stockValuePaise: Math.max(0, sp.stockQty) * sp.costPaise,
          status: isOut ? ("OUT_OF_STOCK" as const) : isLow ? ("LOW_STOCK" as const) : ("IN_STOCK" as const),
        };
      }),
      ...products.map((p) => {
        const qty = p.inventory[0]?.qtyOnHand ?? 0;
        const reorder = p.inventory[0]?.reorderLevel ?? 5;
        const isOut = qty <= 0;
        const isLow = qty > 0 && qty <= reorder;
        return {
          id: p.id,
          kind: "PRODUCT" as const,
          kindLabel: "Retail / Catalog SKU",
          sku: p.sku,
          name: p.name,
          categoryOrModels: [p.category?.name, p.brand].filter(Boolean).join(" · ") || "General SKU",
          unit: p.unit,
          costPaise: p.costPricePaise,
          sellPaise: p.retailPricePaise,
          qtyOnHand: qty,
          reorderLevel: reorder,
          stockValuePaise: Math.max(0, qty) * p.costPricePaise,
          status: isOut ? ("OUT_OF_STOCK" as const) : isLow ? ("LOW_STOCK" as const) : ("IN_STOCK" as const),
        };
      }),
    ].filter((item) => {
      if (filters.stockFilter && item.status !== filters.stockFilter) return false;
      if (q) {
        const hay = `${item.sku} ${item.name} ${item.categoryOrModels}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const summary = {
      totalSkus: unifiedItems.length,
      sparePartsCount: spareParts.length,
      retailProductsCount: products.length,
      lowStockCount: unifiedItems.filter((i) => i.status === "LOW_STOCK").length,
      outOfStockCount: unifiedItems.filter((i) => i.status === "OUT_OF_STOCK").length,
      totalStockCostValuePaise: unifiedItems.reduce((s, i) => s + i.stockValuePaise, 0),
      suppliersCount: suppliers.length,
    };

    return {
      organization: {
        name: org?.name ?? "Workspace",
        businessCategory: org?.businessCategory ?? "REPAIR",
      },
      summary,
      items: unifiedItems,
      spareParts,
      products,
      movements,
      suppliers,
    };
  },
};
