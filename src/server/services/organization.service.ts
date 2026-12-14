import "server-only";
import { db } from "../db/client";
import { AppError } from "@/lib/errors";
import { normalizePhone } from "@/domain/validations/phone";
import {
  DEFAULT_CATEGORY_MODULES,
  defaultTemplateForCategory,
  type BusinessCategory,
  type ModuleKey,
} from "@/domain/models/constants";
import { assertPermission } from "../auth/permissions";
import { appendAudit } from "../repositories/events.repository";
import {
  branchSchema,
  entityIdSchema,
  organizationOnboardingSchema,
  switchBusinessCategorySchema,
  toggleModuleSchema,
} from "../validation/schemas";
import type { RequestContext } from "../context";

export const organizationService = {
  /**
   * Creates a new business workspace and binds the creating user as OWNER.
   * Atomic transaction: Organization + BusinessProfile + Main Branch + OrganizationMember + StaffMember + OrganizationModules + AuditLog.
   */
  async createForUser(userId: string, actor: string, raw: unknown) {
    if (!userId) throw new AppError("Authentication required.", "UNAUTHORIZED");
    const input = organizationOnboardingSchema.parse(raw);
    const phone = input.phone ? normalizePhone(input.phone) : "";
    const category: BusinessCategory = input.businessCategory ?? "REPAIR";
    const resolvedTemplate =
      input.template && input.template !== "REPAIR"
        ? input.template
        : defaultTemplateForCategory(category);

    const modulesToEnable: readonly ModuleKey[] =
      input.enabledModules && input.enabledModules.length > 0
        ? input.enabledModules
        : DEFAULT_CATEGORY_MODULES[category];

    return db.$transaction(async (tx) => {
      const org = await tx.organization.create({
        data: {
          name: input.businessName,
          template: resolvedTemplate,
          businessCategory: category,
          businessSubtype: input.businessSubtype || "",
          ticketPrefix: input.ticketPrefix,
        },
      });

      await tx.businessProfile.create({
        data: {
          organizationId: org.id,
          businessName: input.businessName,
          ownerName: input.ownerName,
          phone,
          address: input.address || "",
          city: input.city,
          state: input.state || "",
          defaultWorkflow: resolvedTemplate,
        },
      });

      const mainBranch = await tx.branch.create({
        data: {
          organizationId: org.id,
          code: "MAIN",
          name: input.branchName || `${input.businessName} — Main Branch`,
          phone,
          address: input.address || "",
          city: input.city,
          state: input.state || "",
          isMain: true,
          active: true,
        },
      });

      const member = await tx.organizationMember.create({
        data: {
          organizationId: org.id,
          userRef: userId,
          role: "OWNER",
        },
      });

      await tx.branchAccess.create({
        data: {
          organizationId: org.id,
          memberId: member.id,
          branchId: mainBranch.id,
        },
      });

      await tx.staffMember.create({
        data: {
          organizationId: org.id,
          name: input.ownerName,
          phone,
          role: "OWNER",
          active: true,
        },
      });

      for (const modKey of modulesToEnable) {
        await tx.organizationModule.create({
          data: {
            organizationId: org.id,
            moduleKey: modKey,
            enabled: true,
          },
        });
      }

      await appendAudit(tx, {
        organizationId: org.id,
        action: "ORGANIZATION_CREATED",
        entityType: "Organization",
        entityId: org.id,
        actor,
        detail: `${org.name} (${category} · ${org.template})`,
      });

      return org;
    });
  },

  /**
   * Verifies that the authenticated user is a member of the target organization before switching.
   */
  async switchForUser(userId: string, rawOrganizationId: string) {
    if (!userId) throw new AppError("Authentication required.", "UNAUTHORIZED");
    const organizationId = entityIdSchema.parse(rawOrganizationId);
    const membership = await db.organizationMember.findUnique({
      where: {
        organizationId_userRef: {
          organizationId,
          userRef: userId,
        },
      },
    });
    if (!membership) {
      throw new AppError("Forbidden: you do not have access to this workspace.", "FORBIDDEN");
    }
    return membership.organizationId;
  },

  async createBranch(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "settings:manage");
    const input = branchSchema.parse(raw);
    const existing = await db.branch.findUnique({
      where: {
        organizationId_code: {
          organizationId: ctx.organizationId,
          code: input.code,
        },
      },
    });
    if (existing) {
      throw new AppError(`Branch code ${input.code} already exists in this workspace.`, "CONFLICT");
    }
    const branch = await db.branch.create({
      data: {
        organizationId: ctx.organizationId,
        code: input.code,
        name: input.name,
        phone: input.phone ? normalizePhone(input.phone) : "",
        address: input.address,
        city: input.city,
        state: input.state,
        isMain: input.isMain,
      },
    });
    await appendAudit(db, {
      organizationId: ctx.organizationId,
      action: "BRANCH_CREATED",
      entityType: "Branch",
      entityId: branch.id,
      actor: ctx.actor,
      detail: `${branch.code} (${branch.name})`,
    });
    return branch;
  },

  listBranches(ctx: RequestContext) {
    return db.branch.findMany({
      where: { organizationId: ctx.organizationId },
      orderBy: [{ isMain: "desc" }, { createdAt: "asc" }],
    });
  },

  async toggleModule(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "settings:manage");
    const input = toggleModuleSchema.parse(raw);
    const mod = await db.organizationModule.upsert({
      where: {
        organizationId_moduleKey: {
          organizationId: ctx.organizationId,
          moduleKey: input.moduleKey,
        },
      },
      update: { enabled: input.enabled },
      create: {
        organizationId: ctx.organizationId,
        moduleKey: input.moduleKey,
        enabled: input.enabled,
      },
    });
    await appendAudit(db, {
      organizationId: ctx.organizationId,
      action: "MODULE_TOGGLED",
      entityType: "OrganizationModule",
      entityId: mod.id,
      actor: ctx.actor,
      detail: `${input.moduleKey} -> ${input.enabled ? "ENABLED" : "DISABLED"}`,
    });
    return mod;
  },

  listModules(ctx: RequestContext) {
    return db.organizationModule.findMany({
      where: { organizationId: ctx.organizationId },
      orderBy: { moduleKey: "asc" },
    });
  },

  /**
   * Non-destructively switches an organization's primary business category and enables
   * that category's default modules without deleting any existing operational records.
   * Restricted strictly to the organization OWNER as an explicit controlled settings action.
   */
  async switchBusinessCategory(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "settings:manage");
    if (ctx.role !== "OWNER") {
      throw new AppError(
        "Forbidden: only the organization OWNER can change the primary business category.",
        "FORBIDDEN",
      );
    }
    const input = switchBusinessCategorySchema.parse(raw);
    const recommendedTemplate = defaultTemplateForCategory(input.businessCategory);
    const defaultMods = DEFAULT_CATEGORY_MODULES[input.businessCategory];

    return db.$transaction(async (tx) => {
      const updated = await tx.organization.update({
        where: { id: ctx.organizationId },
        data: {
          businessCategory: input.businessCategory,
          businessSubtype: input.businessSubtype,
          template: recommendedTemplate,
        },
      });

      for (const modKey of defaultMods) {
        await tx.organizationModule.upsert({
          where: {
            organizationId_moduleKey: {
              organizationId: ctx.organizationId,
              moduleKey: modKey,
            },
          },
          update: { enabled: true },
          create: {
            organizationId: ctx.organizationId,
            moduleKey: modKey,
            enabled: true,
          },
        });
      }

      await appendAudit(tx, {
        organizationId: ctx.organizationId,
        action: "BUSINESS_CATEGORY_CHANGED",
        entityType: "Organization",
        entityId: ctx.organizationId,
        actor: ctx.actor,
        detail: `${input.businessCategory}${input.businessSubtype ? " · " + input.businessSubtype : ""}`,
      });

      return updated;
    });
  },
};
