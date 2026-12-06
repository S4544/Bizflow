import "server-only";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { db } from "../db/client";
import { AppError } from "@/lib/errors";
import { assertPermission } from "../auth/permissions";
import { appendAudit } from "../repositories/events.repository";
import {
  BILLING_INTERVALS,
  calculatePlanPricePaise,
  DEFAULT_SAAS_PLANS,
  evaluateSubscriptionEntitlements,
  SUBSCRIPTION_PLAN_CODES,
  SUBSCRIPTION_STATUSES,
  type BillingInterval,
  type SubscriptionPlanCode,
  type SubscriptionStatus,
  type WorkspaceUsageSnapshot,
} from "@/domain/calculations/subscription";
import {
  getRazorpayConfig,
  verifyRazorpayPaymentSignature,
} from "../adapters/razorpay.adapter";
import type { RequestContext } from "../context";

export const SAAS_SUBSCRIPTION_MODULE_KEY = "saas_subscription";

export interface StoredBillingInvoice {
  id: string;
  invoiceNumber: string;
  planCode: SubscriptionPlanCode;
  interval: BillingInterval;
  subtotalPaise: number;
  taxPaise: number;
  totalPaise: number;
  status: "PAID" | "OPEN" | "VOID" | "FAILED";
  gatewayProvider: "CONTROLLED_MODE" | "RAZORPAY";
  gatewayOrderId: string | null;
  gatewayPaymentId: string | null;
  issuedAt: string;
  paidAt: string | null;
}

export interface StoredSubscriptionState {
  planCode: SubscriptionPlanCode;
  interval: BillingInterval;
  status: SubscriptionStatus;
  trialStartsAt: string;
  trialEndsAt: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  gracePeriodEndsAt: string | null;
  cancelAtPeriodEnd: boolean;
  canceledAt: string | null;
  gatewayProvider: "CONTROLLED_MODE" | "RAZORPAY";
  processedWebhookEventIds: string[];
  invoices: StoredBillingInvoice[];
}

const changePlanSchema = z.object({
  planCode: z.enum(SUBSCRIPTION_PLAN_CODES),
  interval: z.enum(BILLING_INTERVALS).default("MONTHLY"),
  razorpayOrderId: z.string().trim().optional(),
  razorpayPaymentId: z.string().trim().optional(),
  razorpaySignature: z.string().trim().optional(),
});

function buildDefaultSubscriptionState(orgCreatedAt: Date): StoredSubscriptionState {
  const plan = DEFAULT_SAAS_PLANS.FREE_TRIAL;
  const trialStartsAt = orgCreatedAt;
  // Give existing workspaces a generous 14-day window from max(orgCreatedAt, now) so SmartFix is never locked out
  const baseMs = Math.max(orgCreatedAt.getTime(), Date.now());
  const trialEndsAt = new Date(baseMs + plan.trialDays * 86_400_000);
  const graceEndsAt = new Date(trialEndsAt.getTime() + plan.gracePeriodDays * 86_400_000);
  return {
    planCode: "FREE_TRIAL",
    interval: "MONTHLY",
    status: "TRIALING",
    trialStartsAt: trialStartsAt.toISOString(),
    trialEndsAt: trialEndsAt.toISOString(),
    currentPeriodStart: trialStartsAt.toISOString(),
    currentPeriodEnd: trialEndsAt.toISOString(),
    gracePeriodEndsAt: graceEndsAt.toISOString(),
    cancelAtPeriodEnd: false,
    canceledAt: null,
    gatewayProvider: "CONTROLLED_MODE",
    processedWebhookEventIds: [],
    invoices: [],
  };
}

function parseSubscriptionState(
  configJson: string | undefined,
  orgCreatedAt: Date,
): StoredSubscriptionState {
  if (!configJson) return buildDefaultSubscriptionState(orgCreatedAt);
  try {
    const parsed = JSON.parse(configJson) as Partial<StoredSubscriptionState>;
    if (!parsed.planCode || !SUBSCRIPTION_PLAN_CODES.includes(parsed.planCode)) {
      return buildDefaultSubscriptionState(orgCreatedAt);
    }
    const status: SubscriptionStatus =
      parsed.status && SUBSCRIPTION_STATUSES.includes(parsed.status)
        ? parsed.status
        : "TRIALING";
    const interval: BillingInterval =
      parsed.interval && BILLING_INTERVALS.includes(parsed.interval)
        ? parsed.interval
        : "MONTHLY";
    const def = buildDefaultSubscriptionState(orgCreatedAt);
    return {
      planCode: parsed.planCode,
      interval,
      status,
      trialStartsAt: parsed.trialStartsAt ?? def.trialStartsAt,
      trialEndsAt: parsed.trialEndsAt ?? def.trialEndsAt,
      currentPeriodStart: parsed.currentPeriodStart ?? def.currentPeriodStart,
      currentPeriodEnd: parsed.currentPeriodEnd ?? def.currentPeriodEnd,
      gracePeriodEndsAt: parsed.gracePeriodEndsAt ?? def.gracePeriodEndsAt,
      cancelAtPeriodEnd: Boolean(parsed.cancelAtPeriodEnd),
      canceledAt: parsed.canceledAt ?? null,
      gatewayProvider: parsed.gatewayProvider ?? "CONTROLLED_MODE",
      processedWebhookEventIds: Array.isArray(parsed.processedWebhookEventIds)
        ? parsed.processedWebhookEventIds
        : [],
      invoices: Array.isArray(parsed.invoices) ? parsed.invoices : [],
    };
  } catch {
    return buildDefaultSubscriptionState(orgCreatedAt);
  }
}

async function saveSubscriptionState(
  organizationId: string,
  state: StoredSubscriptionState,
): Promise<void> {
  const payload = JSON.stringify(state);
  await db.organizationModule.upsert({
    where: {
      organizationId_moduleKey: {
        organizationId,
        moduleKey: SAAS_SUBSCRIPTION_MODULE_KEY,
      },
    },
    update: { configJson: payload, enabled: true },
    create: {
      organizationId,
      moduleKey: SAAS_SUBSCRIPTION_MODULE_KEY,
      enabled: true,
      configJson: payload,
    },
  });
}

async function computeLiveWorkspaceUsage(
  organizationId: string,
  now = new Date(),
): Promise<WorkspaceUsageSnapshot> {
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const [branchesCount, staffCount, woMonth, salesMonth, apptsMonth, cinvMonth, evidenceAgg] =
    await Promise.all([
      db.branch.count({ where: { organizationId, active: true } }),
      db.staffMember.count({ where: { organizationId, active: true } }),
      db.workOrder.count({ where: { organizationId, createdAt: { gte: monthStart } } }),
      db.sale.count({ where: { organizationId, soldAt: { gte: monthStart } } }),
      db.appointment.count({ where: { organizationId, scheduledStart: { gte: monthStart } } }),
      db.clientInvoice.count({ where: { organizationId, issuedAt: { gte: monthStart } } }),
      db.workOrderEvidence.aggregate({
        where: { organizationId },
        _sum: { sizeBytes: true },
      }),
    ]);

  return {
    branchesCount: Math.max(1, branchesCount),
    staffCount: Math.max(1, staffCount),
    monthlyOrdersCount: woMonth + salesMonth + apptsMonth + cinvMonth,
    storageBytesUsed: evidenceAgg._sum.sizeBytes ?? 0,
  };
}

export const subscriptionService = {
  async getWorkspaceSubscription(ctx: RequestContext, now = new Date()) {
    assertPermission(ctx, "dashboard:view");
    const [org, subMod, usage] = await Promise.all([
      db.organization.findUniqueOrThrow({ where: { id: ctx.organizationId } }),
      db.organizationModule.findUnique({
        where: {
          organizationId_moduleKey: {
            organizationId: ctx.organizationId,
            moduleKey: SAAS_SUBSCRIPTION_MODULE_KEY,
          },
        },
      }),
      computeLiveWorkspaceUsage(ctx.organizationId, now),
    ]);

    const state = parseSubscriptionState(subMod?.configJson, org.createdAt);
    const plan = DEFAULT_SAAS_PLANS[state.planCode] ?? DEFAULT_SAAS_PLANS.FREE_TRIAL;
    const evaluation = evaluateSubscriptionEntitlements({
      planCode: state.planCode,
      storedStatus: state.status,
      trialEndsAt: new Date(state.trialEndsAt),
      currentPeriodEnd: new Date(state.currentPeriodEnd),
      gracePeriodEndsAt: state.gracePeriodEndsAt ? new Date(state.gracePeriodEndsAt) : null,
      usage,
      now,
    });

    const razorpay = getRazorpayConfig();

    return {
      organization: {
        id: org.id,
        name: org.name,
        businessCategory: org.businessCategory,
      },
      state,
      plan,
      allPlans: Object.values(DEFAULT_SAAS_PLANS),
      usage,
      evaluation,
      gateway: {
        provider: "RAZORPAY" as const,
        connected: razorpay.connected,
        webhookReady: razorpay.webhookReady,
        modeLabel: razorpay.modeLabel,
        missingEnvVars: razorpay.missingEnvVars,
      },
    };
  },

  /**
   * Central quota assertion helper for branches, staff, monthly orders, or storage bytes.
   */
  async assertResourceQuota(
    ctx: RequestContext,
    resource: "branches" | "staff" | "monthlyOrders" | "storageBytes",
    now = new Date(),
  ) {
    const sub = await subscriptionService.getWorkspaceSubscription(ctx, now);
    if (!sub.evaluation.canMutateRecords) {
      throw new AppError(
        `${sub.evaluation.statusBanner} Go to Billing & Subscription (/billing) to renew or select a plan.`,
        "FORBIDDEN",
      );
    }
    const quota = sub.evaluation.quotas[resource];
    if (!quota.allowed) {
      throw new AppError(quota.message, "FORBIDDEN");
    }
    return quota;
  },

  /**
   * Upgrades, downgrades, or switches an organization's subscription plan.
   * - If Razorpay credentials are configured and a paid plan is selected with `razorpayOrderId`,
   *   verifies the HMAC-SHA256 payment signature before activating.
   * - In Controlled Non-Payment Mode (when Razorpay is not connected), allows the workspace
   *   `OWNER` to switch plans in controlled mode and logs an explicit `SUBSCRIPTION_PLAN_CHANGED` audit record.
   */
  async changePlan(ctx: RequestContext, raw: unknown, now = new Date()) {
    assertPermission(ctx, "settings:manage");
    const input = changePlanSchema.parse(raw);
    const org = await db.organization.findUniqueOrThrow({ where: { id: ctx.organizationId } });
    const subMod = await db.organizationModule.findUnique({
      where: {
        organizationId_moduleKey: {
          organizationId: ctx.organizationId,
          moduleKey: SAAS_SUBSCRIPTION_MODULE_KEY,
        },
      },
    });
    const current = parseSubscriptionState(subMod?.configJson, org.createdAt);
    const targetPlan = DEFAULT_SAAS_PLANS[input.planCode];
    const pricing = calculatePlanPricePaise(input.planCode, input.interval);

    let gatewayProvider: "CONTROLLED_MODE" | "RAZORPAY" = "CONTROLLED_MODE";
    if (input.razorpayOrderId || input.razorpayPaymentId || input.razorpaySignature) {
      const valid = verifyRazorpayPaymentSignature({
        orderId: input.razorpayOrderId ?? "",
        paymentId: input.razorpayPaymentId ?? "",
        signature: input.razorpaySignature ?? "",
      });
      if (!valid) {
        throw new AppError("Invalid Razorpay payment signature verification.", "FORBIDDEN");
      }
      gatewayProvider = "RAZORPAY";
    }

    const periodDays = input.interval === "ANNUAL" ? 365 : 30;
    const periodEnd = new Date(now.getTime() + periodDays * 86_400_000);
    const graceEnd = new Date(periodEnd.getTime() + targetPlan.gracePeriodDays * 86_400_000);

    const nextInvoices = [...current.invoices];
    if (pricing.totalPaise > 0) {
      const invNo = `SUB-${1001 + nextInvoices.length}`;
      nextInvoices.unshift({
        id: `subinv_${randomBytes(6).toString("hex")}`,
        invoiceNumber: invNo,
        planCode: input.planCode,
        interval: input.interval,
        subtotalPaise: pricing.subtotalPaise,
        taxPaise: pricing.taxPaise,
        totalPaise: pricing.totalPaise,
        status: "PAID",
        gatewayProvider,
        gatewayOrderId: input.razorpayOrderId ?? null,
        gatewayPaymentId: input.razorpayPaymentId ?? null,
        issuedAt: now.toISOString(),
        paidAt: now.toISOString(),
      });
    }

    const nextState: StoredSubscriptionState = {
      ...current,
      planCode: input.planCode,
      interval: input.interval,
      status: input.planCode === "FREE_TRIAL" ? "TRIALING" : "ACTIVE",
      currentPeriodStart: now.toISOString(),
      currentPeriodEnd: periodEnd.toISOString(),
      gracePeriodEndsAt: graceEnd.toISOString(),
      cancelAtPeriodEnd: false,
      canceledAt: null,
      gatewayProvider,
      invoices: nextInvoices,
    };

    await saveSubscriptionState(ctx.organizationId, nextState);
    await appendAudit(db, {
      organizationId: ctx.organizationId,
      action: "SUBSCRIPTION_PLAN_CHANGED",
      entityType: "OrganizationModule",
      entityId: ctx.organizationId,
      actor: ctx.actor,
      detail: `${current.planCode} -> ${input.planCode} (${input.interval}, ${gatewayProvider})`,
    });

    return nextState;
  },

  async cancelSubscription(ctx: RequestContext, immediate = false, now = new Date()) {
    assertPermission(ctx, "settings:manage");
    const org = await db.organization.findUniqueOrThrow({ where: { id: ctx.organizationId } });
    const subMod = await db.organizationModule.findUnique({
      where: {
        organizationId_moduleKey: {
          organizationId: ctx.organizationId,
          moduleKey: SAAS_SUBSCRIPTION_MODULE_KEY,
        },
      },
    });
    const current = parseSubscriptionState(subMod?.configJson, org.createdAt);

    const nextState: StoredSubscriptionState = {
      ...current,
      status: immediate ? "CANCELED" : current.status,
      cancelAtPeriodEnd: !immediate,
      canceledAt: now.toISOString(),
    };

    await saveSubscriptionState(ctx.organizationId, nextState);
    await appendAudit(db, {
      organizationId: ctx.organizationId,
      action: "SUBSCRIPTION_CANCELED",
      entityType: "OrganizationModule",
      entityId: ctx.organizationId,
      actor: ctx.actor,
      detail: immediate ? "Immediate cancellation" : "Cancel at period end",
    });

    return nextState;
  },

  async renewOrReactivateSubscription(ctx: RequestContext, now = new Date()) {
    assertPermission(ctx, "settings:manage");
    const org = await db.organization.findUniqueOrThrow({ where: { id: ctx.organizationId } });
    const subMod = await db.organizationModule.findUnique({
      where: {
        organizationId_moduleKey: {
          organizationId: ctx.organizationId,
          moduleKey: SAAS_SUBSCRIPTION_MODULE_KEY,
        },
      },
    });
    const current = parseSubscriptionState(subMod?.configJson, org.createdAt);
    const plan = DEFAULT_SAAS_PLANS[current.planCode];
    const periodDays = current.interval === "ANNUAL" ? 365 : 30;
    const periodEnd = new Date(now.getTime() + periodDays * 86_400_000);
    const graceEnd = new Date(periodEnd.getTime() + plan.gracePeriodDays * 86_400_000);

    const nextState: StoredSubscriptionState = {
      ...current,
      status: current.planCode === "FREE_TRIAL" ? "TRIALING" : "ACTIVE",
      currentPeriodStart: now.toISOString(),
      currentPeriodEnd: periodEnd.toISOString(),
      gracePeriodEndsAt: graceEnd.toISOString(),
      cancelAtPeriodEnd: false,
      canceledAt: null,
    };

    await saveSubscriptionState(ctx.organizationId, nextState);
    await appendAudit(db, {
      organizationId: ctx.organizationId,
      action: "SUBSCRIPTION_REACTIVATED",
      entityType: "OrganizationModule",
      entityId: ctx.organizationId,
      actor: ctx.actor,
      detail: `${current.planCode} (${current.interval}) renewed until ${periodEnd.toISOString().slice(0, 10)}`,
    });

    return nextState;
  },

  /**
   * Processes verified Razorpay webhook events idempotently (`eventId` deduplication).
   */
  async processRazorpayWebhookEvent(params: {
    eventId: string;
    eventType: string;
    organizationId: string;
    planCode?: SubscriptionPlanCode;
    interval?: BillingInterval;
    orderId?: string;
    paymentId?: string;
    now?: Date;
  }) {
    const now = params.now ?? new Date();
    const org = await db.organization.findUnique({ where: { id: params.organizationId } });
    if (!org) {
      throw new AppError("Target organization for Razorpay webhook not found.", "NOT_FOUND");
    }

    const subMod = await db.organizationModule.findUnique({
      where: {
        organizationId_moduleKey: {
          organizationId: org.id,
          moduleKey: SAAS_SUBSCRIPTION_MODULE_KEY,
        },
      },
    });
    const current = parseSubscriptionState(subMod?.configJson, org.createdAt);

    if (current.processedWebhookEventIds.includes(params.eventId)) {
      return { duplicated: true, status: current.status };
    }

    const planCode =
      params.planCode && SUBSCRIPTION_PLAN_CODES.includes(params.planCode)
        ? params.planCode
        : current.planCode === "FREE_TRIAL"
          ? "STARTER"
          : current.planCode;
    const interval =
      params.interval && BILLING_INTERVALS.includes(params.interval)
        ? params.interval
        : current.interval;
    const targetPlan = DEFAULT_SAAS_PLANS[planCode];
    const pricing = calculatePlanPricePaise(planCode, interval);

    let nextStatus = current.status;
    const nextInvoices = [...current.invoices];
    let currentPeriodEnd = current.currentPeriodEnd;
    let gracePeriodEndsAt = current.gracePeriodEndsAt;

    if (params.eventType === "payment.captured" || params.eventType === "subscription.activated") {
      nextStatus = "ACTIVE";
      const periodDays = interval === "ANNUAL" ? 365 : 30;
      const periodEnd = new Date(now.getTime() + periodDays * 86_400_000);
      currentPeriodEnd = periodEnd.toISOString();
      gracePeriodEndsAt = new Date(
        periodEnd.getTime() + targetPlan.gracePeriodDays * 86_400_000,
      ).toISOString();
      nextInvoices.unshift({
        id: `subinv_${randomBytes(6).toString("hex")}`,
        invoiceNumber: `SUB-${1001 + nextInvoices.length}`,
        planCode,
        interval,
        subtotalPaise: pricing.subtotalPaise,
        taxPaise: pricing.taxPaise,
        totalPaise: pricing.totalPaise,
        status: "PAID",
        gatewayProvider: "RAZORPAY",
        gatewayOrderId: params.orderId ?? null,
        gatewayPaymentId: params.paymentId ?? null,
        issuedAt: now.toISOString(),
        paidAt: now.toISOString(),
      });
    } else if (params.eventType === "payment.failed") {
      nextStatus = "PAST_DUE";
    } else if (params.eventType === "subscription.cancelled") {
      nextStatus = "CANCELED";
    }

    const nextState: StoredSubscriptionState = {
      ...current,
      planCode,
      interval,
      status: nextStatus,
      currentPeriodEnd,
      gracePeriodEndsAt,
      gatewayProvider: "RAZORPAY",
      processedWebhookEventIds: [params.eventId, ...current.processedWebhookEventIds].slice(0, 200),
      invoices: nextInvoices,
    };

    await saveSubscriptionState(org.id, nextState);
    await appendAudit(db, {
      organizationId: org.id,
      action: "RAZORPAY_WEBHOOK_PROCESSED",
      entityType: "OrganizationModule",
      entityId: org.id,
      actor: "Razorpay Webhook",
      detail: `${params.eventType} (${params.eventId}) -> ${nextStatus}`,
    });

    return { duplicated: false, status: nextStatus };
  },
};
