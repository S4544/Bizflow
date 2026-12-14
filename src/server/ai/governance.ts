import "server-only";
import { createHash } from "node:crypto";
import { db } from "@/server/db/client";
import { AppError } from "@/lib/errors";
import type { RequestContext } from "@/server/context";
import { assertPermission } from "@/server/auth/permissions";
import { AI_FEATURE_KEYS, type AiFeatureKey } from "./schemas";

export const AI_CONFIG_MODULE_KEY = "ai_assistant_config";

// Approximate blended pricing for Gemini 2.5 Flash (USD per 1M tokens -> INR ~85)
// Clearly labeled as an ESTIMATE in UI & docs, never billed as exact provider invoice.
const APPROX_INPUT_PAISE_PER_1K_TOKENS = 3; // ~₹0.03 per 1k input tokens
const APPROX_OUTPUT_PAISE_PER_1K_TOKENS = 21; // ~₹0.21 per 1k output tokens

export interface AiFeatureToggleMap {
  workOrderAssistant: boolean;
  voiceDeskAssistant: boolean;
  customerCommunication: boolean;
  businessInsights: boolean;
  quotationAssistant: boolean;
  documentExtraction: boolean;
  inventorySuggestions: boolean;
  globalAssistant: boolean;
}

export interface AiUsageCounters {
  totalRequests: number;
  geminiRequests: number;
  fallbackRequests: number;
  failedRequests: number;
  rateLimitedRequests: number;
  totalPromptTokens: number;
  totalOutputTokens: number;
  lastSuccessAt: string | null;
  lastErrorAt: string | null;
  lastErrorSummary: string | null;
  dailyBuckets: Record<string, number>; // YYYY-MM-DD -> count
  hourlyUserBuckets: Record<string, number>; // `${userId}:${YYYY-MM-DDTHH}` -> count
  featureCounts: Partial<Record<AiFeatureKey, number>>;
}

export interface OrganizationAiConfig {
  enabled: boolean;
  dailyOrgLimit: number;
  hourlyUserLimit: number;
  features: AiFeatureToggleMap;
  usage: AiUsageCounters;
}

function defaultFeatures(): AiFeatureToggleMap {
  return {
    workOrderAssistant: true,
    voiceDeskAssistant: true,
    customerCommunication: true,
    businessInsights: true,
    quotationAssistant: true,
    documentExtraction: true,
    inventorySuggestions: true,
    globalAssistant: true,
  };
}

function defaultUsage(): AiUsageCounters {
  return {
    totalRequests: 0,
    geminiRequests: 0,
    fallbackRequests: 0,
    failedRequests: 0,
    rateLimitedRequests: 0,
    totalPromptTokens: 0,
    totalOutputTokens: 0,
    lastSuccessAt: null,
    lastErrorAt: null,
    lastErrorSummary: null,
    dailyBuckets: {},
    hourlyUserBuckets: {},
    featureCounts: {},
  };
}

export function getDefaultAiConfig(): OrganizationAiConfig {
  const envDaily = Number(process.env.AI_ORG_DAILY_LIMIT ?? "120");
  const envHourly = Number(process.env.AI_USER_HOURLY_LIMIT ?? "30");
  return {
    enabled: true,
    dailyOrgLimit: Number.isFinite(envDaily) && envDaily >= 5 ? Math.round(envDaily) : 120,
    hourlyUserLimit: Number.isFinite(envHourly) && envHourly >= 2 ? Math.round(envHourly) : 30,
    features: defaultFeatures(),
    usage: defaultUsage(),
  };
}

function parseConfigJson(raw: string | null | undefined, moduleEnabled: boolean): OrganizationAiConfig {
  const base = getDefaultAiConfig();
  if (!raw) {
    return { ...base, enabled: moduleEnabled };
  }
  try {
    const parsed = JSON.parse(raw) as Partial<OrganizationAiConfig>;
    return {
      enabled: typeof parsed.enabled === "boolean" ? parsed.enabled : moduleEnabled,
      dailyOrgLimit:
        typeof parsed.dailyOrgLimit === "number" && parsed.dailyOrgLimit >= 5
          ? Math.min(5000, Math.round(parsed.dailyOrgLimit))
          : base.dailyOrgLimit,
      hourlyUserLimit:
        typeof parsed.hourlyUserLimit === "number" && parsed.hourlyUserLimit >= 2
          ? Math.min(500, Math.round(parsed.hourlyUserLimit))
          : base.hourlyUserLimit,
      features: {
        ...base.features,
        ...(parsed.features ?? {}),
      },
      usage: {
        ...base.usage,
        ...(parsed.usage ?? {}),
        dailyBuckets: parsed.usage?.dailyBuckets ?? {},
        hourlyUserBuckets: parsed.usage?.hourlyUserBuckets ?? {},
        featureCounts: parsed.usage?.featureCounts ?? {},
      },
    };
  } catch {
    return { ...base, enabled: moduleEnabled };
  }
}

// Short-lived in-memory duplicate request guard (15 seconds) per org+user+feature+payloadHash
const recentRequestHashes = new Map<string, number>();
const DUPLICATE_WINDOW_MS = 10_000;

export function clearDuplicateRequestGuard(): void {
  recentRequestHashes.clear();
}

export function hashAiPayload(feature: AiFeatureKey, payload: unknown): string {
  return createHash("sha256")
    .update(`${feature}:${JSON.stringify(payload)}`)
    .digest("hex")
    .slice(0, 24);
}

function todayKey(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

function hourKey(userId: string, now = new Date()): string {
  return `${userId}:${now.toISOString().slice(0, 13)}`;
}

function pruneBuckets(config: OrganizationAiConfig, now = new Date()): void {
  const cutoffDate = new Date(now.getTime() - 14 * 24 * 3600 * 1000).toISOString().slice(0, 10);
  for (const k of Object.keys(config.usage.dailyBuckets)) {
    if (k < cutoffDate) delete config.usage.dailyBuckets[k];
  }
  const cutoffHour = new Date(now.getTime() - 24 * 3600 * 1000).toISOString().slice(0, 13);
  for (const k of Object.keys(config.usage.hourlyUserBuckets)) {
    const ts = k.split(":").slice(1).join(":");
    if (ts < cutoffHour) delete config.usage.hourlyUserBuckets[k];
  }
}

export function estimateCostPaise(promptTokens: number, outputTokens: number): number {
  return Math.round(
    (Math.max(0, promptTokens) / 1000) * APPROX_INPUT_PAISE_PER_1K_TOKENS +
      (Math.max(0, outputTokens) / 1000) * APPROX_OUTPUT_PAISE_PER_1K_TOKENS,
  );
}

export const aiGovernanceService = {
  async getConfig(organizationId: string): Promise<OrganizationAiConfig> {
    const row = await db.organizationModule.findUnique({
      where: {
        organizationId_moduleKey: {
          organizationId,
          moduleKey: AI_CONFIG_MODULE_KEY,
        },
      },
    });
    if (!row) return getDefaultAiConfig();
    return parseConfigJson(row.configJson, row.enabled);
  },

  async saveConfig(organizationId: string, config: OrganizationAiConfig): Promise<void> {
    pruneBuckets(config);
    await db.organizationModule.upsert({
      where: {
        organizationId_moduleKey: {
          organizationId,
          moduleKey: AI_CONFIG_MODULE_KEY,
        },
      },
      create: {
        organizationId,
        moduleKey: AI_CONFIG_MODULE_KEY,
        enabled: config.enabled,
        configJson: JSON.stringify(config),
      },
      update: {
        enabled: config.enabled,
        configJson: JSON.stringify(config),
      },
    });
  },

  async updateSettings(
    ctx: RequestContext,
    input: {
      enabled: boolean;
      dailyOrgLimit?: number;
      hourlyUserLimit?: number;
      features?: Partial<Record<AiFeatureKey, boolean>>;
    },
  ): Promise<OrganizationAiConfig> {
    assertPermission(ctx, "settings:manage");
    const current = await this.getConfig(ctx.organizationId);
    const nextFeatures = { ...current.features };
    if (input.features) {
      for (const k of AI_FEATURE_KEYS) {
        if (typeof input.features[k] === "boolean") {
          nextFeatures[k] = input.features[k]!;
        }
      }
    }

    const updated: OrganizationAiConfig = {
      ...current,
      enabled: input.enabled,
      dailyOrgLimit: input.dailyOrgLimit ?? current.dailyOrgLimit,
      hourlyUserLimit: input.hourlyUserLimit ?? current.hourlyUserLimit,
      features: nextFeatures,
    };

    await this.saveConfig(ctx.organizationId, updated);
    await db.auditLog.create({
      data: {
        organizationId: ctx.organizationId,
        actor: ctx.actor,
        action: "ai.settings.updated",
        entityType: "OrganizationModule",
        entityId: AI_CONFIG_MODULE_KEY,
        detail: JSON.stringify({
          enabled: updated.enabled,
          dailyOrgLimit: updated.dailyOrgLimit,
          hourlyUserLimit: updated.hourlyUserLimit,
          features: updated.features,
        }),
      },
    });
    return updated;
  },

  /**
   * Enforces:
   * 1. Workspace AI master toggle
   * 2. Per-feature toggle
   * 3. Organization daily request limit
   * 4. Per-user hourly request limit
   * 5. Short-window duplicate payload protection
   */
  async assertAllowed(
    ctx: RequestContext,
    feature: AiFeatureKey,
    payloadForDedup?: unknown,
  ): Promise<OrganizationAiConfig> {
    const config = await this.getConfig(ctx.organizationId);
    if (!config.enabled) {
      throw new AppError(
        "AI assistance is currently disabled by your workspace administrator in Settings.",
        "FORBIDDEN",
      );
    }
    if (!config.features[feature]) {
      throw new AppError(
        "This AI assistant feature is disabled for your organization in Settings.",
        "FORBIDDEN",
      );
    }

    const today = todayKey();
    const orgTodayCount = config.usage.dailyBuckets[today] ?? 0;
    if (orgTodayCount >= config.dailyOrgLimit) {
      config.usage.rateLimitedRequests += 1;
      await this.saveConfig(ctx.organizationId, config);
      throw new AppError(
        `Daily organization AI usage limit (${config.dailyOrgLimit} requests/day) reached. Try again tomorrow or adjust limits in Settings.`,
        "CONFLICT",
      );
    }

    const userKeyId = ctx.userId ?? ctx.actor;
    const uKey = hourKey(userKeyId);
    const userHourCount = config.usage.hourlyUserBuckets[uKey] ?? 0;
    if (userHourCount >= config.hourlyUserLimit) {
      config.usage.rateLimitedRequests += 1;
      await this.saveConfig(ctx.organizationId, config);
      throw new AppError(
        `Hourly user AI request limit (${config.hourlyUserLimit} requests/hour) reached. Please wait before retrying.`,
        "CONFLICT",
      );
    }

    if (payloadForDedup !== undefined) {
      const dedupKey = `${ctx.organizationId}:${userKeyId}:${hashAiPayload(feature, payloadForDedup)}`;
      const now = Date.now();
      const prev = recentRequestHashes.get(dedupKey);
      if (prev && now - prev < DUPLICATE_WINDOW_MS) {
        throw new AppError(
          "An identical AI request was just submitted. Please wait a few seconds before regenerating.",
          "CONFLICT",
        );
      }
      recentRequestHashes.set(dedupKey, now);
    }

    return config;
  },

  async recordOutcome(
    ctx: RequestContext,
    params: {
      feature: AiFeatureKey;
      source: "GEMINI" | "DEMO_RULES" | "ERROR";
      promptTokens?: number;
      outputTokens?: number;
      errorSummary?: string;
    },
  ): Promise<void> {
    const config = await this.getConfig(ctx.organizationId);
    const now = new Date();
    const today = todayKey(now);
    const uKey = hourKey(ctx.userId ?? ctx.actor, now);

    config.usage.totalRequests += 1;
    config.usage.dailyBuckets[today] = (config.usage.dailyBuckets[today] ?? 0) + 1;
    config.usage.hourlyUserBuckets[uKey] = (config.usage.hourlyUserBuckets[uKey] ?? 0) + 1;
    config.usage.featureCounts[params.feature] =
      (config.usage.featureCounts[params.feature] ?? 0) + 1;

    if (params.source === "GEMINI") {
      config.usage.geminiRequests += 1;
      config.usage.totalPromptTokens += Math.max(0, Math.round(params.promptTokens ?? 0));
      config.usage.totalOutputTokens += Math.max(0, Math.round(params.outputTokens ?? 0));
      config.usage.lastSuccessAt = now.toISOString();
    } else if (params.source === "DEMO_RULES") {
      config.usage.fallbackRequests += 1;
    } else {
      config.usage.failedRequests += 1;
      config.usage.lastErrorAt = now.toISOString();
      config.usage.lastErrorSummary = (params.errorSummary ?? "AI request failed").slice(0, 220);
    }

    await this.saveConfig(ctx.organizationId, config);

    await db.auditLog.create({
      data: {
        organizationId: ctx.organizationId,
        actor: ctx.actor,
        action: `ai.${params.feature}.${params.source.toLowerCase()}`,
        entityType: "AIAssistant",
        entityId: params.feature,
        detail: JSON.stringify({
          source: params.source,
          promptTokens: params.promptTokens ?? 0,
          outputTokens: params.outputTokens ?? 0,
        }),
      },
    });
  },

  async recordFeedback(
    ctx: RequestContext,
    input: { rating: "HELPFUL" | "UNHELPFUL"; currentPath: string },
  ): Promise<void> {
    await db.auditLog.create({
      data: {
        organizationId: ctx.organizationId,
        actor: ctx.actor,
        action: `ai.globalAssistant.feedback.${input.rating.toLowerCase()}`,
        entityType: "AIAssistant",
        entityId: "globalAssistant",
        detail: JSON.stringify({
          rating: input.rating,
          currentPath: input.currentPath.slice(0, 120),
          role: ctx.role,
        }),
      },
    });
  },

  async getMonitoringSummary(ctx: RequestContext) {
    const config = await this.getConfig(ctx.organizationId);
    const today = todayKey();
    const uKey = hourKey(ctx.userId ?? ctx.actor);
    return {
      enabled: config.enabled,
      dailyOrgLimit: config.dailyOrgLimit,
      hourlyUserLimit: config.hourlyUserLimit,
      usedTodayOrg: config.usage.dailyBuckets[today] ?? 0,
      usedThisHourUser: config.usage.hourlyUserBuckets[uKey] ?? 0,
      features: config.features,
      usage: {
        totalRequests: config.usage.totalRequests,
        geminiRequests: config.usage.geminiRequests,
        fallbackRequests: config.usage.fallbackRequests,
        failedRequests: config.usage.failedRequests,
        rateLimitedRequests: config.usage.rateLimitedRequests,
        totalPromptTokens: config.usage.totalPromptTokens,
        totalOutputTokens: config.usage.totalOutputTokens,
        approxEstimatedCostPaise: estimateCostPaise(
          config.usage.totalPromptTokens,
          config.usage.totalOutputTokens,
        ),
        lastSuccessAt: config.usage.lastSuccessAt,
        lastErrorAt: config.usage.lastErrorAt,
        lastErrorSummary: config.usage.lastErrorSummary,
        featureCounts: config.usage.featureCounts,
      },
    };
  },
};
