"use server";

import { revalidatePath } from "next/cache";
import { run } from "./helpers";
import { organizationService } from "../services/organization.service";
import {
  agencyDomainService,
  coachingDomainService,
  homeServicesDomainService,
  repairDomainService,
  retailDomainService,
  salonDomainService,
} from "../services/multibusiness.service";

const refreshAll = () => revalidatePath("/", "layout");

// --- PLATFORM: BRANCHES, MODULES & BUSINESS CATEGORY SWITCHING ---

export async function createBranchAction(input: unknown) {
  return run(async (ctx) => {
    const b = await organizationService.createBranch(ctx, input);
    refreshAll();
    return { id: b.id };
  }, "settings:manage");
}

export async function toggleModuleAction(input: unknown) {
  return run(async (ctx) => {
    const m = await organizationService.toggleModule(ctx, input);
    refreshAll();
    return { id: m.id, enabled: m.enabled };
  }, "settings:manage");
}

export async function switchBusinessCategoryAction(input: unknown) {
  return run(async (ctx) => {
    const org = await organizationService.switchBusinessCategory(ctx, input);
    refreshAll();
    return { businessCategory: org.businessCategory };
  }, "settings:manage");
}

// --- BUSINESS 1: REPAIR ACTIONS ---

export async function createSparePartAction(input: unknown) {
  return run(async (ctx) => {
    const p = await repairDomainService.createSparePart(ctx, input);
    refreshAll();
    return { id: p.id };
  }, "inventory:write");
}

export async function consumeSparePartAction(input: unknown) {
  return run(async (ctx) => {
    const u = await repairDomainService.consumeSparePartOnTicket(ctx, input);
    refreshAll();
    return { id: u.id };
  }, "work_order:write");
}

export async function recordRepairDiagnosticAction(input: unknown) {
  return run(async (ctx) => {
    const d = await repairDomainService.recordDiagnostic(ctx, input);
    refreshAll();
    return { id: d.id };
  }, "work_order:write");
}

export async function createWarrantyClaimAction(input: {
  workOrderId: string;
  issueDescription: string;
  resolutionNotes?: string;
}) {
  return run(async (ctx) => {
    const c = await repairDomainService.createWarrantyClaim(ctx, input);
    refreshAll();
    return { id: c.id };
  }, "work_order:write");
}

// --- BUSINESS 2: HOME SERVICES ACTIONS ---

export async function scheduleSiteVisitAction(input: unknown) {
  return run(async (ctx) => {
    const v = await homeServicesDomainService.scheduleSiteVisit(ctx, input);
    refreshAll();
    return { id: v.id };
  }, "work_order:write");
}

export async function submitServiceChecklistAction(input: unknown) {
  return run(async (ctx) => {
    const c = await homeServicesDomainService.submitServiceChecklist(ctx, input);
    refreshAll();
    return { id: c.id };
  }, "work_order:write");
}

export async function createAmcContractAction(input: unknown) {
  return run(async (ctx) => {
    const c = await homeServicesDomainService.createAmcContract(ctx, input);
    refreshAll();
    return { id: c.id };
  }, "work_order:write");
}

export async function completeScheduledVisitAction(visitId: string, notes = "") {
  return run(async (ctx) => {
    const v = await homeServicesDomainService.completeScheduledVisit(ctx, visitId, notes);
    refreshAll();
    return { id: v.id, status: v.status };
  }, "work_order:status");
}

// --- BUSINESS 3: SALON ACTIONS ---

export async function createSalonServiceAction(input: unknown) {
  return run(async (ctx) => {
    const s = await salonDomainService.createSalonService(ctx, input);
    refreshAll();
    return { id: s.id };
  }, "settings:manage");
}

export async function upsertStylistProfileAction(input: unknown) {
  return run(async (ctx) => {
    const p = await salonDomainService.upsertStylistProfile(ctx, input);
    refreshAll();
    return { id: p.id };
  }, "staff:manage");
}

export async function createAppointmentAction(input: unknown) {
  return run(async (ctx) => {
    const a = await salonDomainService.createAppointment(ctx, input);
    refreshAll();
    return { id: a.id, bookingNumber: a.bookingNumber };
  }, "work_order:write");
}

export async function updateAppointmentStatusAction(input: unknown) {
  return run(async (ctx) => {
    const a = await salonDomainService.updateAppointmentStatus(ctx, input);
    refreshAll();
    return { id: a.id, status: a.status };
  }, "work_order:status");
}

export async function createServicePackageAction(input: unknown) {
  return run(async (ctx) => {
    const p = await salonDomainService.createServicePackage(ctx, input);
    refreshAll();
    return { id: p.id };
  }, "settings:manage");
}

export async function redeemServicePackageAction(input: {
  packageId: string;
  customerId: string;
  sessionsToRedeem?: number;
}) {
  return run(async (ctx) => {
    const r = await salonDomainService.redeemServicePackage(ctx, input);
    refreshAll();
    return { id: r.id, sessionsRemaining: r.sessionsRemaining };
  }, "work_order:write");
}

export async function settleStylistCommissionAction(commissionId: string) {
  return run(async (ctx) => {
    const c = await salonDomainService.settleStylistCommission(ctx, commissionId);
    refreshAll();
    return { id: c.id, status: c.status };
  }, "money:settle_cash");
}

// --- BUSINESS 4: COACHING ACTIONS ---

export async function createCourseAction(input: unknown) {
  return run(async (ctx) => {
    const c = await coachingDomainService.createCourse(ctx, input);
    refreshAll();
    return { id: c.id };
  }, "settings:manage");
}

export async function createBatchAction(input: unknown) {
  return run(async (ctx) => {
    const b = await coachingDomainService.createBatch(ctx, input);
    refreshAll();
    return { id: b.id };
  }, "work_order:write");
}

export async function admitStudentAction(input: unknown) {
  return run(async (ctx) => {
    const res = await coachingDomainService.admitStudent(ctx, input);
    refreshAll();
    return { studentId: res.student.id, feeAccountId: res.feeAccount.id };
  }, "customer:write");
}

export async function markBatchAttendanceAction(input: unknown) {
  return run(async (ctx) => {
    const s = await coachingDomainService.markBatchAttendance(ctx, input);
    refreshAll();
    return { id: s.id };
  }, "coaching:academic");
}

export async function collectFeeInstallmentAction(input: unknown) {
  return run(async (ctx) => {
    const tx = await coachingDomainService.collectFeeInstallment(ctx, input);
    refreshAll();
    return { id: tx.id, receiptNumber: tx.receiptNumber };
  }, "pos:bill");
}

export async function recordExamWithResultsAction(input: unknown) {
  return run(async (ctx) => {
    const ex = await coachingDomainService.recordExamWithResults(ctx, input);
    refreshAll();
    return { id: ex.id };
  }, "coaching:academic");
}

export async function issueCertificateAction(studentId: string, batchId: string) {
  return run(async (ctx) => {
    const cert = await coachingDomainService.issueCertificate(ctx, studentId, batchId);
    refreshAll();
    return { id: cert.id, certificateNo: cert.certificateNo };
  }, "coaching:academic");
}

// --- BUSINESS 5: RETAIL ACTIONS ---

export async function createProductAction(input: unknown) {
  return run(async (ctx) => {
    const p = await retailDomainService.createProduct(ctx, input);
    refreshAll();
    return { id: p.id };
  }, "inventory:write");
}

export async function adjustStockAction(input: unknown) {
  return run(async (ctx) => {
    const m = await retailDomainService.adjustStock(ctx, input);
    refreshAll();
    return { id: m.id, balanceAfter: m.balanceAfter, unitCostPaise: m.unitCostPaise };
  }, "inventory:write");
}

export async function createSupplierAction(input: unknown) {
  return run(async (ctx) => {
    const s = await retailDomainService.createSupplier(ctx, input);
    refreshAll();
    return { id: s.id };
  }, "inventory:write");
}

export async function receivePurchaseOrderAction(input: unknown) {
  return run(async (ctx) => {
    const res = await retailDomainService.receivePurchaseOrder(ctx, input);
    refreshAll();
    return { poId: res.po.id, grnNumber: res.grn.grnNumber, balanceAfter: res.balanceAfter };
  }, "inventory:write");
}

export async function createPosSaleAction(input: unknown) {
  return run(async (ctx) => {
    const s = await retailDomainService.createPosSale(ctx, input);
    refreshAll();
    return { id: s.id, invoiceNumber: s.invoiceNumber };
  }, "pos:bill");
}

export async function createSaleReturnAction(input: unknown) {
  return run(async (ctx) => {
    const r = await retailDomainService.createSaleReturn(ctx, input);
    refreshAll();
    return { id: r.saleReturn.id, returnNumber: r.saleReturn.returnNumber };
  }, "pos:bill");
}

// --- BUSINESS 6: AGENCY ACTIONS ---

export async function createLeadAction(input: unknown) {
  return run(async (ctx) => {
    const l = await agencyDomainService.createLead(ctx, input);
    refreshAll();
    return { id: l.id };
  }, "customer:write");
}

export async function createClientAction(input: unknown) {
  return run(async (ctx) => {
    const c = await agencyDomainService.createClient(ctx, input);
    refreshAll();
    return { id: c.id };
  }, "customer:write");
}

export async function createProjectAction(input: unknown) {
  return run(async (ctx) => {
    const p = await agencyDomainService.createProject(ctx, input);
    refreshAll();
    return { id: p.id };
  }, "work_order:write");
}

export async function createProjectTaskAction(input: unknown) {
  return run(async (ctx) => {
    const t = await agencyDomainService.createProjectTask(ctx, input);
    refreshAll();
    return { id: t.id };
  }, "work_order:write");
}

export async function logTimeEntryAction(input: unknown) {
  return run(async (ctx) => {
    const t = await agencyDomainService.logTimeEntry(ctx, input);
    refreshAll();
    return { id: t.id };
  }, "agency:time_log");
}

export async function submitDeliverableAction(input: unknown) {
  return run(async (ctx) => {
    const d = await agencyDomainService.submitDeliverable(ctx, input);
    refreshAll();
    return { id: d.id };
  }, "agency:time_log");
}

export async function decideDeliverableAction(input: unknown) {
  return run(async (ctx) => {
    const a = await agencyDomainService.decideDeliverable(ctx, input);
    refreshAll();
    return { id: a.id };
  }, "work_order:status");
}

export async function createClientInvoiceAction(input: unknown) {
  return run(async (ctx) => {
    const i = await agencyDomainService.createClientInvoice(ctx, input);
    refreshAll();
    return { id: i.id, invoiceNumber: i.invoiceNumber };
  }, "pos:bill");
}

export async function createRetainerAction(input: unknown) {
  return run(async (ctx) => {
    const r = await agencyDomainService.createRetainer(ctx, input);
    refreshAll();
    return { id: r.id };
  }, "work_order:write");
}

export async function createProjectExpenseAction(input: unknown) {
  return run(async (ctx) => {
    const e = await agencyDomainService.createProjectExpense(ctx, input);
    refreshAll();
    return { id: e.id };
  }, "money:add_cost");
}

export async function convertLeadToClientAction(leadId: string) {
  return run(async (ctx) => {
    const c = await agencyDomainService.convertLeadToClient(ctx, leadId);
    refreshAll();
    return { id: c.id, companyName: c.companyName };
  }, "customer:write");
}

export async function markClientInvoicePaidAction(invoiceId: string, method = "BANK_TRANSFER") {
  return run(async (ctx) => {
    const i = await agencyDomainService.markClientInvoicePaid(ctx, invoiceId, method);
    refreshAll();
    return { id: i.id, status: i.status };
  }, "pos:bill");
}
