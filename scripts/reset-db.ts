/**
 * Safely resets the LOCAL demo database. Requires --yes. Business records are removed and
 * the demo data is re-created; the audit log is preserved.
 */
import { PrismaClient } from "@prisma/client";
import { seedDemoData } from "../prisma/seed-data";

if (!process.argv.includes("--yes")) {
  console.log("This removes ALL customers, jobs, payments, costs, settlements, alerts and staff in the demo workspace");
  console.log("and re-creates the demo data. Re-run with:  npm run db:reset -- --yes");
  process.exit(1);
}

const db = new PrismaClient();
seedDemoData(db, { reset: true })
  .then(() => console.log("Demo database reset."))
  .catch((e) => {
    console.error("Reset failed:", e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
