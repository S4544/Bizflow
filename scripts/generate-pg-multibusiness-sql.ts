import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();

const basePart = fs
  .readFileSync("backups/phase2-20261114-143455/schema.prisma", "utf8")
  .replace('provider = "sqlite"', 'provider  = "postgresql"\n  directUrl = env("DIRECT_URL")')
  .replace(
    /ticketPrefix\s+String\s+@default\("BF"\)/,
    'ticketPrefix  String   @default("BF")\n  nextTicketSeq Int      @default(1000)',
  )
  .replace(
    /paidAt\s+DateTime\s+@default\(now\(\)\)/,
    'idempotencyKey String?\n  paidAt         DateTime  @default(now())',
  )
  .replace(
    /@@index\(\[organizationId, workOrderId\]\)\r?\n\s*@@index\(\[organizationId, customerId\]\)\r?\n\s*@@index\(\[organizationId, technicianId, method\]\)/,
    '@@unique([organizationId, idempotencyKey])\n  @@index([organizationId, workOrderId])\n  @@index([organizationId, customerId])\n  @@index([organizationId, technicianId, method])',
  );

const tmpBasePg = path.join(rootDir, "prisma", "_tmp_base_pg.prisma");
fs.writeFileSync(tmpBasePg, basePart, "utf8");

const NEW_TABLES = [
  "Branch",
  "BranchAccess",
  "OrganizationModule",
  "PaymentAllocation",
  "DeviceIdentifier",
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
  "StylistProfile",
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
];

try {
  const pgDiff = execSync(
    `npx prisma migrate diff --from-schema-datamodel "${tmpBasePg}" --to-schema-datamodel "prisma/schema.prisma" --script`,
    { encoding: "utf8" },
  );

  const rlsLines: string[] = [
    "\n-- ============================================================================",
    "-- ROW LEVEL SECURITY (RLS) & ROLE GRANTS FOR ALL 40 NEW MULTI-BUSINESS TABLES",
    "-- ============================================================================\n",
  ];

  for (const tbl of NEW_TABLES) {
    const pPrefix = tbl.toLowerCase();
    rlsLines.push(`ALTER TABLE "public"."${tbl}" ENABLE ROW LEVEL SECURITY;`);
    rlsLines.push(`REVOKE ALL ON TABLE "public"."${tbl}" FROM anon;`);
    rlsLines.push(
      `GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "public"."${tbl}" TO authenticated, service_role;`,
    );
    rlsLines.push(`
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'bizflow_app') THEN
    EXECUTE format('GRANT ALL PRIVILEGES ON TABLE "public".%I TO bizflow_app;', '${tbl}');
  END IF;
END $$;`);

    rlsLines.push(`
CREATE POLICY "${pPrefix}_select" ON "public"."${tbl}"
  FOR SELECT TO authenticated
  USING (app_private.is_org_member("organizationId"));

CREATE POLICY "${pPrefix}_insert" ON "public"."${tbl}"
  FOR INSERT TO authenticated
  WITH CHECK (app_private.is_org_member("organizationId"));

CREATE POLICY "${pPrefix}_update" ON "public"."${tbl}"
  FOR UPDATE TO authenticated
  USING (app_private.is_org_member("organizationId"))
  WITH CHECK (app_private.is_org_member("organizationId"));

CREATE POLICY "${pPrefix}_delete" ON "public"."${tbl}"
  FOR DELETE TO authenticated
  USING (app_private.org_role("organizationId") IN ('OWNER', 'MANAGER'));
`);
  }

  // Add covering index for organizationId on tables where organizationId wasn't leading an index
  const extraFkIndexes = [
    `CREATE INDEX IF NOT EXISTS "BranchAccess_organizationId_idx" ON "public"."BranchAccess"("organizationId");`,
    `CREATE INDEX IF NOT EXISTS "WarrantyClaim_claimWorkOrderId_idx" ON "public"."WarrantyClaim"("claimWorkOrderId");`,
    `CREATE INDEX IF NOT EXISTS "ServiceChecklist_visitId_idx" ON "public"."ServiceChecklist"("visitId");`,
    `CREATE INDEX IF NOT EXISTS "ServiceChecklist_completedById_idx" ON "public"."ServiceChecklist"("completedById");`,
    `CREATE INDEX IF NOT EXISTS "MaintenanceSchedule_generatedWorkOrderId_idx" ON "public"."MaintenanceSchedule"("generatedWorkOrderId");`,
    `CREATE INDEX IF NOT EXISTS "Certificate_organizationId_idx" ON "public"."Certificate"("organizationId");`,
    `CREATE INDEX IF NOT EXISTS "ProductVariant_organizationId_idx" ON "public"."ProductVariant"("organizationId");`,
    `CREATE INDEX IF NOT EXISTS "GoodsReceipt_organizationId_idx" ON "public"."GoodsReceipt"("organizationId");`,
    `CREATE INDEX IF NOT EXISTS "SaleReturn_organizationId_idx" ON "public"."SaleReturn"("organizationId");`,
    `CREATE INDEX IF NOT EXISTS "SaleReturnItem_organizationId_idx" ON "public"."SaleReturnItem"("organizationId");`,
    `CREATE INDEX IF NOT EXISTS "ProjectMember_organizationId_idx" ON "public"."ProjectMember"("organizationId");`,
    `CREATE INDEX IF NOT EXISTS "DeliverableApproval_organizationId_idx" ON "public"."DeliverableApproval"("organizationId");`,
  ];

  const finalSql = pgDiff + "\n" + extraFkIndexes.join("\n") + "\n" + rlsLines.join("\n");
  const outPath = path.join(rootDir, "backups", "20261126_multibusiness_pg_rls.sql");
  fs.writeFileSync(outPath, finalSql, "utf8");
  console.log("Generated PostgreSQL migration + RLS script:", outPath);
} finally {
  if (fs.existsSync(tmpBasePg)) fs.unlinkSync(tmpBasePg);
}
