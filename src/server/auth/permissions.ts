import { AppError } from "@/lib/errors";
import type { StaffRole } from "@/domain/models/constants";

export type Permission =
  | "dashboard:view"
  | "customer:write"
  | "work_order:write"
  | "work_order:status"
  | "work_order:ack"
  | "evidence:write"
  | "evidence:read"
  | "inventory:read"
  | "inventory:write"
  | "pos:bill"
  | "coaching:academic"
  | "agency:time_log"
  | "money:record_payment"
  | "money:void_payment"
  | "money:add_cost"
  | "money:settle_cash"
  | "alert:resolve"
  | "intake:use"
  | "staff:manage"
  | "settings:manage"
  | "reports:view"
  | "data:export"
  | "data:reset";

const ALL_PERMISSIONS: Permission[] = [
  "dashboard:view",
  "customer:write",
  "work_order:write",
  "work_order:status",
  "work_order:ack",
  "evidence:write",
  "evidence:read",
  "inventory:read",
  "inventory:write",
  "pos:bill",
  "coaching:academic",
  "agency:time_log",
  "money:record_payment",
  "money:void_payment",
  "money:add_cost",
  "money:settle_cash",
  "alert:resolve",
  "intake:use",
  "staff:manage",
  "settings:manage",
  "reports:view",
  "data:export",
  "data:reset",
];

/**
 * Explicit server-side RBAC matrix:
 * - OWNER: Full workspace control including destructive demo reset and data export.
 * - MANAGER: Operations, finance (voiding, settlements), staff, and settings, without demo reset.
 * - STAFF: General operations (customers, jobs, inventory, POS, coaching, agency time, payments, costs, alerts, intake, reports), no void/settle/admin.
 * - RECEPTIONIST: Front-desk intake, customers, work orders, POS billing, coaching academic entry, payments, and evidence; no inventory write/costs/voids/settle/reports/admin.
 * - TECHNICIAN: Field/bench work order execution, stylist/faculty/project member execution, evidence, costs, payments, and intake; no void/settle/reports/admin.
 */
export const ROLE_PERMISSIONS: Record<StaffRole, ReadonlySet<Permission>> = {
  OWNER: new Set(ALL_PERMISSIONS),
  MANAGER: new Set(ALL_PERMISSIONS.filter((p) => p !== "data:reset")),
  STAFF: new Set([
    "dashboard:view",
    "customer:write",
    "work_order:write",
    "work_order:status",
    "work_order:ack",
    "evidence:write",
    "evidence:read",
    "inventory:read",
    "inventory:write",
    "pos:bill",
    "coaching:academic",
    "agency:time_log",
    "money:record_payment",
    "money:add_cost",
    "alert:resolve",
    "intake:use",
    "reports:view",
  ]),
  RECEPTIONIST: new Set([
    "dashboard:view",
    "customer:write",
    "work_order:write",
    "work_order:status",
    "work_order:ack",
    "evidence:write",
    "evidence:read",
    "inventory:read",
    "pos:bill",
    "coaching:academic",
    "money:record_payment",
    "intake:use",
  ]),
  TECHNICIAN: new Set([
    "dashboard:view",
    "work_order:write",
    "work_order:status",
    "evidence:write",
    "evidence:read",
    "inventory:read",
    "coaching:academic",
    "agency:time_log",
    "money:record_payment",
    "money:add_cost",
    "intake:use",
  ]),
};

export function normalizeStaffRole(raw: string | null | undefined): StaffRole {
  if (raw === "OWNER" || raw === "MANAGER" || raw === "STAFF" || raw === "RECEPTIONIST" || raw === "TECHNICIAN") {
    return raw;
  }
  return "TECHNICIAN";
}

export function hasPermission(role: StaffRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.has(permission) ?? false;
}

export function assertPermission(
  ctx: { role: StaffRole },
  permission: Permission,
): void {
  if (!hasPermission(ctx.role, permission)) {
    throw new AppError(
      `Forbidden: role ${ctx.role} does not have permission '${permission}'.`,
      "FORBIDDEN",
    );
  }
}
