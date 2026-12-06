import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();

// 1. Validate both schemas
console.log("Validating PostgreSQL schema...");
execSync("npx prisma validate --schema=prisma/schema.prisma", { stdio: "inherit" });

console.log("Validating SQLite test schema...");
execSync("npx prisma validate --schema=backups/pre-m4-20261125/schema.prisma", {
  stdio: "inherit",
  env: { ...process.env, DATABASE_URL: "file:./test.db" },
});

// 2. Generate SQLite diff against phase2 baseline schema (plus Payment.idempotencyKey & Organization.nextTicketSeq)
const baseSqliteSchema = fs
  .readFileSync("backups/phase2-20261114-143455/schema.prisma", "utf8")
  .replace(
    /paidAt\s+DateTime\s+@default\(now\(\)\)/,
    `idempotencyKey String?\n  paidAt         DateTime  @default(now())`,
  )
  .replace(
    /@@index\(\[organizationId, workOrderId\]\)\r?\n\s*@@index\(\[organizationId, customerId\]\)\r?\n\s*@@index\(\[organizationId, technicianId, method\]\)/,
    `@@unique([organizationId, idempotencyKey])\n  @@index([organizationId, workOrderId])\n  @@index([organizationId, customerId])\n  @@index([organizationId, technicianId, method])`,
  );

const tmpBasePath = path.join(rootDir, "prisma", "_tmp_base_sqlite.prisma");
fs.writeFileSync(tmpBasePath, baseSqliteSchema, "utf8");

try {
  const sqliteDiff = execSync(
    `npx prisma migrate diff --from-schema-datamodel "${tmpBasePath}" --to-schema-datamodel "backups/pre-m4-20261125/schema.prisma" --script`,
    { encoding: "utf8", env: { ...process.env, DATABASE_URL: "file:./test.db" } },
  );

  const migDir = path.join(
    rootDir,
    "prisma",
    "migrations",
    "20261126000100_add_multibusiness_domains",
  );
  fs.mkdirSync(migDir, { recursive: true });
  fs.writeFileSync(path.join(migDir, "migration.sql"), sqliteDiff, "utf8");
  console.log("Generated SQLite migration:", path.join(migDir, "migration.sql"));
} finally {
  if (fs.existsSync(tmpBasePath)) fs.unlinkSync(tmpBasePath);
}

// 3. Safely run prisma generate for PostgreSQL active schema
const dllPath = path.join(
  rootDir,
  "node_modules",
  ".prisma",
  "client",
  "query_engine-windows.dll.node",
);
const oldDllPath = `${dllPath}.old`;
try {
  if (fs.existsSync(oldDllPath)) fs.rmSync(oldDllPath, { force: true });
} catch {
  // ignore
}
try {
  execSync("npx prisma generate", { stdio: "inherit" });
} catch {
  if (fs.existsSync(dllPath)) {
    try {
      fs.renameSync(dllPath, oldDllPath);
    } catch {
      // ignore
    }
    execSync("npx prisma generate", { stdio: "inherit" });
  }
}
console.log("Prisma Client regenerated successfully.");
