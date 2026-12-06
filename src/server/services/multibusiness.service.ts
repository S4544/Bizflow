import "server-only";
import { Prisma } from "@prisma/client";
import { db } from "../db/client";
import { AppError } from "@/lib/errors";
import { assertPermission } from "../auth/permissions";
import { appendAudit, appendEvent } from "../repositories/events.repository";
import { normalizePhone } from "@/domain/validations/phone";
import { formatINR, outstandingBalance, totalCollected } from "@/domain/calculations/money";
import {
  applyBpsPaise,
  calculateAppointmentBillPaise,
  calculateAttendanceSummary,
  calculateExamGrade,
  calculateProjectProfitabilityPaise,
  calculateRetailInvoiceSummaryPaise,
  calculateSparePartConsumptionPaise,
  calculateStylistCommissionPaise,
  computeStockAfterMovement,
  generateFeeInstallmentSchedulePaise,
} from "@/domain/calculations/multibusiness";
import {
  amcContractCreateSchema,
  appointmentCreateSchema,
  appointmentStatusSchema,
  batchAttendanceSchema,
  batchCreateSchema,
  clientCreateSchema,
  clientInvoiceCreateSchema,
  consumeSparePartSchema,
  courseCreateSchema,
  deliverableCreateSchema,
  deliverableDecisionSchema,
  entityIdSchema,
  examCreateWithResultsSchema,
  feeInstallmentPaySchema,
  leadCreateSchema,
  productCreateSchema,
  projectCreateSchema,
  projectExpenseCreateSchema,
  projectTaskCreateSchema,
  purchaseOrderReceiveSchema,
  repairDiagnosticSchema,
  retailSaleCreateSchema,
  retainerCreateSchema,
  saleReturnCreateSchema,
  salonPackageCreateSchema,
  salonServiceSchema,
  scheduledVisitCreateSchema,
  serviceChecklistCreateSchema,
  sparePartSchema,
  stockAdjustmentSchema,
  studentAdmissionSchema,
  stylistProfileSchema,
  supplierCreateSchema,
  timeEntryCreateSchema,
} from "../validation/schemas";
import type { RequestContext } from "../context";

function isToday(d: Date, now = new Date()): boolean {
  return (
    d.getUTCFullYear() === now.getUTCFullYear() &&
    d.getUTCMonth() === now.getUTCMonth() &&
    d.getUTCDate() === now.getUTCDate()
  );
}

function nextSequentialCode(prefix: string, existingCodes: string[]): string {
  let max = 1000;
  const tag = `${prefix}-`;
  for (const code of existingCodes) {
    if (code.startsWith(tag)) {
      const n = Number(code.slice(tag.length));
      if (Number.isInteger(n) && n > max) {
        max = n;
      }
    }
  }
  return `${prefix}-${max + 1}`;
}

async function withUniqueCodeRetry<T>(fn: () => Promise<T>, maxAttempts = 5): Promise<T> {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (e) {
      const isUniqueCollision =
        e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";
      if (!isUniqueCollision || attempt === maxAttempts) {
        throw e;
      }
    }
  }
  throw new AppError("Could not allocate a unique document code under concurrent load. Please retry.");
}

// ============================================================================
// BUSINESS 1: MOBILE & LAPTOP REPAIR SERVICE
// ============================================================================

export const repairDomainService = {
  async createSparePart(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "inventory:write");
    const input = sparePartSchema.parse(raw);
    const dup = await db.sparePart.findUnique({
      where: { organizationId_sku: { organizationId: ctx.organizationId, sku: input.sku } },
    });
    if (dup) throw new AppError(`Spare part SKU ${input.sku} already exists.`, "CONFLICT");

    const part = await db.sparePart.create({
      data: {
        organizationId: ctx.organizationId,
        sku: input.sku,
        name: input.name,
        compatibleModels: input.compatibleModels,
        costPaise: input.costPrice,
        sellingPaise: input.sellingPrice,
        stockQty: input.stockQty,
        minStockQty: input.minStockQty,
      },
    });
    await appendAudit(db, {
      organizationId: ctx.organizationId,
      action: "SPARE_PART_CREATED",
      entityType: "SparePart",
      entityId: part.id,
      actor: ctx.actor,
      detail: `${part.sku} (${part.name}) · Qty ${part.stockQty}`,
    });
    return part;
  },

  async consumeSparePartOnTicket(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "work_order:write");
    const input = consumeSparePartSchema.parse(raw);
    return db.$transaction(async (tx) => {
      const [wo, part] = await Promise.all([
        tx.workOrder.findFirst({ where: { id: input.workOrderId, organizationId: ctx.organizationId } }),
        tx.sparePart.findFirst({ where: { id: input.sparePartId, organizationId: ctx.organizationId } }),
      ]);
      if (!wo) throw new AppError("Repair ticket not found.", "NOT_FOUND");
      if (!part) throw new AppError("Spare part not found.", "NOT_FOUND");

      try {
        computeStockAfterMovement(part.stockQty, -input.quantity, false);
      } catch (e) {
        throw new AppError(e instanceof Error ? e.message : "Insufficient spare part stock.");
      }

      const calc = calculateSparePartConsumptionPaise(
        input.quantity,
        part.costPaise,
        part.sellingPaise,
      );

      const updatedUsage = await tx.sparePart.updateMany({
        where: {
          id: part.id,
          organizationId: ctx.organizationId,
          stockQty: { gte: input.quantity },
        },
        data: { stockQty: { decrement: input.quantity } },
      });
      if (updatedUsage.count === 0) {
        throw new AppError("Insufficient spare part stock.");
      }

      const usage = await tx.repairPart.create({
        data: {
          organizationId: ctx.organizationId,
          workOrderId: wo.id,
          sparePartId: part.id,
          quantity: calc.quantity,
          unitCostPaise: part.costPaise,
          unitPricePaise: part.sellingPaise,
          totalPricePaise: calc.totalPricePaise,
        },
      });

      if (calc.totalCostPaise > 0) {
        await tx.jobCost.create({
          data: {
            organizationId: ctx.organizationId,
            workOrderId: wo.id,
            category: "PARTS",
            description: `${part.name} (${part.sku}) × ${calc.quantity}`,
            amountPaise: calc.totalCostPaise,
            paidInCash: false,
          },
        });
      }

      const updatedPartsList = [wo.partsUsed, `${part.name} ×${calc.quantity}`]
        .filter(Boolean)
        .join(", ")
        .slice(0, 1000);
      await tx.workOrder.update({
        where: { id: wo.id },
        data: { partsUsed: updatedPartsList },
      });

      await appendEvent(tx, {
        organizationId: ctx.organizationId,
        workOrderId: wo.id,
        actor: ctx.actor,
        type: "PARTS_RECORDED",
        description: `Consumed spare part: ${part.name} (${part.sku}) × ${calc.quantity} (${formatINR(calc.totalPricePaise)}).`,
        relatedType: "RepairPart",
        relatedId: usage.id,
      });

      return usage;
    });
  },

  async recordDiagnostic(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "work_order:write");
    const input = repairDiagnosticSchema.parse(raw);
    return db.$transaction(async (tx) => {
      const wo = await tx.workOrder.findFirst({
        where: { id: input.workOrderId, organizationId: ctx.organizationId },
      });
      if (!wo) throw new AppError("Repair ticket not found.", "NOT_FOUND");

      if (wo.assetId && (input.imei1 || input.serialNumber || input.passcodeHint || input.physicalCondition)) {
        await tx.deviceIdentifier.create({
          data: {
            organizationId: ctx.organizationId,
            assetId: wo.assetId,
            imei1: input.imei1,
            serialNumber: input.serialNumber,
            passcodeHint: input.passcodeHint,
            physicalCondition: input.physicalCondition,
          },
        });
      }

      const diag = await tx.repairDiagnostic.create({
        data: {
          organizationId: ctx.organizationId,
          workOrderId: wo.id,
          technicianId: input.technicianId ?? wo.technicianId,
          findings: input.findings,
          recommendedAction: input.recommendedAction,
          estimatedPartsPaise: input.estimatedParts,
          estimatedLaborPaise: input.estimatedLabor,
        },
      });

      const estimatedTotal = input.estimatedParts + input.estimatedLabor;
      await tx.workOrder.update({
        where: { id: wo.id },
        data: {
          diagnosis: input.findings,
          ...(estimatedTotal > 0 ? { agreedAmountPaise: estimatedTotal } : {}),
        },
      });

      await appendEvent(tx, {
        organizationId: ctx.organizationId,
        workOrderId: wo.id,
        actor: ctx.actor,
        type: "JOB_UPDATED",
        description: `Diagnostic recorded: ${input.findings}${estimatedTotal > 0 ? " (Est: " + formatINR(estimatedTotal) + ")" : ""}`,
        relatedType: "RepairDiagnostic",
        relatedId: diag.id,
      });

      return diag;
    });
  },

  async createWarrantyClaim(
    ctx: RequestContext,
    raw: { workOrderId: string; issueDescription: string; resolutionNotes?: string },
  ) {
    assertPermission(ctx, "work_order:write");
    const workOrderId = entityIdSchema.parse(raw.workOrderId);
    const issueDescription = (raw.issueDescription ?? "").trim().slice(0, 500);
    if (issueDescription.length < 3) {
      throw new AppError("Enter a warranty claim description (at least 3 characters).", "VALIDATION");
    }

    return db.$transaction(async (tx) => {
      const wo = await tx.workOrder.findFirst({
        where: { id: workOrderId, organizationId: ctx.organizationId },
      });
      if (!wo) throw new AppError("Repair ticket not found.", "NOT_FOUND");

      let warranty = await tx.warranty.findUnique({ where: { workOrderId: wo.id } });
      if (!warranty) {
        const startsAt = wo.completedAt ?? new Date();
        const endsAt = wo.warrantyUntil ?? new Date(startsAt.getTime() + 30 * 86_400_000);
        warranty = await tx.warranty.create({
          data: {
            organizationId: ctx.organizationId,
            workOrderId: wo.id,
            customerId: wo.customerId,
            startsAt,
            endsAt,
            status: "ACTIVE",
          },
        });
      }

      const claim = await tx.warrantyClaim.create({
        data: {
          organizationId: ctx.organizationId,
          warrantyId: warranty.id,
          issueReported: issueDescription,
          resolution: (raw.resolutionNotes ?? "").trim().slice(0, 500),
          status: "OPEN",
        },
      });

      await appendEvent(tx, {
        organizationId: ctx.organizationId,
        workOrderId: wo.id,
        actor: ctx.actor,
        type: "NOTE",
        description: `Warranty claim logged: ${issueDescription}`,
        relatedType: "WarrantyClaim",
        relatedId: claim.id,
      });

      return claim;
    });
  },

  async getOverview(ctx: RequestContext, now = new Date()) {
    assertPermission(ctx, "dashboard:view");
    const orgId = ctx.organizationId;
    const [jobs, payments, spareParts, diagnostics, warranties, staff] = await Promise.all([
      db.workOrder.findMany({
        where: { organizationId: orgId },
        include: { customer: true, technician: true, payments: true, asset: { include: { identifiers: true } } },
        orderBy: { createdAt: "desc" },
      }),
      db.payment.findMany({ where: { organizationId: orgId, status: "RECORDED" } }),
      db.sparePart.findMany({ where: { organizationId: orgId }, orderBy: { name: "asc" } }),
      db.repairDiagnostic.findMany({
        where: { organizationId: orgId },
        include: { workOrder: true, technician: true },
        orderBy: { createdAt: "desc" },
        take: 15,
      }),
      db.warranty.findMany({
        where: { organizationId: orgId },
        include: { workOrder: true, customer: true, claims: true },
        orderBy: { endsAt: "asc" },
      }),
      db.staffMember.findMany({ where: { organizationId: orgId, active: true } }),
    ]);

    const todayReceived = jobs.filter((j) => isToday(j.createdAt, now)).length;
    const pendingDiagnosis = jobs.filter((j) => j.status === "RECEIVED" || j.status === "DIAGNOSING").length;
    const waitingApproval = jobs.filter((j) => j.status === "WAITING_APPROVAL").length;
    const inProgress = jobs.filter((j) => j.status === "REPAIRING" || j.status === "WAITING_PARTS").length;
    const readyForDelivery = jobs.filter((j) => j.status === "READY_FOR_PICKUP").length;
    const overdue = jobs.filter(
      (j) =>
        j.status !== "DELIVERED" &&
        j.status !== "CANCELLED" &&
        j.expectedCompletionAt &&
        j.expectedCompletionAt < now,
    ).length;
    const todayRevenuePaise = payments
      .filter((p) => isToday(p.paidAt, now))
      .reduce((s, p) => s + (p.kind === "REFUND" ? -p.amountPaise : p.amountPaise), 0);
    const outstandingPaise = jobs
      .filter((j) => j.status !== "CANCELLED")
      .reduce((s, j) => s + outstandingBalance(j.agreedAmountPaise, j.payments), 0);

    return {
      kpis: {
        totalRepairJobs: jobs.length,
        todayReceived,
        pendingDiagnosis,
        waitingApproval,
        inProgress,
        readyForDelivery,
        overdue,
        todayRevenuePaise,
        outstandingPaise,
        activeTechnicians: staff.filter((s) => s.role === "TECHNICIAN").length,
      },
      jobs: jobs.slice(0, 20),
      spareParts,
      diagnostics,
      warranties,
      staff,
    };
  },
};

// ============================================================================
// BUSINESS 2: RO, AC & HOME SERVICES
// ============================================================================

export const homeServicesDomainService = {
  async scheduleSiteVisit(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "work_order:write");
    const input = scheduledVisitCreateSchema.parse(raw);
    const wo = await db.workOrder.findFirst({
      where: { id: input.workOrderId, organizationId: ctx.organizationId },
    });
    if (!wo) throw new AppError("Service job not found.", "NOT_FOUND");

    const visit = await db.scheduledVisit.create({
      data: {
        organizationId: ctx.organizationId,
        workOrderId: wo.id,
        technicianId: input.technicianId ?? wo.technicianId,
        scheduledAt: input.scheduledAt,
        status: "SCHEDULED",
        notes: input.notes,
      },
    });
    await db.workOrder.update({
      where: { id: wo.id },
      data: {
        scheduledAt: input.scheduledAt,
        ...(input.technicianId ? { technicianId: input.technicianId } : {}),
      },
    });
    await appendEvent(db, {
      organizationId: ctx.organizationId,
      workOrderId: wo.id,
      actor: ctx.actor,
      type: "FOLLOW_UP_SCHEDULED",
      description: `Site visit scheduled for ${input.scheduledAt.toDateString()}.`,
      relatedType: "ScheduledVisit",
      relatedId: visit.id,
    });
    return visit;
  },

  async submitServiceChecklist(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "work_order:write");
    const input = serviceChecklistCreateSchema.parse(raw);
    const wo = await db.workOrder.findFirst({
      where: { id: input.workOrderId, organizationId: ctx.organizationId },
    });
    if (!wo) throw new AppError("Service job not found.", "NOT_FOUND");

    return db.$transaction(async (tx) => {
      const checklist = await tx.serviceChecklist.create({
        data: {
          organizationId: ctx.organizationId,
          workOrderId: wo.id,
          templateType: input.templateType,
          completedAt: new Date(),
        },
      });
      for (const item of input.items) {
        await tx.checklistItem.create({
          data: {
            organizationId: ctx.organizationId,
            checklistId: checklist.id,
            label: item.label,
            readingValue: item.readingValue,
            unit: item.unit,
            passed: item.passed,
          },
        });
      }
      await appendEvent(tx, {
        organizationId: ctx.organizationId,
        workOrderId: wo.id,
        actor: ctx.actor,
        type: "JOB_UPDATED",
        description: `Field checklist completed (${input.items.length} parameters verified).`,
        relatedType: "ServiceChecklist",
        relatedId: checklist.id,
      });
      return checklist;
    });
  },

  async createAmcContract(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "work_order:write");
    const input = amcContractCreateSchema.parse(raw);
    const customer = await db.customer.findFirst({
      where: { id: input.customerId, organizationId: ctx.organizationId },
    });
    if (!customer) throw new AppError("Customer not found.", "NOT_FOUND");

    const startsAt = input.startsAt ?? new Date();
    const endsAt = new Date(startsAt.getTime() + input.durationMonths * 30 * 86_400_000);
    const intervalDays = Math.floor((input.durationMonths * 30) / input.visitsCount);
    const nextServiceDue = new Date(startsAt.getTime() + intervalDays * 86_400_000);

    return db.$transaction(async (tx) => {
      const contract = await tx.serviceContract.create({
        data: {
          organizationId: ctx.organizationId,
          customerId: customer.id,
          kind: input.kind,
          startsAt,
          endsAt,
          nextServiceDue,
          amountPaise: input.amount,
          active: true,
          notes: input.notes,
        },
      });

      for (let i = 1; i <= input.visitsCount; i++) {
        const dueDate = new Date(startsAt.getTime() + i * intervalDays * 86_400_000);
        await tx.maintenanceSchedule.create({
          data: {
            organizationId: ctx.organizationId,
            contractId: contract.id,
            customerId: customer.id,
            visitNumber: i,
            dueDate,
            status: "PENDING",
          },
        });
      }

      await appendAudit(tx, {
        organizationId: ctx.organizationId,
        action: "AMC_CONTRACT_CREATED",
        entityType: "ServiceContract",
        entityId: contract.id,
        actor: ctx.actor,
        detail: `${customer.fullName} · ${input.kind} (${input.visitsCount} visits)`,
      });

      return contract;
    });
  },

  async completeScheduledVisit(ctx: RequestContext, rawVisitId: string, notes = "") {
    assertPermission(ctx, "work_order:status");
    const visitId = entityIdSchema.parse(rawVisitId);
    const visit = await db.scheduledVisit.findFirst({
      where: { id: visitId, organizationId: ctx.organizationId },
    });
    if (!visit) throw new AppError("Scheduled visit not found.", "NOT_FOUND");

    const updated = await db.scheduledVisit.update({
      where: { id: visit.id },
      data: {
        status: "COMPLETED",
        ...(notes.trim() ? { notes: notes.trim().slice(0, 500) } : {}),
      },
    });

    await appendEvent(db, {
      organizationId: ctx.organizationId,
      workOrderId: visit.workOrderId,
      actor: ctx.actor,
      type: "JOB_UPDATED",
      description: `Scheduled site visit marked COMPLETED.`,
      relatedType: "ScheduledVisit",
      relatedId: visit.id,
    });

    return updated;
  },

  async getOverview(ctx: RequestContext, now = new Date()) {
    assertPermission(ctx, "dashboard:view");
    const orgId = ctx.organizationId;
    const [jobs, visits, contracts, schedules, checklists, payments, customers, staff] =
      await Promise.all([
        db.workOrder.findMany({
          where: { organizationId: orgId },
          include: { customer: true, technician: true, payments: true, site: true },
          orderBy: { createdAt: "desc" },
        }),
        db.scheduledVisit.findMany({
          where: { organizationId: orgId },
          include: { workOrder: { include: { customer: true } }, technician: true },
          orderBy: { scheduledAt: "asc" },
        }),
        db.serviceContract.findMany({
          where: { organizationId: orgId },
          include: { customer: true, schedules: true },
          orderBy: { nextServiceDue: "asc" },
        }),
        db.maintenanceSchedule.findMany({
          where: { organizationId: orgId },
          include: { customer: true, contract: true },
          orderBy: { dueDate: "asc" },
          take: 20,
        }),
        db.serviceChecklist.findMany({
          where: { organizationId: orgId },
          include: { items: true, workOrder: true },
          orderBy: { createdAt: "desc" },
          take: 10,
        }),
        db.payment.findMany({ where: { organizationId: orgId, status: "RECORDED" } }),
        db.customer.findMany({ where: { organizationId: orgId }, orderBy: { fullName: "asc" } }),
        db.staffMember.findMany({ where: { organizationId: orgId, active: true } }),
      ]);

    const todayBookings = jobs.filter((j) => isToday(j.createdAt, now)).length;
    const newRequests = jobs.filter((j) => j.status === "NEW_REQUEST" || j.status === "ENQUIRY").length;
    const pendingAssignments = jobs.filter((j) => !j.technicianId && j.status !== "COMPLETED").length;
    const scheduledVisitsCount = visits.filter((v) => v.status === "SCHEDULED").length;
    const activeJobs = jobs.filter((j) => j.status !== "COMPLETED" && j.status !== "HANDOVER" && j.status !== "CANCELLED").length;
    const completedJobs = jobs.filter((j) => j.status === "COMPLETED" || j.status === "HANDOVER").length;
    const overdueServices = jobs.filter(
      (j) =>
        j.status !== "COMPLETED" &&
        j.status !== "HANDOVER" &&
        j.expectedCompletionAt &&
        j.expectedCompletionAt < now,
    ).length;
    const activeAmcs = contracts.filter((c) => c.active).length;
    const revenuePaise = totalCollected(payments);
    const outstandingPaise = jobs.reduce((s, j) => s + outstandingBalance(j.agreedAmountPaise, j.payments), 0);

    return {
      kpis: {
        todayBookings,
        newRequests,
        pendingAssignments,
        scheduledVisitsCount,
        activeJobs,
        completedJobs,
        overdueServices,
        activeAmcs,
        revenuePaise,
        outstandingPaise,
      },
      jobs: jobs.slice(0, 20),
      visits,
      contracts,
      schedules,
      checklists,
      customers,
      staff,
    };
  },
};

// ============================================================================
// BUSINESS 3: SALONS & BEAUTY STUDIOS
// ============================================================================

export const salonDomainService = {
  async createSalonService(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "settings:manage");
    const input = salonServiceSchema.parse(raw);
    const dup = await db.salonService.findUnique({
      where: { organizationId_code: { organizationId: ctx.organizationId, code: input.code } },
    });
    if (dup) throw new AppError(`Service code ${input.code} already exists.`, "CONFLICT");

    const svc = await db.salonService.create({
      data: {
        organizationId: ctx.organizationId,
        categoryName: input.categoryName,
        code: input.code,
        name: input.name,
        durationMins: input.durationMins,
        pricePaise: input.price,
        taxRateBps: input.taxRateBps,
        defaultCommissionBps: input.defaultCommissionBps,
      },
    });
    await appendAudit(db, {
      organizationId: ctx.organizationId,
      action: "SALON_SERVICE_CREATED",
      entityType: "SalonService",
      entityId: svc.id,
      actor: ctx.actor,
      detail: `${svc.code} · ${svc.name} (${formatINR(svc.pricePaise)})`,
    });
    return svc;
  },

  async upsertStylistProfile(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "staff:manage");
    const input = stylistProfileSchema.parse(raw);
    const staff = await db.staffMember.findFirst({
      where: { id: input.staffId, organizationId: ctx.organizationId },
    });
    if (!staff) throw new AppError("Staff member not found.", "NOT_FOUND");

    return db.stylistProfile.upsert({
      where: { staffId: staff.id },
      update: {
        chairLabel: input.chairLabel,
        specialties: input.specialties,
        commissionMode: input.commissionMode,
        commissionRateBps: input.commissionRateBps,
        flatCommissionPaise: input.flatCommission,
      },
      create: {
        organizationId: ctx.organizationId,
        staffId: staff.id,
        chairLabel: input.chairLabel,
        specialties: input.specialties,
        commissionMode: input.commissionMode,
        commissionRateBps: input.commissionRateBps,
        flatCommissionPaise: input.flatCommission,
      },
    });
  },

  async createAppointment(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "work_order:write");
    const input = appointmentCreateSchema.parse(raw);

    return withUniqueCodeRetry(() =>
      db.$transaction(async (tx) => {
        const customer = await tx.customer.findFirst({
          where: { id: input.customerId, organizationId: ctx.organizationId },
        });
        if (!customer) throw new AppError("Customer not found.", "NOT_FOUND");

        const catalogServices = await tx.salonService.findMany({
          where: { id: { in: input.serviceIds }, organizationId: ctx.organizationId },
        });
        if (catalogServices.length === 0) {
          throw new AppError("Select at least one valid salon service.", "VALIDATION");
        }

        const avgTaxBps = catalogServices[0].taxRateBps;
        const bill = calculateAppointmentBillPaise(
          catalogServices.map((s) => ({ pricePaise: s.pricePaise })),
          input.discount,
          avgTaxBps,
        );

        const totalDurationMins = catalogServices.reduce((s, x) => s + x.durationMins, 0);
        const start = input.scheduledStart ?? new Date();
        const end = new Date(start.getTime() + totalDurationMins * 60_000);

        const existingAppts = await tx.appointment.findMany({
          where: { organizationId: ctx.organizationId },
          select: { bookingNumber: true },
        });
        const bookingNumber = nextSequentialCode(
          "APT",
          existingAppts.map((a) => a.bookingNumber),
        );

        const status = input.markCompletedAndPaid ? "COMPLETED" : "BOOKED";
        const paidPaise = input.markCompletedAndPaid ? bill.totalPaise : 0;

        const appt = await tx.appointment.create({
          data: {
            organizationId: ctx.organizationId,
            bookingNumber,
            customerId: customer.id,
            primaryStylistId: input.primaryStylistId,
            scheduledStart: start,
            scheduledEnd: end,
            isWalkIn: input.isWalkIn,
            status,
            subtotalPaise: bill.subtotalPaise,
            discountPaise: bill.discountPaise,
            taxPaise: bill.taxPaise,
            totalPaise: bill.totalPaise,
            paidPaise,
            paymentMethod: input.paymentMethod,
            notes: input.notes,
          },
        });

        for (const svc of catalogServices) {
          await tx.appointmentService.create({
            data: {
              organizationId: ctx.organizationId,
              appointmentId: appt.id,
              salonServiceId: svc.id,
              stylistId: input.primaryStylistId,
              pricePaise: svc.pricePaise,
              durationMins: svc.durationMins,
            },
          });
        }

        if (input.markCompletedAndPaid) {
          await tx.paymentAllocation.create({
            data: {
              organizationId: ctx.organizationId,
              targetType: "APPOINTMENT",
              targetId: appt.id,
              amountPaise: bill.totalPaise,
              method: input.paymentMethod,
              notes: `Salon POS checkout for ${bookingNumber}`,
            },
          });

          if (input.primaryStylistId) {
            const profile = await tx.stylistProfile.findUnique({
              where: { staffId: input.primaryStylistId },
            });
            const commPaise = calculateStylistCommissionPaise(
              bill.taxablePaise,
              profile?.commissionMode ?? "PERCENTAGE",
              profile?.commissionRateBps ?? catalogServices[0].defaultCommissionBps,
              profile?.flatCommissionPaise ?? 0,
            );
            if (commPaise > 0) {
              await tx.commission.create({
                data: {
                  organizationId: ctx.organizationId,
                  stylistId: input.primaryStylistId,
                  appointmentId: appt.id,
                  serviceAmountPaise: bill.taxablePaise,
                  commissionPaise: commPaise,
                  status: "EARNED",
                },
              });
            }
          }
        }

        await appendAudit(tx, {
          organizationId: ctx.organizationId,
          action: "SALON_APPOINTMENT_CREATED",
          entityType: "Appointment",
          entityId: appt.id,
          actor: ctx.actor,
          detail: `${bookingNumber} (${customer.fullName}) · ${formatINR(bill.totalPaise)}`,
        });

        return appt;
      }),
    );
  },

  async updateAppointmentStatus(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "work_order:status");
    const input = appointmentStatusSchema.parse(raw);

    return db.$transaction(async (tx) => {
      const appt = await tx.appointment.findFirst({
        where: { id: input.appointmentId, organizationId: ctx.organizationId },
        include: { services: { include: { salonService: true } } },
      });
      if (!appt) throw new AppError("Appointment not found.", "NOT_FOUND");

      const completing = input.status === "COMPLETED" && appt.status !== "COMPLETED";
      const updated = await tx.appointment.update({
        where: { id: appt.id },
        data: {
          status: input.status,
          ...(completing ? { paidPaise: appt.totalPaise, paymentMethod: input.paymentMethod } : {}),
        },
      });

      if (completing) {
        await tx.paymentAllocation.create({
          data: {
            organizationId: ctx.organizationId,
            targetType: "APPOINTMENT",
            targetId: appt.id,
            amountPaise: appt.totalPaise,
            method: input.paymentMethod,
            notes: `Salon appointment completed (${appt.bookingNumber})`,
          },
        });

        if (appt.primaryStylistId) {
          const profile = await tx.stylistProfile.findUnique({
            where: { staffId: appt.primaryStylistId },
          });
          const netServicePaise = Math.max(0, appt.subtotalPaise - appt.discountPaise);
          const defaultBps = appt.services[0]?.salonService.defaultCommissionBps ?? 1000;
          const commPaise = calculateStylistCommissionPaise(
            netServicePaise,
            profile?.commissionMode ?? "PERCENTAGE",
            profile?.commissionRateBps ?? defaultBps,
            profile?.flatCommissionPaise ?? 0,
          );
          if (commPaise > 0) {
            await tx.commission.create({
              data: {
                organizationId: ctx.organizationId,
                stylistId: appt.primaryStylistId,
                appointmentId: appt.id,
                serviceAmountPaise: netServicePaise,
                commissionPaise: commPaise,
                status: "EARNED",
              },
            });
          }
        }
      }

      return updated;
    });
  },

  async createServicePackage(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "settings:manage");
    const input = salonPackageCreateSchema.parse(raw);
    return db.servicePackage.create({
      data: {
        organizationId: ctx.organizationId,
        name: input.name,
        totalSessions: input.totalSessions,
        pricePaise: input.price,
        validityDays: input.validityDays,
      },
    });
  },

  async redeemServicePackage(
    ctx: RequestContext,
    raw: { packageId: string; customerId: string; sessionsToRedeem?: number },
  ) {
    assertPermission(ctx, "work_order:write");
    const packageId = entityIdSchema.parse(raw.packageId);
    const customerId = entityIdSchema.parse(raw.customerId);
    const sessionsToRedeem = Math.max(1, Number(raw.sessionsToRedeem) || 1);

    return db.$transaction(async (tx) => {
      const [pkg, customer] = await Promise.all([
        tx.servicePackage.findFirst({
          where: { id: packageId, organizationId: ctx.organizationId },
        }),
        tx.customer.findFirst({
          where: { id: customerId, organizationId: ctx.organizationId },
        }),
      ]);
      if (!pkg) throw new AppError("Service package not found.", "NOT_FOUND");
      if (!customer) throw new AppError("Customer not found.", "NOT_FOUND");

      const existing = await tx.packageRedemption.findFirst({
        where: {
          organizationId: ctx.organizationId,
          packageId: pkg.id,
          customerId: customer.id,
        },
      });

      if (!existing) {
        if (sessionsToRedeem > pkg.totalSessions) {
          throw new AppError("Redemption exceeds total sessions in package.");
        }
        const created = await tx.packageRedemption.create({
          data: {
            organizationId: ctx.organizationId,
            packageId: pkg.id,
            customerId: customer.id,
            sessionsTotal: pkg.totalSessions,
            sessionsUsed: sessionsToRedeem,
            paidPaise: pkg.pricePaise,
            endsAt: new Date(Date.now() + pkg.validityDays * 86_400_000),
          },
        });
        return {
          ...created,
          sessionsRemaining: Math.max(0, created.sessionsTotal - created.sessionsUsed),
        };
      }

      const remaining = Math.max(0, existing.sessionsTotal - existing.sessionsUsed);
      if (remaining < sessionsToRedeem) {
        throw new AppError("Customer has no remaining sessions in this package.");
      }

      const updated = await tx.packageRedemption.update({
        where: { id: existing.id },
        data: {
          sessionsUsed: { increment: sessionsToRedeem },
        },
      });
      return {
        ...updated,
        sessionsRemaining: Math.max(0, updated.sessionsTotal - updated.sessionsUsed),
      };
    });
  },

  async settleStylistCommission(ctx: RequestContext, rawCommissionId: string) {
    assertPermission(ctx, "money:settle_cash");
    const commissionId = entityIdSchema.parse(rawCommissionId);
    const comm = await db.commission.findFirst({
      where: { id: commissionId, organizationId: ctx.organizationId },
    });
    if (!comm) throw new AppError("Stylist commission record not found.", "NOT_FOUND");
    if (comm.status === "PAID") {
      throw new AppError("This commission is already marked PAID.", "CONFLICT");
    }

    const updated = await db.commission.update({
      where: { id: comm.id },
      data: { status: "PAID" },
    });

    await appendAudit(db, {
      organizationId: ctx.organizationId,
      action: "STYLIST_COMMISSION_SETTLED",
      entityType: "Commission",
      entityId: comm.id,
      actor: ctx.actor,
      detail: formatINR(comm.commissionPaise),
    });

    return updated;
  },

  async getOverview(ctx: RequestContext, now = new Date()) {
    assertPermission(ctx, "dashboard:view");
    const orgId = ctx.organizationId;
    const [appointments, services, packages, commissions, customers, staff] = await Promise.all([
      db.appointment.findMany({
        where: { organizationId: orgId },
        include: {
          customer: true,
          primaryStylist: true,
          services: { include: { salonService: true } },
        },
        orderBy: { scheduledStart: "desc" },
      }),
      db.salonService.findMany({
        where: { organizationId: orgId, active: true },
        orderBy: [{ categoryName: "asc" }, { name: "asc" }],
      }),
      db.servicePackage.findMany({
        where: { organizationId: orgId },
        include: { redemptions: { include: { customer: true } } },
      }),
      db.commission.findMany({
        where: { organizationId: orgId },
        include: { stylist: true, appointment: true },
        orderBy: { earnedAt: "desc" },
      }),
      db.customer.findMany({ where: { organizationId: orgId }, orderBy: { fullName: "asc" } }),
      db.staffMember.findMany({
        where: { organizationId: orgId, active: true },
        include: { stylistProfile: true },
      }),
    ]);

    const todayAppointments = appointments.filter((a) => isToday(a.scheduledStart, now)).length;
    const upcomingAppointments = appointments.filter(
      (a) => a.status === "BOOKED" || a.status === "CONFIRMED",
    ).length;
    const completedAppointments = appointments.filter((a) => a.status === "COMPLETED").length;
    const cancelledAppointments = appointments.filter(
      (a) => a.status === "CANCELLED" || a.status === "NO_SHOW",
    ).length;
    const walkIns = appointments.filter((a) => a.isWalkIn).length;
    const availableStaff = staff.filter((s) => s.role === "TECHNICIAN" || s.stylistProfile).length;
    const todayRevenuePaise = appointments
      .filter((a) => a.status === "COMPLETED" && isToday(a.scheduledStart, now))
      .reduce((s, a) => s + a.paidPaise, 0);
    const totalRevenuePaise = appointments
      .filter((a) => a.status === "COMPLETED")
      .reduce((s, a) => s + a.paidPaise, 0);
    const pendingPaymentsPaise = appointments
      .filter((a) => a.status !== "CANCELLED" && a.status !== "NO_SHOW")
      .reduce((s, a) => s + Math.max(0, a.totalPaise - a.paidPaise), 0);
    const totalCommissionsPaise = commissions.reduce((s, c) => s + c.commissionPaise, 0);

    return {
      kpis: {
        todayAppointments,
        upcomingAppointments,
        completedAppointments,
        cancelledAppointments,
        walkIns,
        availableStaff,
        todayRevenuePaise,
        totalRevenuePaise,
        pendingPaymentsPaise,
        totalCommissionsPaise,
      },
      appointments,
      services,
      packages,
      commissions,
      customers,
      staff,
    };
  },
};

// ============================================================================
// BUSINESS 4: COACHING & TRAINING INSTITUTES
// ============================================================================

export const coachingDomainService = {
  async createCourse(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "settings:manage");
    const input = courseCreateSchema.parse(raw);
    const dup = await db.course.findUnique({
      where: { organizationId_code: { organizationId: ctx.organizationId, code: input.code } },
    });
    if (dup) throw new AppError(`Course code ${input.code} already exists.`, "CONFLICT");

    return db.course.create({
      data: {
        organizationId: ctx.organizationId,
        code: input.code,
        name: input.name,
        durationWeeks: input.durationWeeks,
        defaultFeePaise: input.defaultFee,
        description: input.description,
      },
    });
  },

  async createBatch(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "work_order:write");
    const input = batchCreateSchema.parse(raw);
    const course = await db.course.findFirst({
      where: { id: input.courseId, organizationId: ctx.organizationId },
    });
    if (!course) throw new AppError("Course not found.", "NOT_FOUND");

    const dup = await db.batch.findUnique({
      where: { organizationId_code: { organizationId: ctx.organizationId, code: input.code } },
    });
    if (dup) throw new AppError(`Batch code ${input.code} already exists.`, "CONFLICT");

    return db.batch.create({
      data: {
        organizationId: ctx.organizationId,
        courseId: course.id,
        teacherId: input.teacherId,
        code: input.code,
        name: input.name,
        scheduleSummary: input.scheduleSummary,
        capacity: input.capacity,
      },
    });
  },

  async admitStudent(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "customer:write");
    const input = studentAdmissionSchema.parse(raw);

    return db.$transaction(async (tx) => {
      const batch = await tx.batch.findFirst({
        where: { id: input.batchId, organizationId: ctx.organizationId },
        include: { course: true },
      });
      if (!batch) throw new AppError("Selected batch does not exist.", "NOT_FOUND");

      const dupRoll = await tx.student.findUnique({
        where: {
          organizationId_rollNumber: {
            organizationId: ctx.organizationId,
            rollNumber: input.rollNumber,
          },
        },
      });
      if (dupRoll) throw new AppError(`Roll number ${input.rollNumber} already exists.`, "CONFLICT");

      const student = await tx.student.create({
        data: {
          organizationId: ctx.organizationId,
          rollNumber: input.rollNumber,
          fullName: input.fullName,
          phone: normalizePhone(input.phone),
          email: input.email,
          guardianName: input.guardianName,
          guardianPhone: input.guardianPhone ? normalizePhone(input.guardianPhone) : "",
        },
      });

      await tx.batchEnrollment.create({
        data: {
          organizationId: ctx.organizationId,
          batchId: batch.id,
          studentId: student.id,
        },
      });

      const effectiveTotalFee =
        input.totalFee > 0 ? input.totalFee : batch.course.defaultFeePaise;
      const schedule = generateFeeInstallmentSchedulePaise(
        effectiveTotalFee,
        input.discount,
        input.installmentCount,
      );

      const feeAccount = await tx.studentFeeAccount.create({
        data: {
          organizationId: ctx.organizationId,
          studentId: student.id,
          batchId: batch.id,
          totalFeePaise: schedule.totalFeePaise,
          discountPaise: schedule.discountPaise,
          netFeePaise: schedule.netFeePaise,
          paidPaise: 0,
          balancePaise: schedule.netFeePaise,
        },
      });

      for (const inst of schedule.installments) {
        await tx.feeInstallment.create({
          data: {
            organizationId: ctx.organizationId,
            feeAccountId: feeAccount.id,
            installmentNo: inst.installmentNo,
            dueDate: inst.dueDate,
            amountPaise: inst.amountPaise,
            paidPaise: 0,
            status: "PENDING",
          },
        });
      }

      await appendAudit(tx, {
        organizationId: ctx.organizationId,
        action: "STUDENT_ADMITTED",
        entityType: "Student",
        entityId: student.id,
        actor: ctx.actor,
        detail: `${student.rollNumber} (${student.fullName}) -> Batch ${batch.code}`,
      });

      return { student, feeAccount };
    });
  },

  async markBatchAttendance(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "coaching:academic");
    const input = batchAttendanceSchema.parse(raw);

    return db.$transaction(async (tx) => {
      const batch = await tx.batch.findFirst({
        where: { id: input.batchId, organizationId: ctx.organizationId },
      });
      if (!batch) throw new AppError("Batch not found.", "NOT_FOUND");

      const session = await tx.classSession.create({
        data: {
          organizationId: ctx.organizationId,
          batchId: batch.id,
          teacherId: batch.teacherId,
          topicCovered: input.topicCovered,
          status: "CONDUCTED",
        },
      });

      for (const entry of input.entries) {
        const student = await tx.student.findFirst({
          where: { id: entry.studentId, organizationId: ctx.organizationId },
        });
        if (!student) throw new AppError("Student not found in workspace.", "NOT_FOUND");

        await tx.attendance.create({
          data: {
            organizationId: ctx.organizationId,
            sessionId: session.id,
            studentId: student.id,
            status: entry.status,
            remarks: entry.remarks,
          },
        });
      }

      return session;
    });
  },

  async collectFeeInstallment(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "pos:bill");
    const input = feeInstallmentPaySchema.parse(raw);

    return withUniqueCodeRetry(() =>
      db.$transaction(async (tx) => {
        const inst = await tx.feeInstallment.findFirst({
          where: { id: input.installmentId, organizationId: ctx.organizationId },
          include: { feeAccount: { include: { student: true } } },
        });
        if (!inst) throw new AppError("Fee installment not found.", "NOT_FOUND");

        const remainingOnInst = Math.max(0, inst.amountPaise - inst.paidPaise);
        if (input.amount > inst.feeAccount.balancePaise) {
          throw new AppError("Payment amount exceeds the student's total remaining fee balance.");
        }

        const nextInstPaid = Math.min(inst.amountPaise, inst.paidPaise + input.amount);
        const nextInstStatus = nextInstPaid >= inst.amountPaise ? "PAID" : "PARTIAL";

        await tx.feeInstallment.update({
          where: { id: inst.id },
          data: {
            paidPaise: nextInstPaid,
            status: nextInstStatus,
          },
        });

        const nextAccountPaid = inst.feeAccount.paidPaise + input.amount;
        const nextAccountBalance = Math.max(0, inst.feeAccount.netFeePaise - nextAccountPaid);
        await tx.studentFeeAccount.update({
          where: { id: inst.feeAccountId },
          data: {
            paidPaise: nextAccountPaid,
            balancePaise: nextAccountBalance,
          },
        });

        const existingTxs = await tx.feeTransaction.findMany({
          where: { organizationId: ctx.organizationId },
          select: { receiptNumber: true },
        });
        const receiptNumber = nextSequentialCode(
          "FEE",
          existingTxs.map((t) => t.receiptNumber),
        );

        const feeTx = await tx.feeTransaction.create({
          data: {
            organizationId: ctx.organizationId,
            feeAccountId: inst.feeAccountId,
            installmentId: inst.id,
            amountPaise: input.amount,
            method: input.method,
            receiptNumber,
            notes: input.notes || (remainingOnInst > 0 ? `Installment #${inst.installmentNo}` : ""),
          },
        });

        await tx.paymentAllocation.create({
          data: {
            organizationId: ctx.organizationId,
            targetType: "FEE_INSTALLMENT",
            targetId: inst.id,
            amountPaise: input.amount,
            method: input.method,
            notes: `${receiptNumber} (${inst.feeAccount.student.fullName})`,
          },
        });

        await appendAudit(tx, {
          organizationId: ctx.organizationId,
          action: "FEE_INSTALLMENT_COLLECTED",
          entityType: "FeeTransaction",
          entityId: feeTx.id,
          actor: ctx.actor,
          detail: `${receiptNumber} · ${inst.feeAccount.student.fullName} · ${formatINR(input.amount)}`,
        });

        return feeTx;
      }),
    );
  },

  async recordExamWithResults(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "coaching:academic");
    const input = examCreateWithResultsSchema.parse(raw);

    return db.$transaction(async (tx) => {
      const batch = await tx.batch.findFirst({
        where: { id: input.batchId, organizationId: ctx.organizationId },
      });
      if (!batch) throw new AppError("Batch not found.", "NOT_FOUND");

      const exam = await tx.examination.create({
        data: {
          organizationId: ctx.organizationId,
          batchId: batch.id,
          title: input.title,
          maxMarks: input.maxMarks,
          passMarks: input.passMarks,
        },
      });

      for (const r of input.results) {
        const gradeInfo = calculateExamGrade(
          r.marksObtained,
          input.maxMarks,
          input.passMarks,
          r.isAbsent,
        );
        await tx.examinationResult.create({
          data: {
            organizationId: ctx.organizationId,
            examId: exam.id,
            studentId: r.studentId,
            marksObtained: r.isAbsent ? 0 : r.marksObtained,
            isAbsent: r.isAbsent,
            grade: gradeInfo.grade,
          },
        });
      }

      return exam;
    });
  },

  async issueCertificate(ctx: RequestContext, rawStudentId: string, rawBatchId: string) {
    assertPermission(ctx, "coaching:academic");
    const studentId = entityIdSchema.parse(rawStudentId);
    const batchId = entityIdSchema.parse(rawBatchId);

    return withUniqueCodeRetry(() =>
      db.$transaction(async (tx) => {
        const feeAccount = await tx.studentFeeAccount.findFirst({
          where: { organizationId: ctx.organizationId, studentId, batchId },
          include: { student: true, batch: true },
        });
        if (!feeAccount) throw new AppError("Student enrollment fee record not found.", "NOT_FOUND");
        if (feeAccount.balancePaise > 0) {
          throw new AppError(
            `Cannot issue certificate while pending fee balance of ${formatINR(feeAccount.balancePaise)} remains unpaid.`,
          );
        }

        const existingCerts = await tx.certificate.findMany({
          where: { organizationId: ctx.organizationId },
          select: { certificateNo: true },
        });
        const certificateNo = nextSequentialCode(
          "CERT",
          existingCerts.map((c) => c.certificateNo),
        );

        return tx.certificate.create({
          data: {
            organizationId: ctx.organizationId,
            studentId,
            batchId,
            certificateNo,
          },
        });
      }),
    );
  },

  async getOverview(ctx: RequestContext) {
    assertPermission(ctx, "dashboard:view");
    const orgId = ctx.organizationId;
    const [students, courses, batches, sessions, attendance, feeAccounts, installments, exams, staff] =
      await Promise.all([
        db.student.findMany({
          where: { organizationId: orgId },
          include: { enrollments: { include: { batch: true } }, feeAccounts: true, certificates: true },
          orderBy: { createdAt: "desc" },
        }),
        db.course.findMany({ where: { organizationId: orgId }, orderBy: { name: "asc" } }),
        db.batch.findMany({
          where: { organizationId: orgId },
          include: { course: true, teacher: true, enrollments: true },
          orderBy: { createdAt: "desc" },
        }),
        db.classSession.findMany({
          where: { organizationId: orgId },
          include: { batch: true, attendance: true },
          orderBy: { sessionDate: "desc" },
          take: 15,
        }),
        db.attendance.findMany({ where: { organizationId: orgId } }),
        db.studentFeeAccount.findMany({
          where: { organizationId: orgId },
          include: { student: true, batch: true, installments: { orderBy: { installmentNo: "asc" } } },
        }),
        db.feeInstallment.findMany({
          where: { organizationId: orgId },
          include: { feeAccount: { include: { student: true, batch: true } } },
          orderBy: { dueDate: "asc" },
        }),
        db.examination.findMany({
          where: { organizationId: orgId },
          include: { batch: true, results: { include: { student: true } } },
          orderBy: { examDate: "desc" },
        }),
        db.staffMember.findMany({ where: { organizationId: orgId, active: true } }),
      ]);

    const attSummary = calculateAttendanceSummary(attendance);
    const feesCollectedPaise = feeAccounts.reduce((s, f) => s + f.paidPaise, 0);
    const pendingFeesPaise = feeAccounts.reduce((s, f) => s + f.balancePaise, 0);

    return {
      kpis: {
        totalStudents: students.length,
        activeBatches: batches.filter((b) => b.status === "ACTIVE").length,
        totalCourses: courses.length,
        sessionsConducted: sessions.length,
        attendancePct: attSummary.percentage,
        feesCollectedPaise,
        pendingFeesPaise,
        examsCount: exams.length,
        facultyCount: staff.length,
      },
      students,
      courses,
      batches,
      sessions,
      feeAccounts,
      installments,
      exams,
      staff,
    };
  },
};

// ============================================================================
// BUSINESS 5: RETAIL & WHOLESALE SHOPS
// ============================================================================

export const retailDomainService = {
  async createProduct(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "inventory:write");
    const input = productCreateSchema.parse(raw);

    return db.$transaction(async (tx) => {
      const dup = await tx.product.findUnique({
        where: { organizationId_sku: { organizationId: ctx.organizationId, sku: input.sku } },
      });
      if (dup) throw new AppError(`Product SKU ${input.sku} already exists.`, "CONFLICT");

      let categoryId: string | undefined;
      if (input.categoryName) {
        const cat = await tx.productCategory.upsert({
          where: {
            organizationId_name: {
              organizationId: ctx.organizationId,
              name: input.categoryName,
            },
          },
          update: {},
          create: {
            organizationId: ctx.organizationId,
            name: input.categoryName,
          },
        });
        categoryId = cat.id;
      }

      const product = await tx.product.create({
        data: {
          organizationId: ctx.organizationId,
          categoryId,
          sku: input.sku,
          barcode: input.barcode || input.sku,
          name: input.name,
          brand: input.brand,
          unit: input.unit,
          hsnCode: input.hsnCode,
          taxRateBps: input.taxRateBps,
          costPricePaise: input.costPrice,
          retailPricePaise: input.retailPrice,
          wholesalePricePaise: input.wholesalePrice > 0 ? input.wholesalePrice : input.retailPrice,
          trackSerial: input.trackSerial,
        },
      });

      await tx.inventory.create({
        data: {
          organizationId: ctx.organizationId,
          productId: product.id,
          qtyOnHand: input.initialStockQty,
          reorderLevel: input.reorderLevel,
        },
      });

      if (input.initialStockQty > 0) {
        await tx.inventoryMovement.create({
          data: {
            organizationId: ctx.organizationId,
            productId: product.id,
            movementType: "PURCHASE_RECEIPT",
            qtyDelta: input.initialStockQty,
            balanceAfter: input.initialStockQty,
            unitCostPaise: input.costPrice,
            referenceType: "ProductInit",
            referenceId: product.id,
            actor: ctx.actor,
            notes: "Initial opening stock",
          },
        });
      }

      await appendAudit(tx, {
        organizationId: ctx.organizationId,
        action: "PRODUCT_CREATED",
        entityType: "Product",
        entityId: product.id,
        actor: ctx.actor,
        detail: `${product.sku} (${product.name}) · Stock ${input.initialStockQty}`,
      });

      return product;
    });
  },

  async adjustStock(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "inventory:write");
    const input = stockAdjustmentSchema.parse(raw);

    return db.$transaction(async (tx) => {
      const inv = await tx.inventory.findUnique({
        where: {
          organizationId_productId: {
            organizationId: ctx.organizationId,
            productId: input.productId,
          },
        },
        include: { product: true },
      });
      if (!inv) throw new AppError("Product inventory record not found.", "NOT_FOUND");

      if (input.qtyDelta < 0) {
        try {
          computeStockAfterMovement(inv.qtyOnHand, input.qtyDelta, false);
        } catch (e) {
          throw new AppError(e instanceof Error ? e.message : "Invalid negative stock adjustment.");
        }
        const guarded = await tx.inventory.updateMany({
          where: {
            id: inv.id,
            organizationId: ctx.organizationId,
            qtyOnHand: { gte: Math.abs(input.qtyDelta) },
          },
          data: { qtyOnHand: { decrement: Math.abs(input.qtyDelta) } },
        });
        if (guarded.count === 0) {
          throw new AppError("Insufficient stock for negative adjustment.");
        }
      } else {
        await tx.inventory.update({
          where: { id: inv.id },
          data: { qtyOnHand: { increment: input.qtyDelta } },
        });
      }

      const refreshed = await tx.inventory.findUniqueOrThrow({ where: { id: inv.id } });
      const balanceAfter = refreshed.qtyOnHand;

      const movement = await tx.inventoryMovement.create({
        data: {
          organizationId: ctx.organizationId,
          productId: inv.productId,
          movementType: "ADJUSTMENT",
          qtyDelta: input.qtyDelta,
          balanceAfter,
          unitCostPaise: inv.product.costPricePaise,
          referenceType: "ManualAdjustment",
          actor: ctx.actor,
          notes: input.notes,
        },
      });

      return movement;
    });
  },

  async createSupplier(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "inventory:write");
    const input = supplierCreateSchema.parse(raw);
    return db.supplier.create({
      data: {
        organizationId: ctx.organizationId,
        name: input.name,
        phone: input.phone ? normalizePhone(input.phone) : "",
        gstin: input.gstin,
        address: input.address,
      },
    });
  },

  async receivePurchaseOrder(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "inventory:write");
    const input = purchaseOrderReceiveSchema.parse(raw);

    return withUniqueCodeRetry(() =>
      db.$transaction(async (tx) => {
        const [supplier, product, inv] = await Promise.all([
          tx.supplier.findFirst({ where: { id: input.supplierId, organizationId: ctx.organizationId } }),
          tx.product.findFirst({ where: { id: input.productId, organizationId: ctx.organizationId } }),
          tx.inventory.findUnique({
            where: {
              organizationId_productId: {
                organizationId: ctx.organizationId,
                productId: input.productId,
              },
            },
          }),
        ]);
        if (!supplier) throw new AppError("Supplier not found.", "NOT_FOUND");
        if (!product || !inv) throw new AppError("Product not found.", "NOT_FOUND");

        const [existingPos, existingGrns] = await Promise.all([
          tx.purchaseOrder.findMany({
            where: { organizationId: ctx.organizationId },
            select: { poNumber: true },
          }),
          tx.goodsReceipt.findMany({
            where: { organizationId: ctx.organizationId },
            select: { grnNumber: true },
          }),
        ]);
        const poNumber = nextSequentialCode(
          "PO",
          existingPos.map((p) => p.poNumber),
        );
        const grnNumber = nextSequentialCode(
          "GRN",
          existingGrns.map((g) => g.grnNumber),
        );
        const lineTotalPaise = input.quantity * input.unitCost;

        const po = await tx.purchaseOrder.create({
          data: {
            organizationId: ctx.organizationId,
            supplierId: supplier.id,
            poNumber,
            status: "RECEIVED",
            totalPaise: lineTotalPaise,
            receivedAt: new Date(),
            notes: input.notes,
          },
        });

        await tx.purchaseOrderItem.create({
          data: {
            organizationId: ctx.organizationId,
            poId: po.id,
            productId: product.id,
            orderedQty: input.quantity,
            receivedQty: input.quantity,
            unitCostPaise: input.unitCost,
            lineTotalPaise,
          },
        });

        const grn = await tx.goodsReceipt.create({
          data: {
            organizationId: ctx.organizationId,
            poId: po.id,
            grnNumber,
            receivedBy: ctx.actor,
            notes: input.notes,
          },
        });

        const updatedInv = await tx.inventory.update({
          where: { id: inv.id },
          data: { qtyOnHand: { increment: input.quantity } },
        });
        const balanceAfter = updatedInv.qtyOnHand;

        await tx.inventoryMovement.create({
          data: {
            organizationId: ctx.organizationId,
            productId: product.id,
            movementType: "PURCHASE_RECEIPT",
            qtyDelta: input.quantity,
            balanceAfter,
            unitCostPaise: input.unitCost,
            referenceType: "GoodsReceipt",
            referenceId: grn.id,
            actor: ctx.actor,
            notes: `${poNumber} / ${grnNumber} (${supplier.name})`,
          },
        });

        return { po, grn, balanceAfter };
      }),
    );
  },

  async createPosSale(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "pos:bill");
    const input = retailSaleCreateSchema.parse(raw);

    return withUniqueCodeRetry(() =>
      db.$transaction(async (tx) => {
        if (input.customerId) {
          const cust = await tx.customer.findFirst({
            where: { id: input.customerId, organizationId: ctx.organizationId },
          });
          if (!cust) throw new AppError("Selected customer not found.", "NOT_FOUND");
        }

        const productIds = input.items.map((i) => i.productId);
        const products = await tx.product.findMany({
          where: { id: { in: productIds }, organizationId: ctx.organizationId },
          include: { inventory: true },
        });

        const calcInputs = input.items.map((item) => {
          const prod = products.find((p) => p.id === item.productId);
          if (!prod) throw new AppError("Product not found in workspace.", "NOT_FOUND");
          const inv = prod.inventory[0];
          if (!inv) throw new AppError(`Inventory record missing for ${prod.name}.`, "NOT_FOUND");
          // Verify sufficient stock
          try {
            computeStockAfterMovement(inv.qtyOnHand, -item.quantity, false);
          } catch (e) {
            throw new AppError(
              e instanceof Error ? `${prod.name}: ${e.message}` : `Insufficient stock for ${prod.name}.`,
            );
          }

          const unitPrice =
            input.saleType === "WHOLESALE" && prod.wholesalePricePaise > 0
              ? prod.wholesalePricePaise
              : prod.retailPricePaise;
          return {
            product: prod,
            inventory: inv,
            serialNumber: item.serialNumber,
            quantity: item.quantity,
            unitPricePaise: unitPrice,
            unitCostPaise: prod.costPricePaise,
            discountPaise: item.discount,
            taxRateBps: prod.taxRateBps,
          };
        });

        const summary = calculateRetailInvoiceSummaryPaise(calcInputs);
        const existingSales = await tx.sale.findMany({
          where: { organizationId: ctx.organizationId },
          select: { invoiceNumber: true },
        });
        const invoiceNumber = nextSequentialCode(
          "POS",
          existingSales.map((s) => s.invoiceNumber),
        );

        const sale = await tx.sale.create({
          data: {
            organizationId: ctx.organizationId,
            invoiceNumber,
            customerId: input.customerId,
            saleType: input.saleType,
            subtotalPaise: summary.subtotalPaise,
            discountPaise: summary.discountPaise,
            taxPaise: summary.taxPaise,
            totalPaise: summary.totalPaise,
            paidPaise: summary.totalPaise,
            cogsPaise: summary.cogsPaise,
            paymentMethod: input.paymentMethod,
            status: "COMPLETED",
            soldBy: ctx.actor,
          },
        });

        for (let i = 0; i < calcInputs.length; i++) {
          const meta = calcInputs[i];
          const line = summary.lines[i];

          await tx.saleItem.create({
            data: {
              organizationId: ctx.organizationId,
              saleId: sale.id,
              productId: meta.product.id,
              serialNumber: meta.serialNumber,
              quantity: line.quantity,
              unitPricePaise: line.unitPricePaise,
              unitCostPaise: line.unitCostPaise,
              discountPaise: line.discountPaise,
              taxRateBps: line.taxRateBps,
              taxPaise: line.taxPaise,
              lineTotalPaise: line.lineTotalPaise,
            },
          });

          const guardedDec = await tx.inventory.updateMany({
            where: {
              id: meta.inventory.id,
              organizationId: ctx.organizationId,
              qtyOnHand: { gte: line.quantity },
            },
            data: { qtyOnHand: { decrement: line.quantity } },
          });
          if (guardedDec.count === 0) {
            throw new AppError(`Insufficient stock for ${meta.product.name}.`);
          }
          const refreshedInv = await tx.inventory.findUniqueOrThrow({
            where: { id: meta.inventory.id },
          });
          const nextQty = refreshedInv.qtyOnHand;

          await tx.inventoryMovement.create({
            data: {
              organizationId: ctx.organizationId,
              productId: meta.product.id,
              movementType: "SALE",
              qtyDelta: -line.quantity,
              balanceAfter: nextQty,
              unitCostPaise: line.unitCostPaise,
              referenceType: "Sale",
              referenceId: sale.id,
              actor: ctx.actor,
              notes: `POS Sale ${invoiceNumber}`,
            },
          });

          if (input.warrantyMonths > 0 || meta.serialNumber) {
            const endsAt = new Date(Date.now() + Math.max(1, input.warrantyMonths || 12) * 30 * 86_400_000);
            await tx.warrantyRegistration.create({
              data: {
                organizationId: ctx.organizationId,
                saleId: sale.id,
                productId: meta.product.id,
                customerId: input.customerId,
                serialNumber: meta.serialNumber || `${meta.product.sku}-${invoiceNumber}`,
                endsAt,
              },
            });
          }
        }

        await tx.paymentAllocation.create({
          data: {
            organizationId: ctx.organizationId,
            targetType: "SALE",
            targetId: sale.id,
            amountPaise: summary.totalPaise,
            method: input.paymentMethod,
            notes: `POS Invoice ${invoiceNumber}`,
          },
        });

        await appendAudit(tx, {
          organizationId: ctx.organizationId,
          action: "RETAIL_SALE_COMPLETED",
          entityType: "Sale",
          entityId: sale.id,
          actor: ctx.actor,
          detail: `${invoiceNumber} (${input.saleType}) · ${formatINR(summary.totalPaise)}`,
        });

        return sale;
      }),
    );
  },

  async createSaleReturn(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "pos:bill");
    const input = saleReturnCreateSchema.parse(raw);

    return withUniqueCodeRetry(() =>
      db.$transaction(async (tx) => {
        const sale = await tx.sale.findFirst({
          where: { id: input.saleId, organizationId: ctx.organizationId },
          include: { items: true },
        });
        if (!sale) throw new AppError("Original sale invoice not found.", "NOT_FOUND");

        const soldItem = sale.items.find((i) => i.productId === input.productId);
        if (!soldItem || input.quantity > soldItem.quantity) {
          throw new AppError("Return quantity exceeds the quantity sold on this invoice.");
        }

        const inv = await tx.inventory.findUnique({
          where: {
            organizationId_productId: {
              organizationId: ctx.organizationId,
              productId: input.productId,
            },
          },
        });
        if (!inv) throw new AppError("Inventory record not found.", "NOT_FOUND");

        const unitRefundPaise = Math.round(soldItem.lineTotalPaise / soldItem.quantity);
        const refundPaise = unitRefundPaise * input.quantity;
        const existingReturns = await tx.saleReturn.findMany({
          where: { organizationId: ctx.organizationId },
          select: { returnNumber: true },
        });
        const returnNumber = nextSequentialCode(
          "RET",
          existingReturns.map((r) => r.returnNumber),
        );

        const saleReturn = await tx.saleReturn.create({
          data: {
            organizationId: ctx.organizationId,
            saleId: sale.id,
            returnNumber,
            refundPaise,
            reason: input.reason,
            processedBy: ctx.actor,
          },
        });

        await tx.saleReturnItem.create({
          data: {
            organizationId: ctx.organizationId,
            saleReturnId: saleReturn.id,
            productId: input.productId,
            quantity: input.quantity,
            refundPaise,
          },
        });

        const updatedInv = await tx.inventory.update({
          where: { id: inv.id },
          data: { qtyOnHand: { increment: input.quantity } },
        });
        const balanceAfter = updatedInv.qtyOnHand;

        await tx.inventoryMovement.create({
          data: {
            organizationId: ctx.organizationId,
            productId: input.productId,
            movementType: "SALE_RETURN",
            qtyDelta: input.quantity,
            balanceAfter,
            unitCostPaise: soldItem.unitCostPaise,
            referenceType: "SaleReturn",
            referenceId: saleReturn.id,
            actor: ctx.actor,
            notes: `${returnNumber} (from ${sale.invoiceNumber}): ${input.reason}`,
          },
        });

        await tx.sale.update({
          where: { id: sale.id },
          data: { status: "RETURNED" },
        });

        return { saleReturn, balanceAfter };
      }),
    );
  },

  async getOverview(ctx: RequestContext, now = new Date()) {
    assertPermission(ctx, "dashboard:view");
    const orgId = ctx.organizationId;
    const [products, movements, suppliers, purchaseOrders, sales, returns, customers] =
      await Promise.all([
        db.product.findMany({
          where: { organizationId: orgId },
          include: { category: true, inventory: true },
          orderBy: { name: "asc" },
        }),
        db.inventoryMovement.findMany({
          where: { organizationId: orgId },
          include: { product: true },
          orderBy: { createdAt: "desc" },
          take: 25,
        }),
        db.supplier.findMany({ where: { organizationId: orgId }, orderBy: { name: "asc" } }),
        db.purchaseOrder.findMany({
          where: { organizationId: orgId },
          include: { supplier: true, items: { include: { product: true } }, receipts: true },
          orderBy: { orderedAt: "desc" },
        }),
        db.sale.findMany({
          where: { organizationId: orgId },
          include: { customer: true, items: { include: { product: true } } },
          orderBy: { soldAt: "desc" },
        }),
        db.saleReturn.findMany({
          where: { organizationId: orgId },
          include: { sale: true, items: { include: { product: true } } },
          orderBy: { returnedAt: "desc" },
        }),
        db.customer.findMany({ where: { organizationId: orgId }, orderBy: { fullName: "asc" } }),
      ]);

    const todaySales = sales.filter((s) => isToday(s.soldAt, now));
    const todaySalesPaise = todaySales.reduce((s, x) => s + x.totalPaise, 0);
    const totalRevenuePaise = sales.reduce((s, x) => s + x.totalPaise, 0);
    const totalTaxPaise = sales.reduce((s, x) => s + x.taxPaise, 0);
    const totalCogsPaise = sales.reduce((s, x) => s + x.cogsPaise, 0);
    const returnsTotalPaise = returns.reduce((s, r) => s + r.refundPaise, 0);
    const grossProfitPaise = totalRevenuePaise - totalTaxPaise - totalCogsPaise - returnsTotalPaise;

    const lowStockProducts = products.filter((p) => {
      const qty = p.inventory[0]?.qtyOnHand ?? 0;
      const reorder = p.inventory[0]?.reorderLevel ?? 5;
      return qty > 0 && qty <= reorder;
    }).length;
    const outOfStockProducts = products.filter((p) => (p.inventory[0]?.qtyOnHand ?? 0) <= 0).length;

    return {
      kpis: {
        todaySalesPaise,
        totalRevenuePaise,
        ordersToday: todaySales.length,
        totalProducts: products.length,
        lowStockProducts,
        outOfStockProducts,
        purchaseOrdersCount: purchaseOrders.length,
        returnsTotalPaise,
        grossProfitPaise,
        suppliersCount: suppliers.length,
      },
      products,
      movements,
      suppliers,
      purchaseOrders,
      sales,
      returns,
      customers,
    };
  },
};

// ============================================================================
// BUSINESS 6: AGENCIES & STUDIOS
// ============================================================================

export const agencyDomainService = {
  async createLead(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "customer:write");
    const input = leadCreateSchema.parse(raw);
    return db.lead.create({
      data: {
        organizationId: ctx.organizationId,
        companyName: input.companyName,
        contactName: input.contactName,
        phone: input.phone ? normalizePhone(input.phone) : "",
        email: input.email,
        source: input.source,
        estimatedValuePaise: input.estimatedValue,
        stage: input.stage,
        notes: input.notes,
      },
    });
  },

  async createClient(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "customer:write");
    const input = clientCreateSchema.parse(raw);
    return db.client.create({
      data: {
        organizationId: ctx.organizationId,
        companyName: input.companyName,
        primaryContactName: input.primaryContactName,
        phone: input.phone ? normalizePhone(input.phone) : "",
        email: input.email,
        gstin: input.gstin,
        billingAddress: input.billingAddress,
      },
    });
  },

  async createProject(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "work_order:write");
    const input = projectCreateSchema.parse(raw);

    return db.$transaction(async (tx) => {
      const client = await tx.client.findFirst({
        where: { id: input.clientId, organizationId: ctx.organizationId },
      });
      if (!client) throw new AppError("Agency client not found.", "NOT_FOUND");

      const dup = await tx.project.findUnique({
        where: { organizationId_code: { organizationId: ctx.organizationId, code: input.code } },
      });
      if (dup) throw new AppError(`Project code ${input.code} already exists.`, "CONFLICT");

      const project = await tx.project.create({
        data: {
          organizationId: ctx.organizationId,
          clientId: client.id,
          code: input.code,
          name: input.name,
          billingModel: input.billingModel,
          status: input.status,
          budgetPaise: input.budget,
          dueDate: input.dueDate,
        },
      });

      if (input.milestoneTitle) {
        await tx.projectMilestone.create({
          data: {
            organizationId: ctx.organizationId,
            projectId: project.id,
            title: input.milestoneTitle,
            sequence: 1,
            amountPaise: input.milestoneAmount > 0 ? input.milestoneAmount : input.budget,
            dueDate: input.dueDate,
          },
        });
      }

      await appendAudit(tx, {
        organizationId: ctx.organizationId,
        action: "AGENCY_PROJECT_CREATED",
        entityType: "Project",
        entityId: project.id,
        actor: ctx.actor,
        detail: `${project.code} (${project.name}) · Budget ${formatINR(project.budgetPaise)}`,
      });

      return project;
    });
  },

  async createProjectTask(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "work_order:write");
    const input = projectTaskCreateSchema.parse(raw);
    const project = await db.project.findFirst({
      where: { id: input.projectId, organizationId: ctx.organizationId },
    });
    if (!project) throw new AppError("Project not found.", "NOT_FOUND");

    return db.projectTask.create({
      data: {
        organizationId: ctx.organizationId,
        projectId: project.id,
        milestoneId: input.milestoneId,
        assigneeId: input.assigneeId,
        title: input.title,
        priority: input.priority,
        status: input.status,
        estimatedMins: input.estimatedMins,
      },
    });
  },

  async logTimeEntry(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "agency:time_log");
    const input = timeEntryCreateSchema.parse(raw);
    const [project, staff] = await Promise.all([
      db.project.findFirst({ where: { id: input.projectId, organizationId: ctx.organizationId } }),
      db.staffMember.findFirst({ where: { id: input.staffId, organizationId: ctx.organizationId } }),
    ]);
    if (!project) throw new AppError("Project not found.", "NOT_FOUND");
    if (!staff) throw new AppError("Team member not found.", "NOT_FOUND");

    return db.timeEntry.create({
      data: {
        organizationId: ctx.organizationId,
        projectId: project.id,
        taskId: input.taskId,
        staffId: staff.id,
        durationMins: input.durationMins,
        isBillable: input.isBillable,
        hourlyCostPaise: input.hourlyCost,
        hourlyBillPaise: input.hourlyBill,
        notes: input.notes,
      },
    });
  },

  async submitDeliverable(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "agency:time_log");
    const input = deliverableCreateSchema.parse(raw);
    const project = await db.project.findFirst({
      where: { id: input.projectId, organizationId: ctx.organizationId },
    });
    if (!project) throw new AppError("Project not found.", "NOT_FOUND");

    return db.deliverable.create({
      data: {
        organizationId: ctx.organizationId,
        projectId: project.id,
        milestoneId: input.milestoneId,
        title: input.title,
        externalUrl: input.externalUrl,
        status: "SUBMITTED",
      },
    });
  },

  async decideDeliverable(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "work_order:status");
    const input = deliverableDecisionSchema.parse(raw);

    return db.$transaction(async (tx) => {
      const deliv = await tx.deliverable.findFirst({
        where: { id: input.deliverableId, organizationId: ctx.organizationId },
      });
      if (!deliv) throw new AppError("Deliverable not found.", "NOT_FOUND");

      await tx.deliverable.update({
        where: { id: deliv.id },
        data: { status: input.decision },
      });

      return tx.deliverableApproval.create({
        data: {
          organizationId: ctx.organizationId,
          deliverableId: deliv.id,
          decision: input.decision,
          feedback: input.feedback,
          decidedBy: ctx.actor,
        },
      });
    });
  },

  async createClientInvoice(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "pos:bill");
    const input = clientInvoiceCreateSchema.parse(raw);

    return withUniqueCodeRetry(() =>
      db.$transaction(async (tx) => {
        const client = await tx.client.findFirst({
          where: { id: input.clientId, organizationId: ctx.organizationId },
        });
        if (!client) throw new AppError("Client not found.", "NOT_FOUND");

        const taxPaise = applyBpsPaise(input.subtotal, input.taxRateBps);
        const totalPaise = input.subtotal + taxPaise;
        const paidPaise = input.markPaid ? totalPaise : 0;
        const status = input.markPaid ? "PAID" : "ISSUED";

        const existingInvoices = await tx.clientInvoice.findMany({
          where: { organizationId: ctx.organizationId },
          select: { invoiceNumber: true },
        });
        const invoiceNumber = nextSequentialCode(
          "INV",
          existingInvoices.map((i) => i.invoiceNumber),
        );

        const inv = await tx.clientInvoice.create({
          data: {
            organizationId: ctx.organizationId,
            clientId: client.id,
            projectId: input.projectId,
            milestoneId: input.milestoneId,
            invoiceNumber,
            subtotalPaise: input.subtotal,
            taxPaise,
            totalPaise,
            paidPaise,
            status,
            dueAt: new Date(Date.now() + 14 * 86_400_000),
          },
        });

        if (input.markPaid) {
          await tx.paymentAllocation.create({
            data: {
              organizationId: ctx.organizationId,
              targetType: "CLIENT_INVOICE",
              targetId: inv.id,
              amountPaise: totalPaise,
              method: "BANK_TRANSFER",
              notes: `Agency Invoice ${invoiceNumber} (${client.companyName})`,
            },
          });
        }

        return inv;
      }),
    );
  },

  async createRetainer(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "work_order:write");
    const input = retainerCreateSchema.parse(raw);
    const client = await db.client.findFirst({
      where: { id: input.clientId, organizationId: ctx.organizationId },
    });
    if (!client) throw new AppError("Client not found.", "NOT_FOUND");

    return db.retainer.create({
      data: {
        organizationId: ctx.organizationId,
        clientId: client.id,
        projectId: input.projectId,
        monthlyFeePaise: input.monthlyFee,
        includedHours: input.includedHours,
      },
    });
  },

  async createProjectExpense(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "money:add_cost");
    const input = projectExpenseCreateSchema.parse(raw);
    const project = await db.project.findFirst({
      where: { id: input.projectId, organizationId: ctx.organizationId },
    });
    if (!project) throw new AppError("Project not found.", "NOT_FOUND");

    return db.projectExpense.create({
      data: {
        organizationId: ctx.organizationId,
        projectId: project.id,
        category: input.category,
        description: input.description,
        amountPaise: input.amount,
        isBillable: input.isBillable,
      },
    });
  },

  async convertLeadToClient(ctx: RequestContext, rawLeadId: string) {
    assertPermission(ctx, "customer:write");
    const leadId = entityIdSchema.parse(rawLeadId);
    return db.$transaction(async (tx) => {
      const lead = await tx.lead.findFirst({
        where: { id: leadId, organizationId: ctx.organizationId },
      });
      if (!lead) throw new AppError("Lead not found.", "NOT_FOUND");

      await tx.lead.update({
        where: { id: lead.id },
        data: { stage: "WON" },
      });

      const client = await tx.client.create({
        data: {
          organizationId: ctx.organizationId,
          companyName: lead.companyName,
          primaryContactName: lead.contactName || lead.companyName,
          phone: lead.phone,
          email: lead.email,
        },
      });

      await appendAudit(tx, {
        organizationId: ctx.organizationId,
        action: "LEAD_CONVERTED_TO_CLIENT",
        entityType: "Client",
        entityId: client.id,
        actor: ctx.actor,
        detail: `${lead.companyName} (${lead.contactName})`,
      });

      return client;
    });
  },

  async markClientInvoicePaid(
    ctx: RequestContext,
    rawInvoiceId: string,
    method = "BANK_TRANSFER",
  ) {
    assertPermission(ctx, "pos:bill");
    const invoiceId = entityIdSchema.parse(rawInvoiceId);
    return db.$transaction(async (tx) => {
      const inv = await tx.clientInvoice.findFirst({
        where: { id: invoiceId, organizationId: ctx.organizationId },
        include: { client: true },
      });
      if (!inv) throw new AppError("Client invoice not found.", "NOT_FOUND");
      if (inv.status === "PAID") {
        throw new AppError("Invoice is already paid in full.", "CONFLICT");
      }

      const remainingPaise = Math.max(0, inv.totalPaise - inv.paidPaise);
      const updated = await tx.clientInvoice.update({
        where: { id: inv.id },
        data: {
          paidPaise: inv.totalPaise,
          status: "PAID",
        },
      });

      if (remainingPaise > 0) {
        await tx.paymentAllocation.create({
          data: {
            organizationId: ctx.organizationId,
            targetType: "CLIENT_INVOICE",
            targetId: inv.id,
            amountPaise: remainingPaise,
            method,
            notes: `Settled Agency Invoice ${inv.invoiceNumber} (${inv.client.companyName})`,
          },
        });
      }

      await appendAudit(tx, {
        organizationId: ctx.organizationId,
        action: "CLIENT_INVOICE_PAID",
        entityType: "ClientInvoice",
        entityId: inv.id,
        actor: ctx.actor,
        detail: `${inv.invoiceNumber} · ${formatINR(remainingPaise)}`,
      });

      return updated;
    });
  },

  async getOverview(ctx: RequestContext) {
    assertPermission(ctx, "dashboard:view");
    const orgId = ctx.organizationId;
    const [leads, clients, projects, tasks, timeEntries, deliverables, invoices, retainers, expenses, staff] =
      await Promise.all([
        db.lead.findMany({ where: { organizationId: orgId }, orderBy: { createdAt: "desc" } }),
        db.client.findMany({ where: { organizationId: orgId }, orderBy: { companyName: "asc" } }),
        db.project.findMany({
          where: { organizationId: orgId },
          include: {
            client: true,
            milestones: true,
            tasks: true,
            timeEntries: true,
            expenses: true,
            invoices: true,
          },
          orderBy: { createdAt: "desc" },
        }),
        db.projectTask.findMany({
          where: { organizationId: orgId },
          include: { project: true, assignee: true },
          orderBy: { createdAt: "desc" },
        }),
        db.timeEntry.findMany({
          where: { organizationId: orgId },
          include: { project: true, staff: true, task: true },
          orderBy: { workDate: "desc" },
        }),
        db.deliverable.findMany({
          where: { organizationId: orgId },
          include: { project: true, approvals: true },
          orderBy: { createdAt: "desc" },
        }),
        db.clientInvoice.findMany({
          where: { organizationId: orgId },
          include: { client: true, project: true },
          orderBy: { issuedAt: "desc" },
        }),
        db.retainer.findMany({
          where: { organizationId: orgId },
          include: { client: true, project: true },
        }),
        db.projectExpense.findMany({
          where: { organizationId: orgId },
          include: { project: true },
        }),
        db.staffMember.findMany({ where: { organizationId: orgId, active: true } }),
      ]);

    const projectsWithProfit = projects.map((p) => {
      const invoicedPaise = p.invoices.reduce((s, i) => s + i.totalPaise, 0);
      const collectedPaise = p.invoices.reduce((s, i) => s + i.paidPaise, 0);
      const profit = calculateProjectProfitabilityPaise({
        budgetPaise: p.budgetPaise,
        invoicedPaise,
        collectedPaise,
        timeEntries: p.timeEntries,
        expenses: p.expenses,
      });
      return {
        ...p,
        invoicedPaise,
        collectedPaise,
        profitability: profit,
      };
    });

    const totalMinsTracked = timeEntries.reduce((s, t) => s + t.durationMins, 0);
    const revenuePaise = invoices.reduce((s, i) => s + i.paidPaise, 0);
    const outstandingInvoicesPaise = invoices.reduce(
      (s, i) => s + Math.max(0, i.totalPaise - i.paidPaise),
      0,
    );
    const netProfitabilityPaise = projectsWithProfit.reduce(
      (s, p) => s + p.profitability.netProfitPaise,
      0,
    );

    return {
      kpis: {
        activeProjects: projects.filter((p) => p.status === "ACTIVE").length,
        newLeads: leads.filter((l) => l.stage === "NEW" || l.stage === "QUALIFIED").length,
        totalClients: clients.length,
        pendingTasks: tasks.filter((t) => t.status !== "DONE").length,
        hoursTracked: Math.round((totalMinsTracked / 60) * 10) / 10,
        deliverablesCount: deliverables.length,
        revenuePaise,
        outstandingInvoicesPaise,
        netProfitabilityPaise,
        activeRetainers: retainers.filter((r) => r.active).length,
      },
      leads,
      clients,
      projects: projectsWithProfit,
      tasks,
      timeEntries,
      deliverables,
      invoices,
      retainers,
      expenses,
      staff,
    };
  },
};
