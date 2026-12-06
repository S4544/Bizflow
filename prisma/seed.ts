import { PrismaClient } from "@prisma/client";
import { seedDemoData } from "./seed-data";

const db = new PrismaClient();

seedDemoData(db)
  .then((r) => console.log(r.seeded ? "Demo data seeded." : "Database already has data; skipping. Use `npm run db:reset` to reset."))
  .catch((e) => {
    console.error("Seed failed:", e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
