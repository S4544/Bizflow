/**
 * Vitest global setup: builds an ISOLATED test database (prisma/test.db) from migrations and seeds it.
 * Hard guard: refuses to run unless DATABASE_URL points at test.db, so the main dev.db is never touched.
 */
import { execSync } from "node:child_process";
import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

export const TEST_DB_URL = "file:./test.db";

function safePrismaGenerate(rootDir: string, env: NodeJS.ProcessEnv) {
  const dllPath = path.join(rootDir, "node_modules", ".prisma", "client", "query_engine-windows.dll.node");
  const oldDllPath = `${dllPath}.old`;
  try {
    if (existsSync(oldDllPath)) rmSync(oldDllPath, { force: true });
  } catch {
    // ignore if still locked by previous process
  }
  try {
    execSync("npx prisma generate", { stdio: "pipe", env, cwd: rootDir });
  } catch {
    if (existsSync(dllPath)) {
      try {
        renameSync(dllPath, oldDllPath);
      } catch {
        // ignore
      }
      execSync("npx prisma generate", { stdio: "pipe", env, cwd: rootDir });
    }
  }
}

export default async function setup() {
  process.env.DATABASE_URL = TEST_DB_URL;
  if (!process.env.DATABASE_URL.endsWith("test.db")) throw new Error("Refusing to run tests against a non-test database.");

  const rootDir = path.resolve(__dirname, "..");
  const file = path.resolve(rootDir, "prisma", "test.db");
  if (path.basename(file) !== "test.db") throw new Error("Unexpected test DB path");
  for (const f of [file, `${file}-journal`]) if (existsSync(f)) rmSync(f);

  const schemaPath = path.resolve(rootDir, "prisma", "schema.prisma");
  const sqliteBackupSchemaPath = path.resolve(rootDir, "backups", "pre-m4-20261125", "schema.prisma");
  const originalSchema = readFileSync(schemaPath, "utf8");
  const isPostgresActive = /provider\s*=\s*"postgresql"/.test(originalSchema);

  const env = { ...process.env, DATABASE_URL: TEST_DB_URL, DIRECT_URL: TEST_DB_URL };

  if (isPostgresActive && existsSync(sqliteBackupSchemaPath)) {
    writeFileSync(schemaPath, readFileSync(sqliteBackupSchemaPath, "utf8"), "utf8");
    safePrismaGenerate(rootDir, env);
  }

  execSync("npx prisma migrate deploy", { stdio: "pipe", env, cwd: rootDir });
  execSync("npx tsx prisma/seed.ts", { stdio: "pipe", env, cwd: rootDir });

  return async () => {
    if (isPostgresActive) {
      writeFileSync(schemaPath, originalSchema, "utf8");
      safePrismaGenerate(rootDir, process.env);
    }
  };
}
