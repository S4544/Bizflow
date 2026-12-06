import { AppError } from "@/lib/errors";
import { db } from "../db/client";

export interface RateLimitRule {
  /** Logical action/endpoint identifier (e.g. "auth:login", "intake:draft", "webhook:whatsapp"). */
  scope: string;
  /** Maximum requests permitted within windowMs. */
  maxRequests: number;
  /** Sliding time window in milliseconds. */
  windowMs: number;
}

export interface RateLimitDecision {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
  mode: "IN_MEMORY" | "POSTGRES_AUDIT";
}

const slidingWindowBuckets = new Map<string, number[]>();

function pruneAndEvaluateInMemory(
  bucketKey: string,
  rule: RateLimitRule,
  nowMs: number,
): RateLimitDecision {
  const cutoff = nowMs - rule.windowMs;
  const existing = slidingWindowBuckets.get(bucketKey) ?? [];
  const active = existing.filter((ts) => ts > cutoff);

  if (active.length >= rule.maxRequests) {
    const oldest = active[0] ?? nowMs;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + rule.windowMs - nowMs) / 1000));
    slidingWindowBuckets.set(bucketKey, active);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
      mode: "IN_MEMORY",
    };
  }

  active.push(nowMs);
  slidingWindowBuckets.set(bucketKey, active);

  if (slidingWindowBuckets.size > 5000) {
    for (const [k, timestamps] of slidingWindowBuckets.entries()) {
      if (timestamps.every((t) => t <= cutoff)) {
        slidingWindowBuckets.delete(k);
      }
    }
  }

  return {
    allowed: true,
    remaining: Math.max(0, rule.maxRequests - active.length),
    retryAfterSeconds: 0,
    mode: "IN_MEMORY",
  };
}

/**
 * Evaluates a sliding-window rate limit for a given subject key (IP address, userId, or organizationId).
 *
 * When `organizationId` and `auditActions` are supplied, also performs a distributed multi-instance
 * check against recent `AuditLog` entries in PostgreSQL within `rule.windowMs` without requiring
 * any new database tables.
 */
export async function checkRateLimit(
  subjectKey: string,
  rule: RateLimitRule,
  opts: {
    organizationId?: string;
    auditActions?: string[];
    now?: Date;
  } = {},
): Promise<RateLimitDecision> {
  const now = opts.now ?? new Date();
  const nowMs = now.getTime();
  const normalizedSubject = (subjectKey || "anonymous").trim().toLowerCase().slice(0, 160);
  const bucketKey = `${rule.scope}:${normalizedSubject}`;

  const memDecision = pruneAndEvaluateInMemory(bucketKey, rule, nowMs);
  if (!memDecision.allowed) {
    return memDecision;
  }

  if (opts.organizationId && opts.auditActions && opts.auditActions.length > 0) {
    const since = new Date(nowMs - rule.windowMs);
    const dbCount = await db.auditLog.count({
      where: {
        organizationId: opts.organizationId,
        action: { in: opts.auditActions },
        createdAt: { gte: since },
      },
    });
    if (dbCount >= rule.maxRequests) {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.max(1, Math.ceil(rule.windowMs / 1000)),
        mode: "POSTGRES_AUDIT",
      };
    }
  }

  return memDecision;
}

export async function assertRateLimit(
  subjectKey: string,
  rule: RateLimitRule,
  opts: {
    organizationId?: string;
    auditActions?: string[];
    now?: Date;
  } = {},
): Promise<RateLimitDecision> {
  const decision = await checkRateLimit(subjectKey, rule, opts);
  if (!decision.allowed) {
    throw new AppError(
      `Too many requests for ${rule.scope}. Please wait ${decision.retryAfterSeconds}s before retrying.`,
      "VALIDATION",
    );
  }
  return decision;
}

export function resetRateLimitBucketsForTest(): void {
  slidingWindowBuckets.clear();
}

export const RATE_LIMIT_RULES = {
  AUTH_LOGIN: { scope: "auth:login", maxRequests: 10, windowMs: 60_000 } satisfies RateLimitRule,
  AUTH_REGISTER: { scope: "auth:register", maxRequests: 5, windowMs: 60_000 } satisfies RateLimitRule,
  AUTH_PASSWORD_RESET: { scope: "auth:password_reset", maxRequests: 5, windowMs: 60_000 } satisfies RateLimitRule,
  AI_INTAKE_DRAFT: { scope: "intake:draft", maxRequests: 20, windowMs: 60_000 } satisfies RateLimitRule,
  WHATSAPP_WEBHOOK: { scope: "webhook:whatsapp", maxRequests: 60, windowMs: 60_000 } satisfies RateLimitRule,
} as const;
