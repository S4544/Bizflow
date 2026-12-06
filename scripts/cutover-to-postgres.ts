import fs from "node:fs";
import { execSync } from "node:child_process";

/**
 * Switches BizFlow runtime from local SQLite to Supabase PostgreSQL:
 * 1. Promotes POSTGRES_DATABASE_URL -> DATABASE_URL in .env (keeping SQLITE_DATABASE_URL="file:./dev.db" as backup).
 * 2. Copies prisma/schema.postgresql.prisma -> prisma/schema.prisma.
 * 3. Regenerates Prisma Client (npx prisma generate).
 * Does NOT modify or delete prisma/dev.db.
 */
const envText = fs.readFileSync(".env", "utf8");
const envMap = new Map<string, string>();
for (const line of envText.split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m) envMap.set(m[1], m[2]);
}

const pgUrl = envMap.get("POSTGRES_DATABASE_URL");
if (!pgUrl) {
  console.error("POSTGRES_DATABASE_URL is not set in .env.");
  process.exit(1);
}

const currentDb = envMap.get("DATABASE_URL") ?? '"file:./dev.db"';
if (currentDb.includes("file:")) {
  envMap.set("SQLITE_DATABASE_URL", currentDb);
}
envMap.set("DATABASE_URL", pgUrl);

const nextLines = [...envMap.entries()].map(([k, v]) => `${k}=${v}`);
fs.writeFileSync(".env", nextLines.join("\n") + "\n", "utf8");

fs.copyFileSync("prisma/schema.postgresql.prisma", "prisma/schema.prisma");
execSync("npx prisma generate", { stdio: "inherit" });
console.log(JSON.stringify({ cutover: "completed", provider: "postgresql", sqliteBaselinePreserved: true }));
