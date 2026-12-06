import { describe, it, expect } from "vitest";
import { AppError } from "@/lib/errors";
import {
  assertPermission,
  hasPermission,
  normalizeStaffRole,
} from "@/server/auth/permissions";

describe("Phase 3 M3 — Server-Side RBAC Matrix", () => {
  it("normalizes unknown roles safely to least-privileged TECHNICIAN", () => {
    expect(normalizeStaffRole("OWNER")).toBe("OWNER");
    expect(normalizeStaffRole("STAFF")).toBe("STAFF");
    expect(normalizeStaffRole("RECEPTIONIST")).toBe("RECEPTIONIST");
    expect(normalizeStaffRole("SUPERADMIN")).toBe("TECHNICIAN");
    expect(normalizeStaffRole(null)).toBe("TECHNICIAN");
  });

  it("enforces distinct permissions for OWNER, MANAGER, STAFF, RECEPTIONIST, and TECHNICIAN", () => {
    // OWNER vs MANAGER
    expect(hasPermission("OWNER", "data:reset")).toBe(true);
    expect(hasPermission("MANAGER", "data:reset")).toBe(false);
    expect(hasPermission("MANAGER", "money:void_payment")).toBe(true);
    expect(hasPermission("MANAGER", "money:settle_cash")).toBe(true);
    expect(hasPermission("MANAGER", "staff:manage")).toBe(true);

    // STAFF vs RECEPTIONIST distinction
    expect(hasPermission("STAFF", "money:add_cost")).toBe(true);
    expect(hasPermission("STAFF", "alert:resolve")).toBe(true);
    expect(hasPermission("STAFF", "reports:view")).toBe(true);
    expect(hasPermission("RECEPTIONIST", "money:add_cost")).toBe(false);
    expect(hasPermission("RECEPTIONIST", "alert:resolve")).toBe(false);
    expect(hasPermission("RECEPTIONIST", "reports:view")).toBe(false);
    expect(hasPermission("RECEPTIONIST", "work_order:ack")).toBe(true);

    // Neither STAFF, RECEPTIONIST, nor TECHNICIAN can void, settle, or manage admin settings
    for (const role of ["STAFF", "RECEPTIONIST", "TECHNICIAN"] as const) {
      expect(hasPermission(role, "money:void_payment")).toBe(false);
      expect(hasPermission(role, "money:settle_cash")).toBe(false);
      expect(hasPermission(role, "staff:manage")).toBe(false);
      expect(hasPermission(role, "settings:manage")).toBe(false);
      expect(hasPermission(role, "data:export")).toBe(false);
      expect(hasPermission(role, "data:reset")).toBe(false);
    }

    // TECHNICIAN operational capabilities
    expect(hasPermission("TECHNICIAN", "work_order:status")).toBe(true);
    expect(hasPermission("TECHNICIAN", "evidence:write")).toBe(true);
    expect(hasPermission("TECHNICIAN", "money:add_cost")).toBe(true);
    expect(hasPermission("TECHNICIAN", "work_order:ack")).toBe(false);
  });

  it("throws AppError FORBIDDEN when assertPermission fails", () => {
    expect(() => assertPermission({ role: "TECHNICIAN" }, "money:void_payment")).toThrow(AppError);
    try {
      assertPermission({ role: "RECEPTIONIST" }, "staff:manage");
    } catch (e) {
      expect(e).toBeInstanceOf(AppError);
      expect((e as AppError).code).toBe("FORBIDDEN");
    }
  });
});
