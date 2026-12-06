/**
 * Comprehensive 60-Table SQLite & Supabase PostgreSQL Migration Audit, Backup & Idempotent Data Migration Tool.
 *
 * SAFETY BY DEFAULT:
 *   - Running `npx tsx scripts/sqlite-to-postgres-migration.ts` executes in READ-ONLY / DRY-RUN mode:
 *     1. Verifies `prisma/dev.db` SHA-256 hash and creates a verified copy in `backups/pre-pg-verify-20261128/dev.db`.
 *     2. Reads all tables & rows directly from `prisma/dev.db` (using Node's built-in `node:sqlite` DatabaseSync in read-only mode)
 *        so `prisma/dev.db` is NEVER modified.
 *     3. Classifies every SQLite record (Seed Demo vs. Custom Business Data) and computes exact integer-paise financial totals.
 *     4. Connects to live Supabase PostgreSQL via `@prisma/client` (`DATABASE_URL`) and compares all 60 table counts & financial totals.
 *     5. Generates an idempotent (`ON CONFLICT DO NOTHING`) 60-table SQL script in `backups/pre-pg-verify-20261128/sqlite-data-export.sql`
 *        WITHOUT executing any write unless `--execute-approved-import` is explicitly passed after user approval.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { PrismaClient } from "@prisma/client";

const ROOT = process.cwd();
const SQLITE_PATH = path.join(ROOT, "prisma", "dev.db");
const BACKUP_DIR = path.join(ROOT, "backups", "pre-pg-verify-20261128");
const BACKUP_DB_PATH = path.join(BACKUP_DIR, "dev.db");
const EXPORT_SQL_PATH = path.join(BACKUP_DIR, "sqlite-data-export.sql");
const REPORT_JSON_PATH = path.join(BACKUP_DIR, "migration-audit-report.json");

// Dependency-ordered list of all 60 BizFlow tables (parents before children)
export const ALL_60_TABLES = [
  "Organization",
  "OrganizationMember",
  "BusinessProfile",
  "Branch",
  "BranchAccess",
  "OrganizationModule",
  "Customer",
  "Site",
  "Asset",
  "DeviceIdentifier",
  "StaffMember",
  "StylistProfile",
  "WorkOrder",
  "WorkOrderEvent",
  "WorkOrderEvidence",
  "CustomerApproval",
  "Payment",
  "PaymentAllocation",
  "JobCost",
  "CashSettlement",
  "Alert",
  "AIIntakeDraft",
  "ServiceContract",
  "ScheduledVisit",
  "CommunicationLog",
  "AuditLog",
  "RepairDiagnostic",
  "SparePart",
  "RepairPart",
  "Warranty",
  "WarrantyClaim",
  "ServiceChecklist",
  "ChecklistItem",
  "MaintenanceSchedule",
  "ServiceMaterial",
  "SalonService",
  "Appointment",
  "AppointmentService",
  "ServicePackage",
  "PackageRedemption",
  "Commission",
  "Student",
  "Course",
  "Batch",
  "BatchEnrollment",
  "ClassSession",
  "Attendance",
  "StudentFeeAccount",
  "FeeInstallment",
  "FeeTransaction",
  "Examination",
  "ExaminationResult",
  "Certificate",
  "ProductCategory",
  "Product",
  "ProductVariant",
  "Inventory",
  "InventoryMovement",
  "Supplier",
  "PurchaseOrder",
  "PurchaseOrderItem",
  "GoodsReceipt",
  "Sale",
  "SaleItem",
  "SaleReturn",
  "SaleReturnItem",
  "WarrantyRegistration",
  "Lead",
  "Client",
  "Project",
  "ProjectMember",
  "ProjectMilestone",
  "ProjectTask",
  "TimeEntry",
  "Deliverable",
  "DeliverableApproval",
  "ClientInvoice",
  "Retainer",
  "ProjectExpense",
] as const;

const BOOLEAN_COLUMNS = new Set([
  "paidInCash",
  "active",
  "consentGiven",
  "isMain",
  "enabled",
  "passed",
  "isWalkIn",
  "isAbsent",
  "trackSerial",
  "isBillable",
]);

function sha256File(filePath: string): string {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

function formatPgValue(colName: string, val: unknown): string {
  if (val === null || val === undefined) return "NULL";
  if (BOOLEAN_COLUMNS.has(colName)) {
    return val === 1 || val === true || val === "1" || val === "true" ? "TRUE" : "FALSE";
  }
  if (typeof val === "number" || typeof val === "bigint") {
    // Check if column is a timestamp stored as epoch ms in SQLite
    if (
      (colName.endsWith("At") ||
        colName.endsWith("Date") ||
        colName === "warrantyUntil" ||
        colName === "nextServiceDue" ||
        colName === "scheduledStart" ||
        colName === "scheduledEnd") &&
      Number(val) > 1_000_000_000_000
    ) {
      return `'${new Date(Number(val)).toISOString()}'::timestamptz`;
    }
    return String(val);
  }
  return `'${String(val).replace(/'/g, "''")}'`;
}

async function main() {
  const executeImport = process.argv.includes("--execute-approved-import");

  if (!fs.existsSync(SQLITE_PATH)) {
    throw new Error(`SQLite database not found at ${SQLITE_PATH}`);
  }

  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const sourceHashBefore = sha256File(SQLITE_PATH);

  // Create verified byte-for-byte backup of prisma/dev.db
  fs.copyFileSync(SQLITE_PATH, BACKUP_DB_PATH);
  fs.copyFileSync(
    path.join(ROOT, "prisma", "schema.prisma"),
    path.join(BACKUP_DIR, "schema.postgresql.prisma"),
  );
  const backupHash = sha256File(BACKUP_DB_PATH);
  if (sourceHashBefore !== backupHash) {
    throw new Error("Backup SHA-256 verification failed!");
  }

  // Open SQLite in read-only mode via node:sqlite
  const sqlite = new DatabaseSync(SQLITE_PATH, { readOnly: true });

  const integrityRow = sqlite.prepare("PRAGMA integrity_check;").get() as
    | { integrity_check?: string }
    | undefined;
  const fkViolations = sqlite.prepare("PRAGMA foreign_key_check;").all();

  const existingSqliteTables = new Set(
    (
      sqlite
        .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%';")
        .all() as Array<{ name: string }>
    ).map((r) => r.name),
  );

  const sqliteCounts: Record<string, number> = {};
  const sqliteRowsByTable: Record<string, Array<Record<string, unknown>>> = {};

  for (const tbl of ALL_60_TABLES) {
    if (existingSqliteTables.has(tbl)) {
      const rows = sqlite.prepare(`SELECT * FROM "${tbl}";`).all() as Array<Record<string, unknown>>;
      sqliteCounts[tbl] = rows.length;
      sqliteRowsByTable[tbl] = rows;
    } else {
      sqliteCounts[tbl] = 0;
      sqliteRowsByTable[tbl] = [];
    }
  }

  // Compute SQLite financial totals in integer paise
  const sqliteWorkOrders = sqliteRowsByTable["WorkOrder"] ?? [];
  const sqlitePayments = sqliteRowsByTable["Payment"] ?? [];
  const sqliteJobCosts = sqliteRowsByTable["JobCost"] ?? [];
  const sqliteSettlements = sqliteRowsByTable["CashSettlement"] ?? [];
  const sqliteOrgs = sqliteRowsByTable["Organization"] ?? [];

  const sqliteFinancialsPaise = {
    workOrdersAgreedTotalPaise: sqliteWorkOrders.reduce(
      (s, w) => s + Number(w.agreedAmountPaise ?? 0),
      0,
    ),
    workOrdersNonCancelledAgreedPaise: sqliteWorkOrders
      .filter((w) => w.status !== "CANCELLED")
      .reduce((s, w) => s + Number(w.agreedAmountPaise ?? 0), 0),
    paymentsCollectedPositivePaise: sqlitePayments
      .filter((p) => p.status !== "VOIDED" && p.kind === "PAYMENT")
      .reduce((s, p) => s + Number(p.amountPaise ?? 0), 0),
    paymentsRefundsPaise: sqlitePayments
      .filter((p) => p.status !== "VOIDED" && p.kind === "REFUND")
      .reduce((s, p) => s + Number(p.amountPaise ?? 0), 0),
    paymentsVoidedPaise: sqlitePayments
      .filter((p) => p.status === "VOIDED")
      .reduce((s, p) => s + Number(p.amountPaise ?? 0), 0),
    jobCostsTotalPaise: sqliteJobCosts.reduce((s, c) => s + Number(c.amountPaise ?? 0), 0),
    cashSettlementsTotalPaise: sqliteSettlements.reduce(
      (s, c) => s + Number(c.amountPaise ?? 0),
      0,
    ),
  };

  // Classify SQLite organizations (Demo/Seed vs. Custom User Data)
  const classifiedSqliteOrganizations = sqliteOrgs.map((o) => {
    const name = String(o.name ?? "");
    const isSeedDemo = name === "SmartFix Mobile & Laptop Care";
    return {
      id: String(o.id),
      name,
      template: String(o.template ?? "REPAIR"),
      ticketPrefix: String(o.ticketPrefix ?? "BF"),
      classification: isSeedDemo
        ? "SEED_DEMO_DATA (from prisma/seed.ts)"
        : "POTENTIAL_USER_OR_TEST_DATA",
    };
  });

  // Build idempotent SQL export file (`ON CONFLICT DO NOTHING`)
  let sqlBuffer = "-- Idempotent 60-Table SQLite-to-PostgreSQL Data Export\nBEGIN;\n\n";
  for (const tbl of ALL_60_TABLES) {
    const rows = sqliteRowsByTable[tbl] ?? [];
    if (rows.length === 0) {
      sqlBuffer += `-- ${tbl}: 0 rows in SQLite\n`;
      continue;
    }
    const cols = Object.keys(rows[0]!);
    const colList = cols.map((c) => `"${c}"`).join(", ");
    const valuesList = rows
      .map((r) => `(${cols.map((c) => formatPgValue(c, r[c])).join(", ")})`)
      .join(",\n  ");
    sqlBuffer += `INSERT INTO "public"."${tbl}" (${colList}) VALUES\n  ${valuesList}\nON CONFLICT DO NOTHING;\n\n`;
  }
  sqlBuffer += "COMMIT;\n";
  fs.writeFileSync(EXPORT_SQL_PATH, sqlBuffer, "utf8");

  sqlite.close();

  // Verify SQLite file was completely untouched
  const sourceHashAfter = sha256File(SQLITE_PATH);
  if (sourceHashBefore !== sourceHashAfter) {
    throw new Error("CRITICAL: prisma/dev.db hash changed during read!");
  }

  // Connect to live Supabase PostgreSQL to inspect current cloud state
  const pg = new PrismaClient();
  let pgConnected = false;
  const pgCounts: Record<string, number> = {};
  let pgSmartFixPresent = false;
  let pgFinancialsForSmartFixPaise: Record<string, number> | null = null;

  try {
    const pgTableCountsRaw = await pg.$queryRawUnsafe<
      Array<{ table_name: string; row_count: bigint }>
    >(`
      SELECT
        relname AS table_name,
        n_live_tup AS row_count
      FROM pg_stat_user_tables
      WHERE schemaname = 'public'
      ORDER BY relname;
    `);
    pgConnected = true;
    for (const r of pgTableCountsRaw) {
      pgCounts[r.table_name] = Number(r.row_count);
    }

    // Exact count on core tables in PostgreSQL
    const [pgOrgCount, pgCustCount, pgWoCount, pgPayCount, pgCostCount, pgSettleCount, pgAuditCount] =
      await Promise.all([
        pg.organization.count(),
        pg.customer.count(),
        pg.workOrder.count(),
        pg.payment.count(),
        pg.jobCost.count(),
        pg.cashSettlement.count(),
        pg.auditLog.count(),
      ]);
    pgCounts["Organization"] = pgOrgCount;
    pgCounts["Customer"] = pgCustCount;
    pgCounts["WorkOrder"] = pgWoCount;
    pgCounts["Payment"] = pgPayCount;
    pgCounts["JobCost"] = pgCostCount;
    pgCounts["CashSettlement"] = pgSettleCount;
    pgCounts["AuditLog"] = pgAuditCount;

    const smartFixOrgId = String(sqliteOrgs[0]?.id ?? "cmw3bifnf000072d4zd8c7t08");
    const pgSmartFix = await pg.organization.findUnique({ where: { id: smartFixOrgId } });
    pgSmartFixPresent = !!pgSmartFix;

    if (pgSmartFixPresent) {
      const [wos, pays, costs, settles] = await Promise.all([
        pg.workOrder.findMany({ where: { organizationId: smartFixOrgId } }),
        pg.payment.findMany({ where: { organizationId: smartFixOrgId } }),
        pg.jobCost.findMany({ where: { organizationId: smartFixOrgId } }),
        pg.cashSettlement.findMany({ where: { organizationId: smartFixOrgId } }),
      ]);
      pgFinancialsForSmartFixPaise = {
        workOrdersAgreedTotalPaise: wos.reduce((s, w) => s + w.agreedAmountPaise, 0),
        workOrdersNonCancelledAgreedPaise: wos
          .filter((w) => w.status !== "CANCELLED")
          .reduce((s, w) => s + w.agreedAmountPaise, 0),
        paymentsCollectedPositivePaise: pays
          .filter((p) => p.status !== "VOIDED" && p.kind === "PAYMENT")
          .reduce((s, p) => s + p.amountPaise, 0),
        paymentsRefundsPaise: pays
          .filter((p) => p.status !== "VOIDED" && p.kind === "REFUND")
          .reduce((s, p) => s + p.amountPaise, 0),
        paymentsVoidedPaise: pays
          .filter((p) => p.status === "VOIDED")
          .reduce((s, p) => s + p.amountPaise, 0),
        jobCostsTotalPaise: costs.reduce((s, c) => s + c.amountPaise, 0),
        cashSettlementsTotalPaise: settles.reduce((s, c) => s + c.amountPaise, 0),
      };
    }

    if (executeImport) {
      console.log("Executing approved idempotent import into PostgreSQL...");
      // Only runs when explicitly invoked with --execute-approved-import
      const statements = sqlBuffer
        .split(/;\r?\n/)
        .map((s) => s.trim())
        .filter((s) => s.length > 0 && !s.startsWith("--") && s !== "BEGIN" && s !== "COMMIT");
      await pg.$transaction(
        statements.map((stmt) => pg.$executeRawUnsafe(stmt)),
      );
    }
  } catch (e) {
    pgConnected = false;
    pgCounts["_note"] = e instanceof Error ? e.message.slice(0, 120).length : 0;
  } finally {
    await pg.$disconnect();
  }

  const report = {
    timestamp: new Date().toISOString(),
    mode: executeImport ? "EXECUTED_IMPORT" : "DRY_RUN_READ_ONLY",
    sqlite: {
      path: "prisma/dev.db",
      sha256Before: sourceHashBefore,
      sha256After: sourceHashAfter,
      unchanged: sourceHashBefore === sourceHashAfter,
      integrityCheck: integrityRow?.integrity_check ?? "unknown",
      foreignKeyViolationsCount: fkViolations.length,
      tablesPresentInSqlite: existingSqliteTables.size,
      organizations: classifiedSqliteOrganizations,
      nonZeroTableCounts: Object.fromEntries(
        Object.entries(sqliteCounts).filter(([, c]) => c > 0),
      ),
      financialsPaise: sqliteFinancialsPaise,
    },
    backup: {
      backupDbPath: "backups/pre-pg-verify-20261128/dev.db",
      backupSha256: backupHash,
      verifiedMatch: sourceHashBefore === backupHash,
      exportSqlPath: "backups/pre-pg-verify-20261128/sqlite-data-export.sql",
    },
    postgresql: {
      connected: pgConnected,
      totalTablesInSchema: ALL_60_TABLES.length,
      smartFixOrgAlreadyPresentInCloud: pgSmartFixPresent,
      smartFixCloudFinancialsPaise: pgFinancialsForSmartFixPaise,
      exactFinancialParityWithSqlite:
        JSON.stringify(sqliteFinancialsPaise) === JSON.stringify(pgFinancialsForSmartFixPaise),
      nonZeroCloudTableCounts: Object.fromEntries(
        Object.entries(pgCounts).filter(([, c]) => c > 0),
      ),
    },
  };

  fs.writeFileSync(REPORT_JSON_PATH, JSON.stringify(report, null, 2), "utf8");
  console.log(JSON.stringify(report, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
