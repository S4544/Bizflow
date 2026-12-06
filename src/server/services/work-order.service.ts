import { db } from "../db/client";
import { AppError } from "@/lib/errors";
import { normalizePhone } from "@/domain/validations/phone";
import { estimatedProfit, formatINR, outstandingBalance, totalCollected, totalCosts } from "@/domain/calculations/money";
import { getTemplate, isStatusValid, statusLabel } from "@/templates";
import { appendEvent } from "../repositories/events.repository";
import { respondApprovalSchema, statusChangeSchema, workOrderSchema, workOrderUpdateSchema, noteSchema } from "../validation/schemas";
import { assertPermission } from "../auth/permissions";
import { Prisma } from "@prisma/client";
import type { z } from "zod";
import type { RequestContext } from "../context";
import type { Tx } from "../repositories/events.repository";

const ASSIGNABLE_ROLES = ["TECHNICIAN", "MANAGER", "OWNER"];

void normalizePhone;

export interface WorkOrderListQuery {
  q?: string;
  status?: string;
  template?: string;
  technicianId?: string;
  sort?: "createdAt" | "ticketNumber" | "status" | "agreedAmountPaise" | "expectedCompletionAt";
  dir?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}

async function nextTicket(tx: Tx, organizationId: string, prefix: string): Promise<string> {
  const rows = await tx.workOrder.findMany({
    where: { organizationId, ticketNumber: { startsWith: `${prefix}-` } },
    select: { ticketNumber: true },
  });
  let max = 1000;
  for (const r of rows) {
    const n = Number(r.ticketNumber.slice(prefix.length + 1));
    if (Number.isInteger(n) && n > max) max = n;
  }
  return `${prefix}-${max + 1}`;
}

export const workOrderService = {
  async list(ctx: RequestContext, query: WorkOrderListQuery = {}) {
    const page = Math.max(1, query.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, query.pageSize ?? 10));
    const where: Prisma.WorkOrderWhereInput = { organizationId: ctx.organizationId };
    if (query.status) where.status = query.status;
    if (query.template) where.template = query.template;
    if (query.technicianId) where.technicianId = query.technicianId;
    if (query.q) {
      const q = query.q.trim();
      where.OR = [
        { ticketNumber: { contains: q } },
        { title: { contains: q } },
        { customer: { fullName: { contains: q } } },
        { customer: { phone: { contains: q.replace(/\D/g, "") || "__none__" } } },
      ];
    }
    const sortKey = query.sort ?? "createdAt";
    const [total, rows] = await Promise.all([
      db.workOrder.count({ where }),
      db.workOrder.findMany({
        where,
        orderBy: { [sortKey]: query.dir ?? "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { customer: true, technician: true, payments: true },
      }),
    ]);
    return {
      total,
      page,
      pageSize,
      pageCount: Math.max(1, Math.ceil(total / pageSize)),
      rows: rows.map((w) => ({
        ...w,
        collectedPaise: totalCollected(w.payments),
        outstandingPaise: outstandingBalance(w.agreedAmountPaise, w.payments),
      })),
    };
  },

  async get(ctx: RequestContext, id: string) {
    const w = await db.workOrder.findFirst({
      where: { id, organizationId: ctx.organizationId },
      include: {
        customer: true,
        site: true,
        asset: true,
        technician: true,
        payments: { orderBy: { paidAt: "asc" }, include: { technician: true } },
        jobCosts: { orderBy: { createdAt: "asc" } },
        evidence: { orderBy: { createdAt: "asc" } },
        approvals: { orderBy: { requestedAt: "asc" } },
        events: { orderBy: { createdAt: "asc" } },
      },
    });
    if (!w) return null;
    return {
      ...w,
      collectedPaise: totalCollected(w.payments),
      outstandingPaise: outstandingBalance(w.agreedAmountPaise, w.payments),
      costsPaise: totalCosts(w.jobCosts),
      estimatedProfitPaise: estimatedProfit(w.agreedAmountPaise, w.jobCosts),
    };
  },

  async createInTx(tx: Tx, ctx: RequestContext, input: z.infer<typeof workOrderSchema>, source = "WEB") {
    const customer = await tx.customer.findFirst({ where: { id: input.customerId, organizationId: ctx.organizationId } });
    if (!customer) throw new AppError("Selected customer does not exist.", "NOT_FOUND");

    let technicianName: string | null = null;
    if (input.technicianId) {
      const tech = await tx.staffMember.findFirst({
        where: { id: input.technicianId, organizationId: ctx.organizationId, active: true, role: { in: ASSIGNABLE_ROLES } },
      });
      if (!tech) throw new AppError("Selected technician does not exist, is inactive, or cannot be assigned jobs.", "NOT_FOUND");
      technicianName = tech.name;
    }

    const org = await tx.organization.findUniqueOrThrow({ where: { id: ctx.organizationId } });
    let ticketNumber: string;
    if (input.ticketNumber) {
      const dup = await tx.workOrder.findUnique({ where: { organizationId_ticketNumber: { organizationId: ctx.organizationId, ticketNumber: input.ticketNumber } } });
      if (dup) throw new AppError(`Ticket number ${input.ticketNumber} already exists.`, "CONFLICT");
      ticketNumber = input.ticketNumber;
    } else {
      ticketNumber = await nextTicket(tx, ctx.organizationId, org.ticketPrefix);
    }

    const tpl = getTemplate(input.template);
    let assetId: string | undefined;
    if (input.assetKind) {
      const asset = await tx.asset.create({
        data: {
          organizationId: ctx.organizationId,
          customerId: customer.id,
          kind: input.assetKind,
          brand: input.assetBrand,
          model: input.assetModel,
          serialNumber: input.assetSerial,
        },
      });
      assetId = asset.id;
    }
    let siteId: string | undefined;
    if (input.siteAddress) {
      const site = await tx.site.create({
        data: { organizationId: ctx.organizationId, customerId: customer.id, label: "Service site", address: input.siteAddress, city: customer.city },
      });
      siteId = site.id;
    }

    const initialStatus = tpl.statuses[0].id;
    const wo = await tx.workOrder.create({
      data: {
        organizationId: ctx.organizationId,
        ticketNumber,
        template: tpl.id,
        workType: tpl.workType,
        workMode: input.workMode,
        customerId: customer.id,
        siteId,
        assetId,
        technicianId: input.technicianId,
        title: input.title,
        reportedIssue: input.reportedIssue,
        diagnosis: input.diagnosis,
        workPerformed: input.workPerformed,
        partsUsed: input.partsUsed,
        priority: input.priority,
        agreedAmountPaise: input.agreedAmount,
        status: initialStatus,
        scheduledAt: input.scheduledAt,
        expectedCompletionAt: input.expectedCompletionAt,
        language: input.language,
      },
    });

    const base = { organizationId: ctx.organizationId, workOrderId: wo.id, actor: ctx.actor, source };
    await appendEvent(tx, { ...base, type: "JOB_CREATED", description: `Job ${ticketNumber} created for ${customer.fullName} (${statusLabel(tpl.id, initialStatus)}).` });
    if (input.reportedIssue) await appendEvent(tx, { ...base, type: "COMPLAINT_RECORDED", description: `Customer complaint: ${input.reportedIssue}` });
    if (technicianName) await appendEvent(tx, { ...base, type: "TECHNICIAN_ASSIGNED", description: `Assigned to ${technicianName}.`, relatedType: "StaffMember", relatedId: input.technicianId });
    if (input.scheduledAt) await appendEvent(tx, { ...base, type: "FOLLOW_UP_SCHEDULED", description: `Scheduled for ${input.scheduledAt.toDateString()}.` });
    return wo;
  },

  async create(ctx: RequestContext, raw: unknown, source = "WEB") {
    assertPermission(ctx, "work_order:write");
    const input = workOrderSchema.parse(raw);
    const maxAttempts = input.ticketNumber ? 1 : 3;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await db.$transaction((tx) => workOrderService.createInTx(tx, ctx, input, source));
      } catch (e) {
        const isTicketConflict =
          !input.ticketNumber &&
          e instanceof Prisma.PrismaClientKnownRequestError &&
          e.code === "P2002";
        if (!isTicketConflict || attempt === maxAttempts) throw e;
      }
    }
    throw new AppError("Could not allocate a unique ticket number. Please try again.");
  },

  async update(ctx: RequestContext, id: string, raw: unknown) {
    assertPermission(ctx, "work_order:write");
    const input = workOrderUpdateSchema.parse(raw);
    return db.$transaction(async (tx) => {
      const existing = await tx.workOrder.findFirst({ where: { id, organizationId: ctx.organizationId } });
      if (!existing) throw new AppError("Work order not found.", "NOT_FOUND");
      let technicianName: string | null = null;
      if (input.technicianId) {
        const tech = await tx.staffMember.findFirst({
          where: { id: input.technicianId, organizationId: ctx.organizationId, active: true, role: { in: ASSIGNABLE_ROLES } },
        });
        if (!tech) throw new AppError("Selected technician does not exist, is inactive, or cannot be assigned jobs.", "NOT_FOUND");
        technicianName = tech.name;
      }
      const updated = await tx.workOrder.update({
        where: { id },
        data: {
          workMode: input.workMode,
          technicianId: input.technicianId ?? null,
          title: input.title,
          reportedIssue: input.reportedIssue,
          diagnosis: input.diagnosis,
          workPerformed: input.workPerformed,
          partsUsed: input.partsUsed,
          priority: input.priority,
          agreedAmountPaise: input.agreedAmount,
          scheduledAt: input.scheduledAt ?? null,
          expectedCompletionAt: input.expectedCompletionAt ?? null,
          language: input.language,
        },
      });
      const base = { organizationId: ctx.organizationId, workOrderId: id, actor: ctx.actor };
      const changes: string[] = [];
      if (existing.agreedAmountPaise !== updated.agreedAmountPaise) changes.push(`agreed amount ${formatINR(existing.agreedAmountPaise)} → ${formatINR(updated.agreedAmountPaise)}`);
      if (existing.diagnosis !== updated.diagnosis) changes.push("diagnosis updated");
      if (existing.workPerformed !== updated.workPerformed) changes.push("work performed updated");
      if (existing.partsUsed !== updated.partsUsed) {
        changes.push("parts used updated");
        await appendEvent(tx, { ...base, type: "PARTS_RECORDED", description: `Parts recorded: ${updated.partsUsed || "(none)"}` });
      }
      if (existing.technicianId !== updated.technicianId && technicianName) {
        await appendEvent(tx, { ...base, type: "TECHNICIAN_ASSIGNED", description: `Reassigned to ${technicianName}.`, relatedType: "StaffMember", relatedId: updated.technicianId ?? undefined });
      }
      if (existing.title !== updated.title) changes.push("title changed");
      if (existing.priority !== updated.priority) changes.push(`priority ${existing.priority} → ${updated.priority}`);
      if (changes.length) await appendEvent(tx, { ...base, type: "JOB_UPDATED", description: `Job details updated: ${changes.join(", ")}.` });
      return updated;
    });
  },

  async changeStatus(ctx: RequestContext, id: string, raw: unknown) {
    assertPermission(ctx, "work_order:status");
    const input = statusChangeSchema.parse(raw);
    return db.$transaction(async (tx) => {
      const wo = await tx.workOrder.findFirst({ where: { id, organizationId: ctx.organizationId }, include: { customer: true } });
      if (!wo) throw new AppError("Work order not found.", "NOT_FOUND");
      if (!isStatusValid(wo.template, input.status)) throw new AppError("Invalid status for this workflow.");
      if (wo.status === input.status) throw new AppError("The job is already in this status.");
      const tpl = getTemplate(wo.template);
      const completing = input.status === tpl.completionStatus;
      const now = new Date();
      const data: Prisma.WorkOrderUpdateInput = { status: input.status };
      if (completing) {
        data.completedAt = now;
        if (tpl.warrantyDays > 0) data.warrantyUntil = new Date(now.getTime() + tpl.warrantyDays * 86_400_000);
      } else if (wo.completedAt && !tpl.closedStatuses.includes(input.status)) {
        data.completedAt = null; // reopened; history is preserved in the event log
      }
      const updated = await tx.workOrder.update({ where: { id }, data });
      const base = { organizationId: ctx.organizationId, workOrderId: id, actor: ctx.actor };
      await appendEvent(tx, {
        ...base,
        type: "STATUS_CHANGED",
        description: `Status changed from ${statusLabel(wo.template, wo.status)} to ${statusLabel(wo.template, input.status)}.${input.note ? " Note: " + input.note : ""}`,
      });
      if (input.status === tpl.workStartedStatus) await appendEvent(tx, { ...base, type: "WORK_STARTED", description: "Work started." });
      if (tpl.approvalStatus && input.status === tpl.approvalStatus) {
        const approval = await tx.customerApproval.create({
          data: { organizationId: ctx.organizationId, workOrderId: id, kind: "QUOTATION", amountPaise: wo.agreedAmountPaise },
        });
        await appendEvent(tx, { ...base, type: "QUOTATION", description: `Quotation of ${formatINR(wo.agreedAmountPaise)} sent to ${wo.customer.fullName}; awaiting approval.`, relatedType: "CustomerApproval", relatedId: approval.id });
      }
      if (completing) {
        await appendEvent(tx, { ...base, type: "JOB_COMPLETED", description: "Job completed." });
        if (updated.warrantyUntil) await appendEvent(tx, { ...base, type: "WARRANTY_CREATED", description: `Warranty valid until ${updated.warrantyUntil.toDateString()}.` });
      }
      return updated;
    });
  },

  async respondToApproval(ctx: RequestContext, workOrderId: string, approved: boolean, rawNote = "") {
    assertPermission(ctx, "work_order:status");
    const input = respondApprovalSchema.parse({ workOrderId, approved, note: rawNote });
    return db.$transaction(async (tx) => {
      const approval = await tx.customerApproval.findFirst({
        where: { workOrderId: input.workOrderId, organizationId: ctx.organizationId, status: "PENDING" },
        orderBy: { requestedAt: "desc" },
      });
      if (!approval) throw new AppError("There is no pending approval for this job.", "NOT_FOUND");
      await tx.customerApproval.update({ where: { id: approval.id }, data: { status: input.approved ? "APPROVED" : "REJECTED", respondedAt: new Date(), note: input.note } });
      await appendEvent(tx, {
        organizationId: ctx.organizationId,
        workOrderId: input.workOrderId,
        actor: ctx.actor,
        type: "CUSTOMER_APPROVAL",
        description: `Customer ${input.approved ? "approved" : "rejected"} the quotation (recorded by staff).${input.note ? " " + input.note : ""}`,
        relatedType: "CustomerApproval",
        relatedId: approval.id,
      });
    });
  },

  async addNote(ctx: RequestContext, workOrderId: string, raw: unknown) {
    assertPermission(ctx, "work_order:write");
    const input = noteSchema.parse(raw);
    const wo = await db.workOrder.findFirst({ where: { id: workOrderId, organizationId: ctx.organizationId }, select: { id: true } });
    if (!wo) throw new AppError("Work order not found.", "NOT_FOUND");
    return appendEvent(db, { organizationId: ctx.organizationId, workOrderId, actor: ctx.actor, type: "NOTE", description: input.note });
  },

  /** Corrections never edit history: they add a CORRECTION event pointing at the original. */
  async addCorrection(ctx: RequestContext, workOrderId: string, eventId: string, raw: unknown) {
    assertPermission(ctx, "work_order:write");
    const input = noteSchema.parse(raw);
    const original = await db.workOrderEvent.findFirst({ where: { id: eventId, workOrderId, organizationId: ctx.organizationId } });
    if (!original) throw new AppError("Original event not found.", "NOT_FOUND");
    return appendEvent(db, {
      organizationId: ctx.organizationId,
      workOrderId,
      actor: ctx.actor,
      type: "CORRECTION",
      description: `Correction to "${original.description.slice(0, 80)}": ${input.note}`,
      correctsEventId: original.id,
    });
  },

  async acknowledgeCustomer(ctx: RequestContext, workOrderId: string) {
    assertPermission(ctx, "work_order:ack");
    const wo = await db.workOrder.findFirst({ where: { id: workOrderId, organizationId: ctx.organizationId } });
    if (!wo) throw new AppError("Work order not found.", "NOT_FOUND");
    return appendEvent(db, { organizationId: ctx.organizationId, workOrderId, actor: ctx.actor, type: "CUSTOMER_ACKNOWLEDGED", description: "Customer acknowledged receipt of the completed work (recorded by staff)." });
  },
};
