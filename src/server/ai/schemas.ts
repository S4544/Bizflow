import { z } from "zod";
import {
  ASSET_KINDS,
  LANGUAGES,
  PRIORITIES,
  TEMPLATE_IDS,
  WORK_MODES,
} from "@/domain/models/constants";

/**
 * AI Feature Keys — controlled per-organization in OrganizationModule("ai_assistant_config").
 */
export const AI_FEATURE_KEYS = [
  "workOrderAssistant",
  "voiceDeskAssistant",
  "customerCommunication",
  "businessInsights",
  "quotationAssistant",
  "documentExtraction",
  "inventorySuggestions",
  "globalAssistant",
] as const;

export type AiFeatureKey = (typeof AI_FEATURE_KEYS)[number];

export const AI_FEATURE_LABELS: Record<AiFeatureKey, string> = {
  workOrderAssistant: "Smart Work Order Assistant",
  voiceDeskAssistant: "VoiceDesk Rewrite & Reply",
  customerCommunication: "Customer Communication Drafts",
  businessInsights: "Business Insights & Trend Explanations",
  quotationAssistant: "Quotation & Estimate Assistant",
  documentExtraction: "Document & Media Intake Extraction",
  inventorySuggestions: "Inventory & Operational Suggestions",
  globalAssistant: "Website-Wide AI Assistant",
};

/**
 * Neutralizes common prompt-injection patterns and enforces strict input length caps
 * before untrusted user text is placed inside delimited data blocks sent to Gemini.
 */
export function sanitizePromptInput(text: string, maxChars = 2000): string {
  return text
    .replace(/\u0000/g, "")
    .replace(/```/g, "'''")
    .replace(/<\/?(?:system|assistant|instruction|developer|tool)[^>]*>/gi, "[redacted-tag]")
    .trim()
    .slice(0, maxChars);
}

/**
 * Strips sensitive tokens, API keys, passwords, and raw database URLs from error strings
 * before logging or returning to callers.
 */
export function sanitizeAiErrorMessage(raw: unknown): string {
  const text = raw instanceof Error ? raw.message : String(raw ?? "AI request failed");
  return text
    .replace(/AIza[0-9A-Za-z\-_]{20,}/g, "[REDACTED_KEY]")
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, "Bearer [REDACTED]")
    .replace(/x-goog-api-key[:=\s]+[^\s,;]+/gi, "x-goog-api-key=[REDACTED]")
    .replace(/postgres(?:ql)?:\/\/[^\s]+/gi, "[REDACTED_DB_URL]")
    .replace(/sk-[A-Za-z0-9]{16,}/g, "[REDACTED_KEY]")
    .slice(0, 260);
}

/**
 * Masks phone numbers and emails when sending context to external AI models
 * where full PII is unnecessary (e.g., drafting generic messages or analyzing work orders).
 */
export function minimizeCustomerName(fullName: string): string {
  const first = fullName.trim().split(/\s+/)[0] || "Customer";
  return first.slice(0, 40);
}

// ============================================================================
// A. AI Smart Work Order Assistant
// ============================================================================

export const workOrderAssistInputSchema = z.object({
  description: z.string().trim().min(5, "Describe the customer issue in at least 5 characters.").max(2000),
  language: z.enum(LANGUAGES).default("en"),
});

export const workOrderAssistOutputSchema = z.object({
  title: z.string().trim().min(2).max(160),
  summary: z.string().trim().min(2).max(500),
  template: z.enum(TEMPLATE_IDS).default("REPAIR"),
  workMode: z.enum(WORK_MODES).default("IN_SHOP"),
  priority: z.enum(PRIORITIES).default("NORMAL"),
  assetKind: z.enum(ASSET_KINDS).default("OTHER"),
  assetBrand: z.string().trim().max(80).default(""),
  assetModel: z.string().trim().max(80).default(""),
  customerReportedSymptoms: z.array(z.string().trim().min(1).max(200)).max(8).default([]),
  suggestedInspectionChecklist: z.array(z.string().trim().min(1).max(200)).max(8).default([]),
  missingInformation: z.array(z.string().trim().min(1).max(120)).max(8).default([]),
  detectedLanguage: z.enum(["en", "hi", "mr", "mixed"]).default("en"),
});

export type WorkOrderAssistOutput = z.infer<typeof workOrderAssistOutputSchema>;

// ============================================================================
// B. AI VoiceDesk Rewrite, Reply & Service Update Assistant
// ============================================================================

export const voiceDeskAssistInputSchema = z.object({
  mode: z.enum(["REWRITE_NOTE", "CUSTOMER_REPLY", "SERVICE_UPDATE"]),
  rawText: z.string().trim().min(5, "Enter at least 5 characters of notes or transcript.").max(2000),
  targetLanguage: z.enum(LANGUAGES).default("en"),
  tone: z.enum(["PROFESSIONAL", "FRIENDLY", "CONCISE"]).default("PROFESSIONAL"),
});

export const voiceDeskAssistOutputSchema = z.object({
  rewrittenText: z.string().trim().min(3).max(1500),
  keyPoints: z.array(z.string().trim().min(1).max(200)).max(6).default([]),
  cautionNote: z.string().trim().max(240).default("Review and verify all details before sharing."),
});

export type VoiceDeskAssistOutput = z.infer<typeof voiceDeskAssistOutputSchema>;

// ============================================================================
// C. AI Customer Communication Assistant
// ============================================================================

export const CUSTOMER_MESSAGE_TYPES = [
  "STATUS_UPDATE",
  "APPOINTMENT_CONFIRMATION",
  "REPAIR_COMPLETED",
  "PAYMENT_REMINDER",
  "FOLLOW_UP",
  "SUPPORT_REPLY",
] as const;

export const customerMessageInputSchema = z.object({
  workOrderId: z.string().trim().min(1),
  messageType: z.enum(CUSTOMER_MESSAGE_TYPES),
  language: z.enum(LANGUAGES).default("en"),
  customContext: z.string().trim().max(400).optional(),
});

export const customerMessageOutputSchema = z.object({
  subject: z.string().trim().min(2).max(120),
  messageBody: z.string().trim().min(10).max(1500),
  channelSuggestion: z.enum(["WHATSAPP", "SMS", "EMAIL"]).default("WHATSAPP"),
  safetyDisclaimer: z
    .string()
    .trim()
    .max(240)
    .default("Draft only — review facts and send manually."),
});

export type CustomerMessageOutput = z.infer<typeof customerMessageOutputSchema>;

// ============================================================================
// D. AI Business Insights
// ============================================================================

export const businessInsightsInputSchema = z.object({
  rangeKey: z.enum(["today", "7d", "30d", "90d", "all"]).default("30d"),
  language: z.enum(LANGUAGES).default("en"),
});

export const businessInsightsOutputSchema = z.object({
  executiveSummary: z.string().trim().min(10).max(800),
  keyTrends: z.array(z.string().trim().min(3).max(260)).max(6).default([]),
  attentionItems: z.array(z.string().trim().min(3).max(260)).max(6).default([]),
  recommendedActions: z.array(z.string().trim().min(3).max(260)).max(6).default([]),
});

export type BusinessInsightsOutput = z.infer<typeof businessInsightsOutputSchema>;

// ============================================================================
// E. AI Quotation & Estimate Assistant
// ============================================================================

export const quotationAssistInputSchema = z.object({
  workOrderId: z.string().trim().min(1),
  includeTaxRateBps: z.number().int().min(0).max(2800).default(1800),
  laborNotes: z.string().trim().max(400).optional(),
});

export const quotationModelProposalSchema = z.object({
  rationale: z.string().trim().min(5).max(500),
  proposedItems: z
    .array(
      z.object({
        catalogId: z.string().trim().max(80).nullable().optional(),
        label: z.string().trim().min(2).max(140),
        kind: z.enum(["PART", "LABOR", "SERVICE"]),
        quantity: z.number().int().min(1).max(20).default(1),
      }),
    )
    .max(12)
    .default([]),
  customerNote: z.string().trim().max(400).default(""),
  caveats: z.array(z.string().trim().max(200)).max(5).default([]),
});

// ============================================================================
// G. AI Inventory & Operational Suggestions
// ============================================================================

export const inventorySuggestionsInputSchema = z.object({
  language: z.enum(LANGUAGES).default("en"),
});

export const inventorySuggestionsOutputSchema = z.object({
  summary: z.string().trim().min(10).max(600),
  restockPriorities: z
    .array(
      z.object({
        skuOrName: z.string().trim().min(1).max(120),
        urgency: z.enum(["HIGH", "MEDIUM", "LOW"]),
        reason: z.string().trim().min(3).max(240),
      }),
    )
    .max(8)
    .default([]),
  operationalObservations: z.array(z.string().trim().min(3).max(240)).max(6).default([]),
});

export type InventorySuggestionsOutput = z.infer<typeof inventorySuggestionsOutputSchema>;

// ============================================================================
// H. Website-Wide Read-Only AI Assistant
// ============================================================================

export const globalAssistantHistoryItemSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(1000),
});

export const globalAssistantInputSchema = z.object({
  message: z.string().trim().min(2, "Please enter a question.").max(1500),
  currentPath: z
    .string()
    .trim()
    .max(120)
    .regex(/^\/[a-zA-Z0-9\-_/]*$/, "Invalid page path.")
    .default("/dashboard"),
  dateRangeKey: z.enum(["today", "7d", "30d", "90d", "all"]).default("30d"),
  language: z.enum(LANGUAGES).default("en"),
  history: z.array(globalAssistantHistoryItemSchema).max(6).default([]),
});

export const globalAssistantOutputSchema = z.object({
  reply: z.string().trim().min(5).max(2200),
  steps: z.array(z.string().trim().min(2).max(240)).max(6).default([]),
  suggestedRoutes: z
    .array(
      z.object({
        href: z.string().trim().min(1).max(80),
        label: z.string().trim().min(2).max(60),
      }),
    )
    .max(4)
    .default([]),
  followUpPrompts: z.array(z.string().trim().min(3).max(120)).max(3).default([]),
});

export type GlobalAssistantOutput = z.infer<typeof globalAssistantOutputSchema>;

export const globalAssistantFeedbackSchema = z.object({
  rating: z.enum(["HELPFUL", "UNHELPFUL"]),
  currentPath: z
    .string()
    .trim()
    .max(120)
    .regex(/^\/[a-zA-Z0-9\-_/]*$/)
    .default("/dashboard"),
});

// ============================================================================
// Admin AI Governance Settings
// ============================================================================

export const updateAiSettingsSchema = z.object({
  enabled: z.boolean(),
  dailyOrgLimit: z.number().int().min(5).max(5000).optional(),
  hourlyUserLimit: z.number().int().min(2).max(500).optional(),
  features: z.record(z.enum(AI_FEATURE_KEYS), z.boolean()).optional(),
});
