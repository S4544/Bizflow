"use server";

import { revalidatePath } from "next/cache";
import { run } from "./helpers";
import { aiAssistantService } from "@/server/services/ai-assistant.service";
import { aiGovernanceService } from "@/server/ai/governance";
import { globalAssistantFeedbackSchema, updateAiSettingsSchema } from "@/server/ai/schemas";

export async function assistWorkOrderAction(input: {
  description: string;
  language: "en" | "hi" | "mr";
}) {
  return run((ctx) => aiAssistantService.assistWorkOrder(ctx, input), "work_order:write");
}

export async function assistVoiceDeskAction(input: {
  mode: "REWRITE_NOTE" | "CUSTOMER_REPLY" | "SERVICE_UPDATE";
  rawText: string;
  targetLanguage: "en" | "hi" | "mr";
  tone: "PROFESSIONAL" | "FRIENDLY" | "CONCISE";
}) {
  return run((ctx) => aiAssistantService.assistVoiceDesk(ctx, input), "intake:use");
}

export async function draftCustomerMessageAction(input: {
  workOrderId: string;
  messageType:
    | "STATUS_UPDATE"
    | "APPOINTMENT_CONFIRMATION"
    | "REPAIR_COMPLETED"
    | "PAYMENT_REMINDER"
    | "FOLLOW_UP"
    | "SUPPORT_REPLY";
  language: "en" | "hi" | "mr";
  customContext?: string;
}) {
  return run((ctx) => aiAssistantService.draftCustomerMessage(ctx, input), "intake:use");
}

export async function generateBusinessInsightsAction(input: {
  rangeKey: "today" | "7d" | "30d" | "90d" | "all";
  language: "en" | "hi" | "mr";
}) {
  return run((ctx) => aiAssistantService.generateBusinessInsights(ctx, input), "reports:view");
}

export async function draftQuotationAction(input: {
  workOrderId: string;
  includeTaxRateBps: number;
  laborNotes?: string;
}) {
  return run((ctx) => aiAssistantService.draftQuotation(ctx, input), "work_order:write");
}

export async function generateInventorySuggestionsAction(input: {
  language: "en" | "hi" | "mr";
}) {
  return run((ctx) => aiAssistantService.generateInventorySuggestions(ctx, input), "inventory:read");
}

export async function updateAiSettingsAction(raw: unknown) {
  return run(async (ctx) => {
    const parsed = updateAiSettingsSchema.parse(raw);
    const updated = await aiGovernanceService.updateSettings(ctx, parsed);
    revalidatePath("/settings");
    return updated;
  }, "settings:manage");
}

export async function submitGlobalAssistantFeedbackAction(raw: unknown) {
  return run(async (ctx) => {
    const parsed = globalAssistantFeedbackSchema.parse(raw);
    await aiGovernanceService.recordFeedback(ctx, parsed);
    return { recorded: true };
  }, "dashboard:view");
}
