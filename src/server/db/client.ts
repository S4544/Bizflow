import "server-only";
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function resolveDatabaseUrl(rawUrl: string | undefined): string | undefined {
  if (!rawUrl) return undefined;
  if (!rawUrl.startsWith("postgres://") && !rawUrl.startsWith("postgresql://")) {
    return rawUrl;
  }
  try {
    const parsed = new URL(rawUrl);
    const limit = Number(parsed.searchParams.get("connection_limit") ?? "0");
    if (!limit || limit < 10) {
      parsed.searchParams.set("connection_limit", "10");
    }
    const poolTimeout = Number(parsed.searchParams.get("pool_timeout") ?? "0");
    if (!poolTimeout || poolTimeout < 30) {
      parsed.searchParams.set("pool_timeout", "30");
    }
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

const resolvedUrl = resolveDatabaseUrl(process.env.DATABASE_URL);

/**
 * Server-only Prisma client configured with resilient interactive transaction and pool
 * timeouts for remote Supabase Supavisor connection pooling. Never import from client components.
 */
export const db: PrismaClient =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(resolvedUrl ? { datasources: { db: { url: resolvedUrl } } } : {}),
    transactionOptions: {
      maxWait: 15_000,
      timeout: 30_000,
    },
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
