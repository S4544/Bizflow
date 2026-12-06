import { defineConfig } from "vitest/config";
import path from "node:path";

/**
 * Dedicated Vitest config for Phase 3B Live Supabase PostgreSQL Runtime Verification.
 * Does NOT use tests/global-setup.ts (which swaps to SQLite test.db).
 * Instead, connects directly to live Supabase PostgreSQL using DATABASE_URL and DIRECT_URL from .env.
 */
export default defineConfig({
  test: {
    environment: "node",
    globals: true,
    include: ["tests/postgres/**/*.test.ts"],
    fileParallelism: false,
    testTimeout: 120_000,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "server-only": path.resolve(__dirname, "./tests/mocks/server-only.ts"),
    },
  },
});
