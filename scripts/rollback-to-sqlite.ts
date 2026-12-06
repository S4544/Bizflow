import fs from "node:fs";
import { execSync } from "node:child_process";

/**
 * Rolls back BizFlow runtime from PostgreSQL to local SQLite (prisma/dev.db):
 * 1. Restores DATABASE_URL="file:./dev.db" in .env.
 * 2. Restores prisma/schema.prisma from backups/pre-m4-20261125/schema.prisma.
 * 3. Regenerates Prisma Client (npx prisma generate).
 */
const envText = fs.readFileSync(".env", "utf8");
const envMap = new Map<string, string>();
for (const line of envText.split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m) envMap.set(m[1], m[2]);
}

envMap.set("DATABASE_URL", envMap.get("SQLITE_DATABASE_URL") ?? '"file:./dev.db"');
const nextLines = [...envMap.entries()].map(([k, v]) => `${k}=${v}`);
fs.writeFileSync(".env", nextLines.join("\n") + "\n", "utf8");

fs.copyFileSync("backups/pre-m4-20261125/schema.prisma", "prisma/schema.prisma");
execSync("npx prisma generate", { stdio: "inherit" });
console.log(JSON.stringify({ rollback: "completed", provider: "sqlite" }));
