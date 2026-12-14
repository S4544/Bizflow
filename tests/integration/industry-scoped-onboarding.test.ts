import { describe, expect, it } from "vitest";
import { db } from "@/server/db/client";
import { organizationService } from "@/server/services/organization.service";
import {
  BUSINESS_CATEGORIES,
  DEFAULT_CATEGORY_MODULES,
  type BusinessCategory,
} from "@/domain/models/constants";
import {
  categoryForVerticalSlug,
  getIndustryConfig,
} from "@/domain/models/industry-config";
import type { RequestContext } from "@/server/context";

describe("Industry-Scoped Onboarding, Dashboard & Owner-Only Category Control", () => {
  it("configures tailored navigation, search, and quick actions strictly per business category", () => {
    const repair = getIndustryConfig("REPAIR");
    expect(repair.verticalHref).toBe("/verticals/repair");
    expect(repair.visibleNavHrefs).toContain("/work-orders");
    expect(repair.visibleNavHrefs).toContain("/inventory");

    const salon = getIndustryConfig("SALON");
    expect(salon.verticalHref).toBe("/verticals/salon");
    expect(salon.visibleNavHrefs).not.toContain("/work-orders");
    expect(salon.navLabelOverrides["/customers"]).toBe("Clients");
    expect(salon.navLabelOverrides["/staff"]).toBe("Stylists & Team");

    const coaching = getIndustryConfig("COACHING");
    expect(coaching.verticalHref).toBe("/verticals/coaching");
    expect(coaching.visibleNavHrefs).not.toContain("/work-orders");
    expect(coaching.visibleNavHrefs).not.toContain("/inventory");
    expect(coaching.searchTargets.map((s) => s.value)).not.toContain("/inventory");

    const retail = getIndustryConfig("RETAIL");
    expect(retail.verticalHref).toBe("/verticals/retail");
    expect(retail.visibleNavHrefs).toContain("/inventory");
    expect(retail.visibleNavHrefs).not.toContain("/work-orders");
    expect(retail.visibleNavHrefs).not.toContain("/voice-desk");

    const agency = getIndustryConfig("AGENCY");
    expect(agency.verticalHref).toBe("/verticals/agency");
    expect(agency.visibleNavHrefs).not.toContain("/inventory");
    expect(agency.navLabelOverrides["/customers"]).toBe("Clients");

    for (const cat of BUSINESS_CATEGORIES) {
      const cfg = getIndustryConfig(cat);
      expect(categoryForVerticalSlug(cfg.verticalSlug)).toBe(cat);
      expect(cfg.visibleNavHrefs).toContain("/dashboard");
      expect(cfg.visibleNavHrefs).toContain("/customers");
      expect(cfg.visibleNavHrefs).toContain("/staff");
      expect(cfg.visibleNavHrefs).toContain("/settings");
      expect(cfg.visibleNavHrefs).toContain("/money-guard");
    }
  });

  it("persists selected business category & default modules on onboarding and restricts category change strictly to OWNER", async () => {
    const categoriesToTest: BusinessCategory[] = ["SALON", "COACHING", "RETAIL"];

    for (const cat of categoriesToTest) {
      const org = await organizationService.createForUser(`user-ind-${cat.toLowerCase()}`, `Owner ${cat}`, {
        businessName: `Test ${cat} Studio`,
        ownerName: `Owner ${cat}`,
        phone: "9812345678",
        city: "Pune",
        businessCategory: cat,
        businessSubtype: "Specialization",
        ticketPrefix: cat.slice(0, 3),
      });

      expect(org.businessCategory).toBe(cat);

      const savedModules = await db.organizationModule.findMany({
        where: { organizationId: org.id, enabled: true },
      });
      const savedKeys = savedModules.map((m) => m.moduleKey).sort();
      const expectedKeys = [...DEFAULT_CATEGORY_MODULES[cat]].sort();
      expect(savedKeys).toEqual(expectedKeys);
    }

    // Create a Coaching org and verify MANAGER cannot change business category, while OWNER can
    const coachingOrg = await organizationService.createForUser("user-ind-rbac", "Owner Coaching", {
      businessName: "Excel Coaching Academy",
      ownerName: "Owner Coaching",
      phone: "9899887766",
      city: "Nashik",
      businessCategory: "COACHING",
      ticketPrefix: "EXC",
    });

    const managerCtx: RequestContext = {
      organizationId: coachingOrg.id,
      userId: "user-ind-mgr",
      actor: "Manager User (MANAGER)",
      role: "MANAGER",
      membershipId: null,
    };

    const ownerCtx: RequestContext = {
      organizationId: coachingOrg.id,
      userId: "user-ind-rbac",
      actor: "Owner Coaching (OWNER)",
      role: "OWNER",
      membershipId: null,
    };

    // MANAGER must be blocked even though MANAGER has settings:manage
    await expect(
      organizationService.switchBusinessCategory(managerCtx, {
        businessCategory: "RETAIL",
        businessSubtype: "General Retail & Supermarket",
      }),
    ).rejects.toThrow(/only the organization OWNER/i);

    // Confirm category stayed COACHING
    const unchanged = await db.organization.findUniqueOrThrow({ where: { id: coachingOrg.id } });
    expect(unchanged.businessCategory).toBe("COACHING");

    // OWNER can explicitly change category in Settings with audit trail preserved
    const updated = await organizationService.switchBusinessCategory(ownerCtx, {
      businessCategory: "AGENCY",
      businessSubtype: "Software & IT Consulting Studio",
    });
    expect(updated.businessCategory).toBe("AGENCY");

    const audit = await db.auditLog.findFirst({
      where: {
        organizationId: coachingOrg.id,
        action: "BUSINESS_CATEGORY_CHANGED",
      },
    });
    expect(audit).not.toBeNull();
    expect(audit?.detail).toContain("AGENCY");
  });
});
