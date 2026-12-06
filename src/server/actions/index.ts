"use server";

import { revalidatePath } from "next/cache";
import { assertDemoResetAllowed, run } from "./helpers";
import { customerService } from "../services/customer.service";
import { workOrderService } from "../services/work-order.service";
import { moneyService } from "../services/money.service";
import { evidenceService } from "../services/evidence.service";
import { alertService } from "../services/alert.service";
import { intakeService } from "../services/intake.service";
import { staffService, settingsService } from "../services/staff-settings.service";
import { db } from "../db/client";
import { appendAudit } from "../repositories/events.repository";
import { AppError } from "@/lib/errors";

const refreshAll = () => revalidatePath("/", "layout");

export async function createCustomerAction(input: unknown) {
  return run(async (ctx) => {
    const c = await customerService.create(ctx, input);
    refreshAll();
    return { id: c.id };
  }, "customer:write");
}
export async function updateCustomerAction(id: string, input: unknown) {
  return run(async (ctx) => {
    await customerService.update(ctx, id, input);
    refreshAll();
  }, "customer:write");
}

export async function createWorkOrderAction(input: unknown) {
  return run(async (ctx) => {
    const w = await workOrderService.create(ctx, input);
    refreshAll();
    return { id: w.id };
  }, "work_order:write");
}
export async function updateWorkOrderAction(id: string, input: unknown) {
  return run(async (ctx) => {
    await workOrderService.update(ctx, id, input);
    refreshAll();
  }, "work_order:write");
}
export async function changeStatusAction(id: string, input: unknown) {
  return run(async (ctx) => {
    await workOrderService.changeStatus(ctx, id, input);
    refreshAll();
  }, "work_order:status");
}
export async function respondApprovalAction(id: string, approved: boolean, note?: string) {
  return run(async (ctx) => {
    await workOrderService.respondToApproval(ctx, id, approved, (note ?? "").slice(0, 300));
    refreshAll();
  }, "work_order:status");
}
export async function addNoteAction(id: string, input: unknown) {
  return run(async (ctx) => {
    await workOrderService.addNote(ctx, id, input);
    refreshAll();
  }, "work_order:write");
}
export async function addCorrectionAction(id: string, eventId: string, input: unknown) {
  return run(async (ctx) => {
    await workOrderService.addCorrection(ctx, id, eventId, input);
    refreshAll();
  }, "work_order:write");
}
export async function acknowledgeAction(id: string) {
  return run(async (ctx) => {
    await workOrderService.acknowledgeCustomer(ctx, id);
    refreshAll();
  }, "work_order:ack");
}

export async function addEvidenceAction(formData: FormData) {
  return run(async (ctx) => {
    const file = formData.get("file");
    let payload: { name: string; type: string; size: number; bytes: Uint8Array } | undefined;
    if (file instanceof File && file.size > 0) {
      payload = { name: file.name, type: file.type, size: file.size, bytes: new Uint8Array(await file.arrayBuffer()) };
    }
    const lat = formData.get("latitude");
    const lng = formData.get("longitude");
    await evidenceService.add(
      ctx,
      {
        workOrderId: formData.get("workOrderId"),
        type: formData.get("type"),
        note: formData.get("note") ?? "",
        latitude: lat ? lat : undefined,
        longitude: lng ? lng : undefined,
      },
      payload,
    );
    refreshAll();
  }, "evidence:write");
}

export async function recordPaymentAction(input: unknown) {
  return run(async (ctx) => {
    await moneyService.recordPayment(ctx, input);
    refreshAll();
  }, "money:record_payment");
}
export async function voidPaymentAction(input: unknown) {
  return run(async (ctx) => {
    await moneyService.voidPayment(ctx, input);
    refreshAll();
  }, "money:void_payment");
}
export async function addCostAction(input: unknown) {
  return run(async (ctx) => {
    await moneyService.addCost(ctx, input);
    refreshAll();
  }, "money:add_cost");
}
export async function createSettlementAction(input: unknown) {
  return run(async (ctx) => {
    await moneyService.createSettlement(ctx, input);
    refreshAll();
  }, "money:settle_cash");
}

export async function refreshAlertsAction() {
  return run(async (ctx) => {
    const r = await alertService.refresh(ctx);
    refreshAll();
    return r;
  }, "dashboard:view");
}
export async function resolveAlertAction(input: unknown) {
  return run(async (ctx) => {
    await alertService.resolve(ctx, input);
    refreshAll();
  }, "alert:resolve");
}

export async function createDraftAction(input: unknown) {
  return run(async (ctx) => {
    const d = await intakeService.createDraft(ctx, input);
    refreshAll();
    return { id: d.id, parser: d.parser, extractedJson: d.extractedJson };
  }, "intake:use");
}
export async function createMultimodalDraftAction(formData: FormData) {
  return run(async (ctx) => {
    const file = formData.get("file");
    let media:
      | { fileName: string; mimeType: string; sizeBytes: number; bytes: Uint8Array }
      | undefined;
    if (file instanceof File && file.size > 0) {
      media = {
        fileName: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
        bytes: new Uint8Array(await file.arrayBuffer()),
      };
    }
    const d = await intakeService.createDraft(
      ctx,
      {
        transcript: String(formData.get("transcript") ?? ""),
        language: String(formData.get("language") ?? "en"),
        customerId: String(formData.get("customerId") ?? ""),
        parserMode: String(formData.get("parserMode") ?? "AUTO"),
      },
      media,
    );
    refreshAll();
    return { id: d.id, parser: d.parser, extractedJson: d.extractedJson };
  }, "intake:use");
}
export async function confirmDraftAction(input: unknown) {
  return run(async (ctx) => {
    const w = await intakeService.confirm(ctx, input);
    refreshAll();
    return { id: w.id };
  }, "intake:use");
}
export async function discardDraftAction(id: string, reason?: string) {
  return run(async (ctx) => {
    await intakeService.discard(ctx, id, reason);
    refreshAll();
  }, "intake:use");
}

export async function saveStaffAction(id: string | null, input: unknown) {
  return run(async (ctx) => {
    if (id) await staffService.update(ctx, id, input);
    else await staffService.create(ctx, input);
    refreshAll();
  }, "staff:manage");
}
export async function saveSettingsAction(input: unknown) {
  return run(async (ctx) => {
    await settingsService.update(ctx, input);
    refreshAll();
  }, "settings:manage");
}
export async function setTemplateAction(template: string) {
  return run(async (ctx) => {
    await settingsService.setTemplate(ctx, template);
    refreshAll();
  }, "settings:manage");
}
export async function exportDataAction() {
  return run(async (ctx) => JSON.stringify(await settingsService.exportAll(ctx), null, 2), "data:export");
}

/**
 * Removes ALL demo records in this workspace and re-creates the seeded demo data.
 * Requires typing the exact confirmation phrase. Logged to the audit trail before wiping.
 * Strictly blocked in production / Supabase PostgreSQL workspaces unless ALLOW_DEMO_RESET=true.
 */
export async function resetDemoAction(confirmation: string) {
  return run(async (ctx) => {
    assertDemoResetAllowed();
    if (confirmation !== "RESET DEMO DATA") throw new AppError('Type "RESET DEMO DATA" to confirm.');
    await appendAudit(db, { organizationId: ctx.organizationId, action: "DEMO_RESET_REQUESTED", entityType: "Organization", entityId: ctx.organizationId, actor: ctx.actor });
    const { seedDemoData } = await import("../../../prisma/seed-data");
    await seedDemoData(db, { reset: true });
    refreshAll();
  }, "data:reset");
}
