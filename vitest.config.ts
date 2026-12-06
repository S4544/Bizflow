import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  test: {
    environment: "node",
    globals: true,
    include: ["tests/unit/**/*.test.ts", "tests/integration/**/*.test.ts"],
    globalSetup: ["./tests/global-setup.ts"],
    // Every worker uses the isolated test DB. The main prisma/dev.db is never used by tests.
    env: { DATABASE_URL: "file:./test.db" },
    // Integration tests share one SQLite file; run files sequentially to avoid lock contention.
    fileParallelism: false,
    testTimeout: 30_000,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "server-only": path.resolve(__dirname, "./tests/mocks/server-only.ts"),
    },
  },
});
