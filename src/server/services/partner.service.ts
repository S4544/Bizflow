import "server-only";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { db } from "../db/client";
import { AppError } from "@/lib/errors";
import { assertPermission } from "../auth/permissions";
import { appendAudit } from "../repositories/events.repository";
import { normalizePhone } from "@/domain/validations/phone";
import { formatINR, rupeesToPaise } from "@/domain/calculations/money";
import { subscriptionService } from "./subscription.service";
import { dashboardService } from "./dashboard.service";
import { resolveRange, type DateRange } from "@/lib/date-range";
import type { RequestContext } from "../context";

export const PARTNER_LEDGER_MODULE_KEY = "partner_ledger";

export const PARTNER_TYPES = [
  "SUPPLIER",
  "CONTRACTOR",
  "FREELANCER",
  "REFERRAL_AGENT",
  "BUSINESS_PARTNER",
  "CO_OWNER",
] as const;

export type PartnerType = (typeof PARTNER_TYPES)[number];

export const PARTNER_TX_KINDS = [
  "OPERATING_PAYABLE", // Contractor/freelancer/referral commission payable (Operating Expense)
  "PARTNER_SETTLEMENT", // Cash/bank payout settling an operating payable (Reduces payable; NOT double-counted as expense)
  "OWNER_PROFIT_DISTRIBUTION", // Co-owner profit distribution / drawing (Equity distribution; NEVER counted as operating expense)
] as const;

export type PartnerTxKind = (typeof PARTNER_TX_KINDS)[number];

export interface StoredPartnerProfile {
  id: string;
  name: string;
  partnerType: PartnerType;
  phone: string;
  email: string;
  commissionBps: number;
  profitShareBps: number;
  notes: string;
  active: boolean;
  createdAt: string;
}

export interface StoredPartnerTransaction {
  id: string;
  partnerId: string;
  partnerName: string;
  partnerType: PartnerType;
  kind: PartnerTxKind;
  amountPaise: number;
  method: string;
  reference: string;
  notes: string;
  recordedBy: string;
  recordedAt: string;
}

interface StoredPartnerLedgerState {
  partners: StoredPartnerProfile[];
  transactions: StoredPartnerTransaction[];
}

const createPartnerSchema = z.object({
  name: z.string().trim().min(2, "Enter the partner or contractor name.").max(120),
  partnerType: z.enum(PARTNER_TYPES),
  phone: z.string().trim().optional().default(""),
  email: z.string().trim().optional().default(""),
  commissionBps: z.coerce.number().int().min(0).max(10_000).default(0),
  profitShareBps: z.coerce.number().int().min(0).max(10_000).default(0),
  notes: z.string().trim().max(300).optional().default(""),
});

const recordPartnerTxSchema = z.object({
  partnerId: z.string().trim().min(2, "Select a partner."),
  kind: z.enum(PARTNER_TX_KINDS),
  amount: z.union([z.string(), z.number()]).transform((v, ctx) => {
    try {
      const p = rupeesToPaise(v);
      if (p === null || p <= 0) throw new Error("Amount must be greater than zero.");
      return p;
    } catch (e) {
      ctx.addIssue({
        code: "custom",
        message: e instanceof Error ? e.message : "Invalid rupee amount.",
      });
      return z.NEVER;
    }
  }),
  method: z.string().trim().default("BANK_TRANSFER"),
  reference: z.string().trim().max(80).optional().default(""),
  notes: z.string().trim().max(300).optional().default(""),
});

function parsePartnerLedger(configJson: string | undefined): StoredPartnerLedgerState {
  if (!configJson) return { partners: [], transactions: [] };
  try {
    const parsed = JSON.parse(configJson) as Partial<StoredPartnerLedgerState>;
    return {
      partners: Array.isArray(parsed.partners) ? parsed.partners : [],
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
    };
  } catch {
    return { partners: [], transactions: [] };
  }
}

async function loadPartnerLedger(organizationId: string): Promise<StoredPartnerLedgerState> {
  const mod = await db.organizationModule.findUnique({
    where: {
      organizationId_moduleKey: {
        organizationId,
        moduleKey: PARTNER_LEDGER_MODULE_KEY,
      },
    },
  });
  return parsePartnerLedger(mod?.configJson);
}

async function savePartnerLedger(
  organizationId: string,
  state: StoredPartnerLedgerState,
): Promise<void> {
  const payload = JSON.stringify(state);
  await db.organizationModule.upsert({
    where: {
      organizationId_moduleKey: {
        organizationId,
        moduleKey: PARTNER_LEDGER_MODULE_KEY,
      },
    },
    update: { configJson: payload, enabled: true },
    create: {
      organizationId,
      moduleKey: PARTNER_LEDGER_MODULE_KEY,
      enabled: true,
      configJson: payload,
    },
  });
}

export const partnerService = {
  async createPartner(ctx: RequestContext, raw: unknown, now = new Date()) {
    assertPermission(ctx, "settings:manage");
    const input = createPartnerSchema.parse(raw);
    const ledger = await loadPartnerLedger(ctx.organizationId);

    const created: StoredPartnerProfile = {
      id: `prt_${randomBytes(6).toString("hex")}`,
      name: input.name,
      partnerType: input.partnerType,
      phone: input.phone ? normalizePhone(input.phone) : "",
      email: input.email,
      commissionBps: input.commissionBps,
      profitShareBps: input.profitShareBps,
      notes: input.notes,
      active: true,
      createdAt: now.toISOString(),
    };

    const nextState: StoredPartnerLedgerState = {
      ...ledger,
      partners: [created, ...ledger.partners],
    };
    await savePartnerLedger(ctx.organizationId, nextState);

    await appendAudit(db, {
      organizationId: ctx.organizationId,
      action: "PARTNER_CREATED",
      entityType: "OrganizationModule",
      entityId: created.id,
      actor: ctx.actor,
      detail: `${created.name} (${created.partnerType})`,
    });

    return created;
  },

  async recordPartnerTransaction(ctx: RequestContext, raw: unknown, now = new Date()) {
    assertPermission(ctx, "money:settle_cash");
    const input = recordPartnerTxSchema.parse(raw);
    const ledger = await loadPartnerLedger(ctx.organizationId);
    const partner = ledger.partners.find((p) => p.id === input.partnerId);
    if (!partner) throw new AppError("Partner profile not found.", "NOT_FOUND");

    if (
      input.kind === "OWNER_PROFIT_DISTRIBUTION" &&
      partner.partnerType !== "CO_OWNER" &&
      partner.partnerType !== "BUSINESS_PARTNER"
    ) {
      throw new AppError(
        "Owner profit distributions can only be recorded for Co-Owners or Business Partners.",
        "VALIDATION",
      );
    }

    const txRecord: StoredPartnerTransaction = {
      id: `ptx_${randomBytes(6).toString("hex")}`,
      partnerId: partner.id,
      partnerName: partner.name,
      partnerType: partner.partnerType,
      kind: input.kind,
      amountPaise: input.amount,
      method: input.method,
      reference: input.reference || `PTX-${1001 + ledger.transactions.length}`,
      notes: input.notes,
      recordedBy: ctx.actor,
      recordedAt: now.toISOString(),
    };

    const nextState: StoredPartnerLedgerState = {
      ...ledger,
      transactions: [txRecord, ...ledger.transactions],
    };
    await savePartnerLedger(ctx.organizationId, nextState);

    await appendAudit(db, {
      organizationId: ctx.organizationId,
      action: "PARTNER_TRANSACTION_RECORDED",
      entityType: "OrganizationModule",
      entityId: txRecord.id,
      actor: ctx.actor,
      detail: `${txRecord.kind} · ${partner.name} · ${formatINR(txRecord.amountPaise)}`,
    });

    return txRecord;
  },

  async getOverview(ctx: RequestContext) {
    assertPermission(ctx, "reports:view");
    const orgId = ctx.organizationId;

    const [ledger, suppliers, purchaseOrders, stylistCommissions] = await Promise.all([
      loadPartnerLedger(orgId),
      db.supplier.findMany({ where: { organizationId: orgId }, orderBy: { name: "asc" } }),
      db.purchaseOrder.findMany({
        where: { organizationId: orgId },
        include: { supplier: true },
        orderBy: { orderedAt: "desc" },
      }),
      db.commission.findMany({
        where: { organizationId: orgId },
        include: { stylist: true, appointment: true },
      }),
    ]);

    // Calculate per-partner payable & distribution balances without double-counting
    const partnerStatements = ledger.partners.map((p) => {
      const txs = ledger.transactions.filter((t) => t.partnerId === p.id);
      const operatingPayableAccruedPaise = txs
        .filter((t) => t.kind === "OPERATING_PAYABLE")
        .reduce((s, t) => s + t.amountPaise, 0);
      const settledPaise = txs
        .filter((t) => t.kind === "PARTNER_SETTLEMENT")
        .reduce((s, t) => s + t.amountPaise, 0);
      const profitDistributedPaise = txs
        .filter((t) => t.kind === "OWNER_PROFIT_DISTRIBUTION")
        .reduce((s, t) => s + t.amountPaise, 0);
      const netPayablePaise = Math.max(0, operatingPayableAccruedPaise - settledPaise);

      return {
        ...p,
        operatingPayableAccruedPaise,
        settledPaise,
        netPayablePaise,
        profitDistributedPaise,
        txCount: txs.length,
      };
    });

    const totalSupplierPurchasesPaise = purchaseOrders.reduce((s, po) => s + po.totalPaise, 0);
    const totalStylistCommissionsEarnedPaise = stylistCommissions
      .filter((c) => c.status === "EARNED")
      .reduce((s, c) => s + c.commissionPaise, 0);
    const totalStylistCommissionsPaidPaise = stylistCommissions
      .filter((c) => c.status === "PAID")
      .reduce((s, c) => s + c.commissionPaise, 0);

    const totalOperatingPartnerPayablesAccruedPaise = partnerStatements.reduce(
      (s, p) => s + p.operatingPayableAccruedPaise,
      0,
    );
    const totalPartnerSettlementsPaidPaise = partnerStatements.reduce(
      (s, p) => s + p.settledPaise,
      0,
    );
    const totalNetPartnerPayablePaise = partnerStatements.reduce(
      (s, p) => s + p.netPayablePaise,
      0,
    );
    const totalOwnerProfitDistributionsPaise = partnerStatements.reduce(
      (s, p) => s + p.profitDistributedPaise,
      0,
    );

    return {
      summary: {
        partnersCount: ledger.partners.length,
        suppliersCount: suppliers.length,
        totalSupplierPurchasesPaise,
        totalStylistCommissionsEarnedPaise,
        totalStylistCommissionsPaidPaise,
        totalOperatingPartnerPayablesAccruedPaise,
        totalPartnerSettlementsPaidPaise,
        totalNetPartnerPayablePaise,
        totalOwnerProfitDistributionsPaise,
      },
      partnerStatements,
      transactions: ledger.transactions,
      suppliers: suppliers.map((sup) => {
        const supPos = purchaseOrders.filter((po) => po.supplierId === sup.id);
        return {
          id: sup.id,
          name: sup.name,
          phone: sup.phone,
          gstin: sup.gstin,
          poCount: supPos.length,
          totalPurchasedPaise: supPos.reduce((s, x) => s + x.totalPaise, 0),
        };
      }),
    };
  },

  /**
   * BizFlow Owner Command Centre:
   * Aggregates traceable financial KPIs across all 6 business categories, branches, staff,
   * suppliers, partners, and subscription entitlements while strictly distinguishing:
   * - Billed / Earned Revenue
   * - Cash & Digital Payments Collected
   * - Outstanding Receivables
   * - Direct Job Costs & COGS -> Gross Profit
   * - Operating Partner/Commission Expenses -> Operating Profit
   * - Co-Owner Profit Distributions (Equity drawings — never subtracted from Operating Profit)
   */
  async getOwnerCommandCentre(ctx: RequestContext, range?: DateRange) {
    assertPermission(ctx, "reports:view");
    const effectiveRange = range ?? resolveRange("30d");
    const orgId = ctx.organizationId;

    const [
      dash,
      partnerOv,
      subscription,
      branches,
      workOrders,
      retailSales,
      salonAppts,
      coachingFeeAccounts,
      agencyInvoices,
      agencyExpenses,
    ] = await Promise.all([
      dashboardService.get(ctx, effectiveRange),
      partnerService.getOverview(ctx),
      subscriptionService.getWorkspaceSubscription(ctx),
      db.branch.findMany({
        where: { organizationId: orgId },
        include: { accessGrants: true },
        orderBy: [{ isMain: "desc" }, { createdAt: "asc" }],
      }),
      db.workOrder.findMany({
        where: { organizationId: orgId, status: { not: "CANCELLED" } },
      }),
      db.sale.findMany({ where: { organizationId: orgId } }),
      db.appointment.findMany({
        where: { organizationId: orgId, status: { notIn: ["CANCELLED", "NO_SHOW"] } },
      }),
      db.studentFeeAccount.findMany({ where: { organizationId: orgId } }),
      db.clientInvoice.findMany({
        where: { organizationId: orgId, status: { not: "VOID" } },
      }),
      db.projectExpense.findMany({ where: { organizationId: orgId } }),
    ]);

    // 1. Earned / Billed Revenue across all 6 business categories (All-time)
    const repairAndHomeBilledPaise = workOrders.reduce((s, w) => s + w.agreedAmountPaise, 0);
    const retailBilledPaise = retailSales.reduce((s, x) => s + x.totalPaise, 0);
    const salonBilledPaise = salonAppts.reduce((s, a) => s + a.totalPaise, 0);
    const coachingBilledPaise = coachingFeeAccounts.reduce((s, f) => s + f.netFeePaise, 0);
    const agencyBilledPaise = agencyInvoices.reduce((s, i) => s + i.totalPaise, 0);

    const totalEarnedRevenuePaise =
      repairAndHomeBilledPaise +
      retailBilledPaise +
      salonBilledPaise +
      coachingBilledPaise +
      agencyBilledPaise;

    // 2. Collected Payments (Cash + UPI + Card + Bank)
    const totalCollectedPaise = dash.cards.totalRevenueAllTimePaise;

    // 3. Outstanding Receivables
    const totalOutstandingReceivablesPaise = dash.cards.totalOutstandingAllVerticalsPaise;

    // 4. Direct Costs & COGS (JobCosts + Retail COGS + Agency Project Expenses)
    const agencyExpensesPaise = agencyExpenses.reduce((s, e) => s + e.amountPaise, 0);
    const directCostsAndCogsPaise = dash.cards.totalExpensesAllTimePaise + agencyExpensesPaise;

    // 5. Gross Profit = Collected Revenue - Direct Costs & COGS
    const grossProfitPaise = totalCollectedPaise - directCostsAndCogsPaise;

    // 6. Operating Partner & Stylist Commission Expenses (Never includes Owner Profit Distributions)
    const operatingCommissionsAndPartnerPaise =
      partnerOv.summary.totalStylistCommissionsEarnedPaise +
      partnerOv.summary.totalStylistCommissionsPaidPaise +
      partnerOv.summary.totalOperatingPartnerPayablesAccruedPaise;

    // 7. Operating Profit = Gross Profit - Operating Commissions & Partner Payables
    const operatingProfitPaise = grossProfitPaise - operatingCommissionsAndPartnerPaise;

    // 8. Owner Profit Distributions (Tracked separately as equity distributions)
    const ownerProfitDistributionsPaise =
      partnerOv.summary.totalOwnerProfitDistributionsPaise;
    const retainedCashAfterDistributionsPaise =
      operatingProfitPaise - ownerProfitDistributionsPaise;

    return {
      organization: dash.organization,
      range: effectiveRange,
      financials: {
        totalEarnedRevenuePaise,
        totalCollectedPaise,
        totalOutstandingReceivablesPaise,
        directCostsAndCogsPaise,
        grossProfitPaise,
        operatingCommissionsAndPartnerPaise,
        operatingProfitPaise,
        ownerProfitDistributionsPaise,
        retainedCashAfterDistributionsPaise,
        cashAwaitingHandoverPaise: dash.cards.cashAwaitingHandoverPaise,
        supplierPurchasesPaise: partnerOv.summary.totalSupplierPurchasesPaise,
        netPartnerPayablePaise: partnerOv.summary.totalNetPartnerPayablePaise,
      },
      verticalBreakdown: [
        {
          category: "REPAIR & HOME SERVICES",
          ordersCount: workOrders.length,
          billedPaise: repairAndHomeBilledPaise,
          href: "/work-orders",
        },
        {
          category: "RETAIL & WHOLESALE POS",
          ordersCount: retailSales.length,
          billedPaise: retailBilledPaise,
          href: "/verticals/retail",
        },
        {
          category: "SALONS & BEAUTY STUDIOS",
          ordersCount: salonAppts.length,
          billedPaise: salonBilledPaise,
          href: "/verticals/salon",
        },
        {
          category: "COACHING & TRAINING",
          ordersCount: coachingFeeAccounts.length,
          billedPaise: coachingBilledPaise,
          href: "/verticals/coaching",
        },
        {
          category: "AGENCIES & STUDIOS",
          ordersCount: agencyInvoices.length,
          billedPaise: agencyBilledPaise,
          href: "/verticals/agency",
        },
      ],
      branches: branches.map((b) => ({
        id: b.id,
        code: b.code,
        name: b.name,
        city: b.city,
        isMain: b.isMain,
        active: b.active,
        authorizedMembersCount: b.accessGrants.length,
      })),
      staffPerformance: dash.technicians,
      alerts: dash.alertSummary,
      subscription: {
        planName: subscription.plan.name,
        planCode: subscription.plan.code,
        status: subscription.evaluation.effectiveStatus,
        banner: subscription.evaluation.statusBanner,
        quotas: subscription.evaluation.quotas,
      },
    };
  },
};
