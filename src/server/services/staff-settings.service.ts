import { db } from "../db/client";
import { AppError } from "@/lib/errors";
import { getTemplate } from "@/templates";
import { normalizePhone } from "@/domain/validations/phone";
import { entityIdSchema, settingsSchema, staffSchema, templateSelectionSchema } from "../validation/schemas";
import { appendAudit } from "../repositories/events.repository";
import { assertPermission } from "../auth/permissions";
import type { RequestContext } from "../context";

export const staffService = {
  async list(ctx: RequestContext) {
    const rows = await db.staffMember.findMany({
      where: { organizationId: ctx.organizationId },
      orderBy: [{ active: "desc" }, { name: "asc" }],
      include: { workOrders: { select: { id: true, status: true, template: true } } },
    });
    return rows.map((s) => ({
      ...s,
      assignedActive: s.workOrders.filter((w) => !getTemplate(w.template).closedStatuses.includes(w.status)).length,
      assignedTotal: s.workOrders.length,
    }));
  },
  async listTechnicians(ctx: RequestContext) {
    return db.staffMember.findMany({
      where: { organizationId: ctx.organizationId, role: "TECHNICIAN" },
      orderBy: { name: "asc" },
    });
  },
  async create(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "staff:manage");
    const input = staffSchema.parse(raw);
    const s = await db.staffMember.create({
      data: { ...input, phone: input.phone ? normalizePhone(input.phone) : "", joiningDate: input.joiningDate ?? new Date(), organizationId: ctx.organizationId },
    });
    await appendAudit(db, { organizationId: ctx.organizationId, action: "STAFF_CREATED", entityType: "StaffMember", entityId: s.id, actor: ctx.actor, detail: `${s.name} (${s.role})` });
    return s;
  },
  async update(ctx: RequestContext, rawId: string, raw: unknown) {
    assertPermission(ctx, "staff:manage");
    const id = entityIdSchema.parse(rawId);
    const input = staffSchema.parse(raw);
    const ex = await db.staffMember.findFirst({ where: { id, organizationId: ctx.organizationId } });
    if (!ex) throw new AppError("Staff member not found.", "NOT_FOUND");
    const s = await db.staffMember.update({
      where: { id },
      data: { ...input, phone: input.phone ? normalizePhone(input.phone) : "", joiningDate: input.joiningDate ?? ex.joiningDate },
    });
    await appendAudit(db, { organizationId: ctx.organizationId, action: "STAFF_UPDATED", entityType: "StaffMember", entityId: id, actor: ctx.actor, detail: `${s.name} (${s.role}, ${s.active ? "active" : "inactive"})` });
    return s;
  },
};

export const settingsService = {
  async get(ctx: RequestContext) {
    return db.organization.findUniqueOrThrow({ where: { id: ctx.organizationId }, include: { profile: true } });
  },
  async update(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "settings:manage");
    const i = settingsSchema.parse(raw);
    await db.$transaction(async (tx) => {
      await tx.organization.update({ where: { id: ctx.organizationId }, data: { name: i.businessName, template: i.template, ticketPrefix: i.ticketPrefix } });
      await tx.businessProfile.upsert({
        where: { organizationId: ctx.organizationId },
        create: { organizationId: ctx.organizationId, businessName: i.businessName, ownerName: i.ownerName, phone: i.phone, email: i.email, address: i.address, city: i.city, state: i.state, logoUrl: i.logoUrl, currency: i.currency, language: i.language, dateFormat: i.dateFormat, defaultWorkflow: i.defaultWorkflow },
        update: { businessName: i.businessName, ownerName: i.ownerName, phone: i.phone, email: i.email, address: i.address, city: i.city, state: i.state, logoUrl: i.logoUrl, currency: i.currency, language: i.language, dateFormat: i.dateFormat, defaultWorkflow: i.defaultWorkflow },
      });
      await appendAudit(tx, { organizationId: ctx.organizationId, action: "SETTINGS_UPDATED", entityType: "BusinessProfile", actor: ctx.actor, detail: `template=${i.template}` });
    });
  },
  /** Switching the template only changes defaults for NEW jobs; existing records are untouched. */
  async setTemplate(ctx: RequestContext, rawTemplate: string) {
    assertPermission(ctx, "settings:manage");
    const templateId = templateSelectionSchema.parse(rawTemplate);
    const t = getTemplate(templateId);
    await db.organization.update({ where: { id: ctx.organizationId }, data: { template: t.id } });
    await appendAudit(db, { organizationId: ctx.organizationId, action: "TEMPLATE_CHANGED", entityType: "Organization", entityId: ctx.organizationId, actor: ctx.actor, detail: t.id });
  },
  async exportAll(ctx: RequestContext) {
    assertPermission(ctx, "data:export");
    const org = ctx.organizationId;
    const where = { organizationId: org };
    const [profile, customers, assets, sites, staff, workOrders, events, evidence, approvals, payments, jobCosts, settlements, alerts, auditLogs] = await Promise.all([
      db.businessProfile.findUnique({ where: { organizationId: org } }),
      db.customer.findMany({ where }), db.asset.findMany({ where }), db.site.findMany({ where }), db.staffMember.findMany({ where }),
      db.workOrder.findMany({ where }), db.workOrderEvent.findMany({ where }), db.workOrderEvidence.findMany({ where }),
      db.customerApproval.findMany({ where }), db.payment.findMany({ where }), db.jobCost.findMany({ where }),
      db.cashSettlement.findMany({ where }), db.alert.findMany({ where }), db.auditLog.findMany({ where }),
    ]);
    await appendAudit(db, { organizationId: org, action: "DATA_EXPORTED", entityType: "Organization", entityId: org, actor: ctx.actor });
    return { exportedAt: new Date().toISOString(), note: "Local demo export. Contains customer and financial data.", profile, customers, assets, sites, staff, workOrders, events, evidence, approvals, payments, jobCosts, settlements, alerts, auditLogs };
  },
};
