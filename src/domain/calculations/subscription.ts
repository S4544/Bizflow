// Pure domain calculation & entitlement engine for BizFlow SaaS subscriptions.
// All prices and billing amounts are strictly computed in integer paise (1 INR = 100 paise).

export const SUBSCRIPTION_PLAN_CODES = [
  "FREE_TRIAL",
  "STARTER",
  "GROWTH",
  "BUSINESS",
  "ENTERPRISE",
] as const;

export type SubscriptionPlanCode = (typeof SUBSCRIPTION_PLAN_CODES)[number];

export const BILLING_INTERVALS = ["MONTHLY", "ANNUAL"] as const;
export type BillingInterval = (typeof BILLING_INTERVALS)[number];

export const SUBSCRIPTION_STATUSES = [
  "TRIALING",
  "ACTIVE",
  "PAST_DUE",
  "GRACE_PERIOD",
  "CANCELED",
  "EXPIRED",
] as const;

export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

export interface SubscriptionPlanLimits {
  maxBranches: number;
  maxStaffMembers: number;
  maxMonthlyOrders: number;
  maxStorageBytes: number;
  multiBranchEnabled: boolean;
  advancedAnalyticsEnabled: boolean;
  partnerManagementEnabled: boolean;
  aiIntakeEnabled: boolean;
  prioritySupportEnabled: boolean;
}

export interface SubscriptionPlanDefinition {
  code: SubscriptionPlanCode;
  name: string;
  tagline: string;
  monthlyPricePaise: number;
  annualPricePaise: number; // total annual price in integer paise
  trialDays: number;
  gracePeriodDays: number;
  limits: SubscriptionPlanLimits;
  highlights: string[];
}

export const DEFAULT_SAAS_PLANS: Record<SubscriptionPlanCode, SubscriptionPlanDefinition> = {
  FREE_TRIAL: {
    code: "FREE_TRIAL",
    name: "Free Trial (14 Days)",
    tagline: "Explore all core workflows, MoneyGuard cash ledgers, and 1 branch with zero commitment.",
    monthlyPricePaise: 0,
    annualPricePaise: 0,
    trialDays: 14,
    gracePeriodDays: 7,
    limits: {
      maxBranches: 1,
      maxStaffMembers: 5,
      maxMonthlyOrders: 150,
      maxStorageBytes: 250 * 1024 * 1024, // 250 MB
      multiBranchEnabled: false,
      advancedAnalyticsEnabled: true,
      partnerManagementEnabled: true,
      aiIntakeEnabled: true,
      prioritySupportEnabled: false,
    },
    highlights: [
      "14-day full-feature operational trial",
      "1 branch & up to 5 staff members",
      "Up to 150 work orders / POS bills per month",
      "All 6 business category suites included",
      "MoneyGuard integer-paise payment ledger",
    ],
  },
  STARTER: {
    code: "STARTER",
    name: "Starter",
    tagline: "For single-location repair shops, clinics, salons, and retail counters.",
    monthlyPricePaise: 99_900, // ₹999 / month
    annualPricePaise: 999_000, // ₹9,990 / year (2 months free)
    trialDays: 14,
    gracePeriodDays: 7,
    limits: {
      maxBranches: 1,
      maxStaffMembers: 8,
      maxMonthlyOrders: 500,
      maxStorageBytes: 1024 * 1024 * 1024, // 1 GB
      multiBranchEnabled: false,
      advancedAnalyticsEnabled: false,
      partnerManagementEnabled: false,
      aiIntakeEnabled: true,
      prioritySupportEnabled: false,
    },
    highlights: [
      "1 branch & up to 8 staff members",
      "Up to 500 work orders / invoices per month",
      "1 GB private diagnostic evidence vault",
      "Customer, Inventory, Invoices & MoneyGuard",
      "Deterministic multilingual quick-intake",
    ],
  },
  GROWTH: {
    code: "GROWTH",
    name: "Growth",
    tagline: "For expanding businesses needing multi-branch operations, partner ledgers, and analytics.",
    monthlyPricePaise: 249_900, // ₹2,499 / month
    annualPricePaise: 2_499_000, // ₹24,990 / year
    trialDays: 14,
    gracePeriodDays: 7,
    limits: {
      maxBranches: 3,
      maxStaffMembers: 25,
      maxMonthlyOrders: 2500,
      maxStorageBytes: 5 * 1024 * 1024 * 1024, // 5 GB
      multiBranchEnabled: true,
      advancedAnalyticsEnabled: true,
      partnerManagementEnabled: true,
      aiIntakeEnabled: true,
      prioritySupportEnabled: false,
    },
    highlights: [
      "Up to 3 branches & 25 staff members",
      "Up to 2,500 monthly work orders / POS sales",
      "5 GB private evidence vault",
      "Owner Command Centre & Partner Management",
      "BizFlow AI Assistant & Voice/Message Intake",
    ],
  },
  BUSINESS: {
    code: "BUSINESS",
    name: "Business",
    tagline: "High-volume multi-branch chains, coaching institutes, and agencies.",
    monthlyPricePaise: 499_900, // ₹4,999 / month
    annualPricePaise: 4_999_000, // ₹49,990 / year
    trialDays: 14,
    gracePeriodDays: 10,
    limits: {
      maxBranches: 10,
      maxStaffMembers: 100,
      maxMonthlyOrders: 15_000,
      maxStorageBytes: 25 * 1024 * 1024 * 1024, // 25 GB
      multiBranchEnabled: true,
      advancedAnalyticsEnabled: true,
      partnerManagementEnabled: true,
      aiIntakeEnabled: true,
      prioritySupportEnabled: true,
    },
    highlights: [
      "Up to 10 branches & 100 staff members",
      "Up to 15,000 monthly orders / invoices",
      "25 GB private evidence vault",
      "Full Owner Command Centre & branch analytics",
      "Priority onboarding & SLA support",
    ],
  },
  ENTERPRISE: {
    code: "ENTERPRISE",
    name: "Enterprise",
    tagline: "Custom multi-region chains with dedicated onboarding and custom limits.",
    monthlyPricePaise: 999_900, // ₹9,999 / month base reference
    annualPricePaise: 9_999_000, // ₹99,990 / year base reference
    trialDays: 30,
    gracePeriodDays: 14,
    limits: {
      maxBranches: 100,
      maxStaffMembers: 1000,
      maxMonthlyOrders: 100_000,
      maxStorageBytes: 100 * 1024 * 1024 * 1024, // 100 GB
      multiBranchEnabled: true,
      advancedAnalyticsEnabled: true,
      partnerManagementEnabled: true,
      aiIntakeEnabled: true,
      prioritySupportEnabled: true,
    },
    highlights: [
      "Up to 100 branches & 1,000 staff members",
      "100,000+ monthly orders / invoices",
      "100 GB private evidence vault",
      "Custom SLA, security review & dedicated support",
    ],
  },
};

export interface WorkspaceUsageSnapshot {
  branchesCount: number;
  staffCount: number;
  monthlyOrdersCount: number;
  storageBytesUsed: number;
}

export interface QuotaCheckResult {
  resource: "branches" | "staff" | "monthlyOrders" | "storageBytes";
  allowed: boolean;
  current: number;
  limit: number;
  usagePct: number;
  message: string;
}

export interface SubscriptionEntitlementEvaluation {
  effectiveStatus: SubscriptionStatus;
  canMutateRecords: boolean;
  canReadAndExport: boolean;
  isTrialing: boolean;
  isInGracePeriod: boolean;
  trialDaysRemaining: number;
  graceDaysRemaining: number;
  statusBanner: string;
  quotas: {
    branches: QuotaCheckResult;
    staff: QuotaCheckResult;
    monthlyOrders: QuotaCheckResult;
    storageBytes: QuotaCheckResult;
  };
}

export function calculatePlanPricePaise(
  planCode: SubscriptionPlanCode,
  interval: BillingInterval,
  gstRateBps = 1800,
): {
  subtotalPaise: number;
  taxPaise: number;
  totalPaise: number;
  effectiveMonthlyPaise: number;
} {
  const plan = DEFAULT_SAAS_PLANS[planCode] ?? DEFAULT_SAAS_PLANS.FREE_TRIAL;
  const subtotalPaise =
    interval === "ANNUAL" ? plan.annualPricePaise : plan.monthlyPricePaise;
  const taxPaise = Math.round((subtotalPaise * gstRateBps) / 10_000);
  const totalPaise = subtotalPaise + taxPaise;
  const effectiveMonthlyPaise =
    interval === "ANNUAL" ? Math.round(subtotalPaise / 12) : subtotalPaise;
  return {
    subtotalPaise,
    taxPaise,
    totalPaise,
    effectiveMonthlyPaise,
  };
}

function evaluateSingleQuota(
  resource: QuotaCheckResult["resource"],
  label: string,
  current: number,
  limit: number,
  planName: string,
): QuotaCheckResult {
  const safeLimit = Math.max(1, limit);
  const usagePct = Math.min(100, Math.round((current / safeLimit) * 100));
  const allowed = current < safeLimit;
  const message = allowed
    ? `${current} of ${safeLimit} ${label} used (${usagePct}%).`
    : `Plan limit reached: ${current}/${safeLimit} ${label} on the ${planName} plan. Upgrade your plan in Billing to add more.`;
  return {
    resource,
    allowed,
    current,
    limit: safeLimit,
    usagePct,
    message,
  };
}

/**
 * Pure central entitlement evaluation function.
 * Never locks a business owner out of reading or exporting their historical financial records
 * (`canReadAndExport` is always `true`), while enforcing trial/grace expiration and plan limits.
 */
export function evaluateSubscriptionEntitlements(params: {
  planCode: SubscriptionPlanCode;
  storedStatus: SubscriptionStatus;
  trialEndsAt: Date;
  currentPeriodEnd: Date;
  gracePeriodEndsAt: Date | null;
  usage: WorkspaceUsageSnapshot;
  now?: Date;
}): SubscriptionEntitlementEvaluation {
  const now = params.now ?? new Date();
  const nowMs = now.getTime();
  const plan = DEFAULT_SAAS_PLANS[params.planCode] ?? DEFAULT_SAAS_PLANS.FREE_TRIAL;

  let effectiveStatus: SubscriptionStatus = params.storedStatus;
  if (effectiveStatus === "TRIALING" && nowMs > params.trialEndsAt.getTime()) {
    const graceEndMs =
      params.gracePeriodEndsAt?.getTime() ??
      params.trialEndsAt.getTime() + plan.gracePeriodDays * 86_400_000;
    effectiveStatus = nowMs <= graceEndMs ? "GRACE_PERIOD" : "EXPIRED";
  } else if (effectiveStatus === "ACTIVE" && nowMs > params.currentPeriodEnd.getTime()) {
    const graceEndMs =
      params.gracePeriodEndsAt?.getTime() ??
      params.currentPeriodEnd.getTime() + plan.gracePeriodDays * 86_400_000;
    effectiveStatus = nowMs <= graceEndMs ? "GRACE_PERIOD" : "EXPIRED";
  }

  const trialDaysRemaining = Math.max(
    0,
    Math.ceil((params.trialEndsAt.getTime() - nowMs) / 86_400_000),
  );
  const graceEndRef =
    params.gracePeriodEndsAt ??
    new Date(
      (params.storedStatus === "TRIALING"
        ? params.trialEndsAt.getTime()
        : params.currentPeriodEnd.getTime()) +
        plan.gracePeriodDays * 86_400_000,
    );
  const graceDaysRemaining = Math.max(
    0,
    Math.ceil((graceEndRef.getTime() - nowMs) / 86_400_000),
  );

  const canMutateRecords =
    effectiveStatus === "TRIALING" ||
    effectiveStatus === "ACTIVE" ||
    effectiveStatus === "PAST_DUE" ||
    effectiveStatus === "GRACE_PERIOD";

  let statusBanner = `${plan.name} is active.`;
  if (effectiveStatus === "TRIALING") {
    statusBanner = `Free Trial active (${trialDaysRemaining} day${trialDaysRemaining === 1 ? "" : "s"} remaining).`;
  } else if (effectiveStatus === "GRACE_PERIOD") {
    statusBanner = `Subscription is in a ${graceDaysRemaining}-day grace period. Renew or upgrade in Billing to prevent read-only lock.`;
  } else if (effectiveStatus === "CANCELED") {
    statusBanner = `Subscription is canceled. Read & full data export remain available; reactivate a plan to create new records.`;
  } else if (effectiveStatus === "EXPIRED") {
    statusBanner = `Trial or billing period has expired. Read & full data export remain available; select a plan to resume creating records.`;
  }

  const quotas = {
    branches: evaluateSingleQuota(
      "branches",
      "branches",
      params.usage.branchesCount,
      plan.limits.maxBranches,
      plan.name,
    ),
    staff: evaluateSingleQuota(
      "staff",
      "active staff members",
      params.usage.staffCount,
      plan.limits.maxStaffMembers,
      plan.name,
    ),
    monthlyOrders: evaluateSingleQuota(
      "monthlyOrders",
      "monthly orders / invoices",
      params.usage.monthlyOrdersCount,
      plan.limits.maxMonthlyOrders,
      plan.name,
    ),
    storageBytes: evaluateSingleQuota(
      "storageBytes",
      "storage bytes",
      params.usage.storageBytesUsed,
      plan.limits.maxStorageBytes,
      plan.name,
    ),
  };

  return {
    effectiveStatus,
    canMutateRecords,
    canReadAndExport: true,
    isTrialing: effectiveStatus === "TRIALING",
    isInGracePeriod: effectiveStatus === "GRACE_PERIOD",
    trialDaysRemaining,
    graceDaysRemaining,
    statusBanner,
    quotas,
  };
}
