import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { db } from "../db/client";
import { AppError } from "@/lib/errors";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { validateIntakeMedia } from "@/lib/uploads";
import {
  DemoRulesParser,
  type DuplicateWarningInfo,
  type ExtractedIntake,
  type IntakeMediaAttachment,
  type IntakeMediaInput,
} from "@/features/voice-desk/intake-parser";
import {
  getGeminiConfig,
  GeminiIntakeParser,
  resolveIntakeParser,
  type GeminiAdapterOptions,
} from "../adapters/gemini-intake.adapter";
import { aiGovernanceService } from "../ai/governance";
import {
  downloadWhatsAppMedia,
  extractWhatsAppMessages,
  getWhatsAppConfig,
  normalizeIndianPhone,
} from "../adapters/whatsapp-cloud.adapter";
import {
  entityIdSchema,
  intakeConfirmSchema,
  intakeMultimodalParseSchema,
  intakeParseSchema,
  workOrderSchema,
} from "../validation/schemas";
import { paiseToRupees } from "@/domain/calculations/money";
import { normalizePhone } from "@/domain/validations/phone";
import { assertPermission } from "../auth/permissions";
import { assertRateLimit, RATE_LIMIT_RULES } from "../security/rate-limit";
import { workOrderService } from "./work-order.service";
import { EVIDENCE_BUCKET, UPLOAD_DIR } from "./evidence.service";
import { appendAudit, appendEvent } from "../repositories/events.repository";
import { getTemplate } from "@/templates";
import type { RequestContext } from "../context";
import type { Language } from "@/domain/models/constants";

function shouldUseSupabaseStorage(): boolean {
  return (
    isSupabaseConfigured() &&
    Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()) &&
    process.env.VITEST !== "true"
  );
}

async function storeIntakeMediaFile(
  organizationId: string,
  media: IntakeMediaInput,
): Promise<IntakeMediaAttachment> {
  const { ext, mediaKind } = validateIntakeMedia({
    name: media.fileName,
    type: media.mimeType,
    size: media.sizeBytes,
    bytes: media.bytes,
  });
  const storedName = `intake-${randomUUID()}${ext}`;
  const cleanFileName = media.fileName.replace(/[^\w.\- ]/g, "_").slice(0, 120) || storedName;
  const cleanMime = media.mimeType.split(";")[0].trim().toLowerCase();

  if (shouldUseSupabaseStorage()) {
    const objectPath = `${organizationId}/intake/${storedName}`;
    const admin = createSupabaseAdminClient();
    const { error } = await admin.storage.from(EVIDENCE_BUCKET).upload(objectPath, media.bytes, {
      contentType: cleanMime,
      upsert: false,
    });
    if (error) {
      throw new AppError("Failed to store intake media file securely.");
    }
    return {
      fileName: cleanFileName,
      mimeType: cleanMime,
      sizeBytes: media.sizeBytes,
      filePath: objectPath,
      mediaKind,
    };
  }

  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, storedName), media.bytes);
  return {
    fileName: cleanFileName,
    mimeType: cleanMime,
    sizeBytes: media.sizeBytes,
    filePath: storedName,
    mediaKind,
  };
}

async function detectDuplicatesForDraft(
  organizationId: string,
  transcript: string,
  extractedPhone: string,
  selectedCustomerId?: string,
): Promise<{ matchedCustomerId?: string; duplicateWarning?: DuplicateWarningInfo }> {
  let matchedCustomerId = selectedCustomerId;
  const warnings: string[] = [];
  let dupInfo: DuplicateWarningInfo | undefined;

  if (!matchedCustomerId && extractedPhone) {
    const normPhone = normalizePhone(extractedPhone);
    const existingCustomer = await db.customer.findFirst({
      where: {
        organizationId,
        OR: [{ phone: normPhone }, { phone: extractedPhone }],
      },
    });
    if (existingCustomer) {
      matchedCustomerId = existingCustomer.id;
      warnings.push(
        `Matched existing customer profile: ${existingCustomer.fullName} (${existingCustomer.phone}).`,
      );
      dupInfo = {
        customerId: existingCustomer.id,
        customerName: existingCustomer.fullName,
        customerPhone: existingCustomer.phone,
        reason: warnings.join(" "),
      };
    }
  }

  const trimmed = transcript.trim();
  if (trimmed.length >= 10) {
    const existingDraft = await db.aIIntakeDraft.findFirst({
      where: {
        organizationId,
        transcript: trimmed,
        status: { in: ["DRAFT", "CONFIRMED"] },
      },
      orderBy: { createdAt: "desc" },
    });
    if (existingDraft) {
      warnings.push(
        `Duplicate message detected (matches existing intake draft #${existingDraft.id.slice(-6)} with status ${existingDraft.status}).`,
      );
      dupInfo = {
        ...dupInfo,
        duplicateDraftId: existingDraft.id,
        reason: warnings.join(" "),
      };
    }
  }

  return { matchedCustomerId, duplicateWarning: dupInfo };
}

export interface MessagingProvider {
  readonly connected: boolean;
  send(to: string, body: string): Promise<{ deliveryStatus: string }>;
}

export const whatsappProvider: MessagingProvider = {
  get connected() {
    return getWhatsAppConfig().status.connected;
  },
  async send() {
    if (!getWhatsAppConfig().status.connected) {
      throw new AppError("WhatsApp is not connected.");
    }
    throw new AppError("Outbound WhatsApp messaging requires template approval.");
  },
};

export const intakeService = {
  getIntegrationStatus() {
    const gemini = getGeminiConfig();
    const wa = getWhatsAppConfig();
    return {
      gemini: {
        connected: gemini.configured,
        model: gemini.model,
        statusLabel: gemini.configured ? ("CONNECTED" as const) : ("NOT_CONNECTED" as const),
        missingEnvVars: gemini.configured ? [] : ["GEMINI_API_KEY"],
      },
      whatsapp: {
        connected: wa.status.connected,
        webhookReady: wa.status.webhookReady,
        mediaDownloadReady: wa.status.mediaDownloadReady,
        statusLabel: wa.status.connected
          ? ("CONNECTED" as const)
          : wa.status.webhookReady
            ? ("PARTIAL" as const)
            : ("NOT_CONNECTED" as const),
        missingEnvVars: wa.status.missingEnvVars,
        webhookEndpoint: "/api/webhooks/whatsapp",
      },
      demoParser: {
        available: true,
        id: "DEMO_RULES",
        label: "Demo Rules Parser (Deterministic · Not AI)",
      },
    };
  },

  async createDraft(
    ctx: RequestContext,
    raw: unknown,
    media?: IntakeMediaInput,
    geminiOptions?: GeminiAdapterOptions,
  ) {
    assertPermission(ctx, "intake:use");
    await assertRateLimit(ctx.organizationId, RATE_LIMIT_RULES.AI_INTAKE_DRAFT, {
      organizationId: ctx.organizationId,
      auditActions: ["INTAKE_DRAFT_CREATED"],
    });

    const input = media ? intakeMultimodalParseSchema.parse(raw) : intakeParseSchema.parse(raw);
    if (!input.transcript.trim() && !media) {
      throw new AppError("Provide a text transcript or a supported media attachment.");
    }

    if (input.customerId) {
      const c = await db.customer.findFirst({
        where: { id: input.customerId, organizationId: ctx.organizationId },
      });
      if (!c) throw new AppError("Selected customer does not exist.", "NOT_FOUND");
    }

    let storedMedia: IntakeMediaAttachment | undefined;
    if (media) {
      storedMedia = await storeIntakeMediaFile(ctx.organizationId, media);
    }

    let parser = geminiOptions
      ? new GeminiIntakeParser(geminiOptions)
      : resolveIntakeParser(input.parserMode);
    let extracted: ExtractedIntake;
    let parserErrorFallback: string | undefined;

    if (parser.isAI) {
      const aiCfg = await aiGovernanceService.getConfig(ctx.organizationId);
      if (!aiCfg.enabled || !aiCfg.features.documentExtraction) {
        if (input.parserMode === "GEMINI") {
          throw new AppError(
            "AI document extraction is disabled by your workspace administrator in Settings.",
            "FORBIDDEN",
          );
        }
        parser = new DemoRulesParser();
        parserErrorFallback = "AI extraction disabled in Settings — used deterministic DEMO_RULES fallback.";
      }
    }

    try {
      extracted = await parser.parse({
        transcript: input.transcript,
        language: input.language as Language,
        media,
      });
      await aiGovernanceService.recordOutcome(ctx, {
        feature: "documentExtraction",
        source: parser.isAI ? "GEMINI" : "DEMO_RULES",
      });
    } catch (err) {
      if (input.parserMode === "GEMINI") {
        await aiGovernanceService.recordOutcome(ctx, {
          feature: "documentExtraction",
          source: "ERROR",
          errorSummary: err instanceof Error ? err.message : "Gemini extraction failed",
        });
        throw err;
      }
      // In AUTO mode, fall back safely to DemoRulesParser so intake is never lost
      const fallbackMsg = err instanceof Error ? err.message : "Gemini API unavailable";
      parserErrorFallback = `Gemini fallback to DEMO_RULES: ${fallbackMsg}`;
      await aiGovernanceService.recordOutcome(ctx, {
        feature: "documentExtraction",
        source: "ERROR",
        errorSummary: fallbackMsg,
      });
      parser = new DemoRulesParser();
      extracted = await parser.parse({
        transcript: input.transcript || (media ? `Media upload: ${media.fileName}` : "Customer intake"),
        language: input.language as Language,
        media,
      });
    }

    const { matchedCustomerId, duplicateWarning } = await detectDuplicatesForDraft(
      ctx.organizationId,
      input.transcript,
      extracted.customerPhone,
      input.customerId,
    );

    const enriched: ExtractedIntake = {
      ...extracted,
      sourceChannel: "WEB",
      mediaAttachment: storedMedia,
      duplicateWarning,
      parserErrorFallback,
    };

    const effectiveTranscript =
      input.transcript.trim() ||
      (storedMedia ? `[${storedMedia.mediaKind}: ${storedMedia.fileName}]` : "Customer intake");

    const draft = await db.aIIntakeDraft.create({
      data: {
        organizationId: ctx.organizationId,
        customerId: matchedCustomerId,
        language: input.language,
        transcript: effectiveTranscript,
        parser: parser.id,
        extractedJson: JSON.stringify(enriched),
      },
    });

    await appendAudit(db, {
      organizationId: ctx.organizationId,
      action: "INTAKE_DRAFT_CREATED",
      entityType: "AIIntakeDraft",
      entityId: draft.id,
      actor: ctx.actor,
      detail: `${parser.id} (${input.language.toUpperCase()})${storedMedia ? " + " + storedMedia.mediaKind : ""}`,
    });

    return draft;
  },

  /**
   * Ingests verified Meta WhatsApp Cloud API webhook events into organization-isolated AI Intake drafts.
   * Never creates a WorkOrder automatically — always lands in status = "DRAFT" for human review.
   */
  async ingestWhatsAppWebhook(
    rawPayload: unknown,
    options: {
      organizationId?: string;
      geminiOptions?: GeminiAdapterOptions;
      mediaFetchImpl?: typeof fetch;
      accessTokenOverride?: string;
    } = {},
  ) {
    const messages = extractWhatsAppMessages(rawPayload);
    let processed = 0;
    let duplicated = 0;
    let unsupported = 0;
    let unresolvedOrg = 0;
    const draftIds: string[] = [];

    for (const msg of messages) {
      // 1. Resolve organization isolation
      let orgId = options.organizationId?.trim() || "";
      if (!orgId && msg.displayPhoneNumber) {
        const normDisplay = normalizeIndianPhone(msg.displayPhoneNumber);
        if (normDisplay) {
          const matchedProfile = await db.businessProfile.findFirst({
            where: {
              OR: [{ phone: normDisplay }, { phone: msg.displayPhoneNumber }],
            },
          });
          if (matchedProfile) {
            orgId = matchedProfile.organizationId;
          }
        }
      }
      if (!orgId) {
        const defaultOrgId = getWhatsAppConfig().defaultOrgId;
        if (defaultOrgId) {
          const exists = await db.organization.findUnique({ where: { id: defaultOrgId } });
          if (exists) orgId = exists.id;
        }
      }

      if (!orgId) {
        unresolvedOrg++;
        continue;
      }

      // 2. Deduplication check by wamid within the resolved organization
      const wamidTag = `[wamid:${msg.externalMessageId}]`;
      const existingComm = await db.communicationLog.findFirst({
        where: {
          organizationId: orgId,
          channel: "WHATSAPP",
          body: { startsWith: wamidTag },
        },
      });
      if (existingComm) {
        duplicated++;
        continue;
      }

      // 3. Match existing customer in this organization by sender phone
      const existingCustomer = msg.senderPhone
        ? await db.customer.findFirst({
            where: {
              organizationId: orgId,
              OR: [{ phone: msg.senderPhone }, { phone: `+91${msg.senderPhone}` }],
            },
          })
        : null;

      // 4. Handle unsupported message types safely
      if (msg.messageType === "unsupported") {
        await db.communicationLog.create({
          data: {
            organizationId: orgId,
            customerId: existingCustomer?.id,
            channel: "WHATSAPP",
            direction: "INBOUND",
            body: `${wamidTag} ${msg.textBody}`,
            deliveryStatus: "UNSUPPORTED_TYPE",
            consentGiven: true,
          },
        });
        unsupported++;
        continue;
      }

      // 5. Download & validate media attachment if present and token available
      let mediaInput: IntakeMediaInput | undefined;
      let storedMedia: IntakeMediaAttachment | undefined;
      let mediaDownloadNote = "";

      if (msg.media) {
        const token = options.accessTokenOverride ?? getWhatsAppConfig().accessToken;
        if (token) {
          try {
            const downloaded = await downloadWhatsAppMedia(
              msg.media.mediaId,
              msg.media.fileName,
              msg.media.mimeType,
              { accessToken: token, fetchImpl: options.mediaFetchImpl },
            );
            mediaInput = downloaded;
            storedMedia = await storeIntakeMediaFile(orgId, downloaded);
          } catch (err) {
            mediaDownloadNote =
              err instanceof Error ? ` [Media download failed: ${err.message}]` : " [Media download failed]";
          }
        } else {
          mediaDownloadNote = " [Media reference stored; configure WHATSAPP_ACCESS_TOKEN to download binary]";
        }
      }

      const transcriptText =
        [msg.textBody, mediaDownloadNote].filter(Boolean).join(" ").trim() ||
        (msg.media ? `[WhatsApp ${msg.messageType}: ${msg.media.fileName}]` : "WhatsApp intake message");

      // 6. Log inbound communication reference first
      await db.communicationLog.create({
        data: {
          organizationId: orgId,
          customerId: existingCustomer?.id,
          channel: "WHATSAPP",
          direction: "INBOUND",
          body: `${wamidTag} From ${msg.senderName || "Customer"} (${msg.senderPhone}): ${transcriptText}`.slice(
            0,
            1000,
          ),
          deliveryStatus: "RECEIVED",
          consentGiven: true,
        },
      });

      // 7. Run through AI Intake Parser (Gemini if configured, otherwise DemoRulesParser)
      let parser = options.geminiOptions
        ? new GeminiIntakeParser(options.geminiOptions)
        : resolveIntakeParser("AUTO");
      let extracted: ExtractedIntake;
      let parserErrorFallback: string | undefined;

      try {
        extracted = await parser.parse({
          transcript: transcriptText,
          language: "en",
          media: mediaInput,
        });
      } catch (err) {
        const fallbackMsg = err instanceof Error ? err.message : "Gemini API error";
        parserErrorFallback = `Gemini fallback to DEMO_RULES: ${fallbackMsg}`;
        parser = new DemoRulesParser();
        extracted = await parser.parse({
          transcript: transcriptText,
          language: "en",
          media: mediaInput,
        });
      }

      const customerName = extracted.customerName || msg.senderName || existingCustomer?.fullName || "";
      const customerPhone = extracted.customerPhone || msg.senderPhone || existingCustomer?.phone || "";
      const missingFields = extracted.missingFields.filter((f) => {
        if (f === "customerName" && customerName) return false;
        if (f === "customerPhone" && customerPhone) return false;
        return true;
      });

      const { duplicateWarning } = await detectDuplicatesForDraft(
        orgId,
        transcriptText,
        customerPhone,
        existingCustomer?.id,
      );

      const enriched: ExtractedIntake = {
        ...extracted,
        customerName,
        customerPhone,
        missingFields,
        fieldProvenance: {
          ...extracted.fieldProvenance,
          customerName: extracted.customerName
            ? "EXTRACTED"
            : customerName
              ? "EXTRACTED"
              : "MISSING",
          customerPhone: customerPhone ? "EXTRACTED" : "MISSING",
        },
        sourceChannel: "WHATSAPP",
        externalMessageId: msg.externalMessageId,
        mediaAttachment: storedMedia,
        duplicateWarning,
        parserErrorFallback,
      };

      const draft = await db.aIIntakeDraft.create({
        data: {
          organizationId: orgId,
          customerId: existingCustomer?.id,
          language:
            extracted.detectedLanguage === "hi" || extracted.detectedLanguage === "mr"
              ? extracted.detectedLanguage
              : "en",
          transcript: transcriptText,
          parser: parser.id,
          extractedJson: JSON.stringify(enriched),
          status: "DRAFT",
        },
      });

      await appendAudit(db, {
        organizationId: orgId,
        action: "WHATSAPP_INTAKE_RECEIVED",
        entityType: "AIIntakeDraft",
        entityId: draft.id,
        actor: "WhatsApp Cloud Webhook",
        detail: `${msg.externalMessageId} (${parser.id})`,
      });

      processed++;
      draftIds.push(draft.id);
    }

    return {
      processed,
      duplicated,
      unsupported,
      unresolvedOrg,
      draftIds,
    };
  },

  listDrafts(ctx: RequestContext, limit = 25) {
    assertPermission(ctx, "intake:use");
    return db.aIIntakeDraft.findMany({
      where: { organizationId: ctx.organizationId },
      orderBy: { createdAt: "desc" },
      take: limit,
      include: { customer: true },
    });
  },

  async getDraft(ctx: RequestContext, rawDraftId: string) {
    assertPermission(ctx, "intake:use");
    const draftId = entityIdSchema.parse(rawDraftId);
    const draft = await db.aIIntakeDraft.findFirst({
      where: { id: draftId, organizationId: ctx.organizationId },
      include: { customer: true },
    });
    if (!draft) throw new AppError("Intake draft not found.", "NOT_FOUND");
    return draft;
  },

  async readDraftMedia(ctx: RequestContext, rawDraftId: string) {
    assertPermission(ctx, "intake:use");
    const draftId = entityIdSchema.parse(rawDraftId);
    const draft = await db.aIIntakeDraft.findFirst({
      where: { id: draftId, organizationId: ctx.organizationId },
    });
    if (!draft) return null;

    let parsed: ExtractedIntake | null = null;
    try {
      parsed = JSON.parse(draft.extractedJson) as ExtractedIntake;
    } catch {
      return null;
    }
    const media = parsed?.mediaAttachment;
    if (!media?.filePath) return null;

    if (
      media.filePath.includes("/") &&
      isSupabaseConfigured() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
    ) {
      const admin = createSupabaseAdminClient();
      const { data, error } = await admin.storage.from(EVIDENCE_BUCKET).download(media.filePath);
      if (error || !data) return null;
      return {
        bytes: Buffer.from(await data.arrayBuffer()),
        mimeType: media.mimeType,
        fileName: media.fileName,
      };
    }

    const safe = path.basename(media.filePath);
    try {
      const bytes = await fs.readFile(path.join(UPLOAD_DIR, safe));
      return { bytes, mimeType: media.mimeType, fileName: media.fileName };
    } catch {
      return null;
    }
  },

  /** A work order is created only here, after a human has reviewed and confirmed the fields. */
  async confirm(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "intake:use");
    const input = intakeConfirmSchema.parse(raw);
    const tpl = getTemplate(input.template);

    return db.$transaction(async (tx) => {
      // Resolve or create customer within the same organization
      let targetCustomerId = input.customerId;
      if (!targetCustomerId) {
        const normPhone = normalizePhone(input.newCustomerPhone);
        const existingByPhone = await tx.customer.findFirst({
          where: { organizationId: ctx.organizationId, phone: normPhone },
        });
        if (existingByPhone) {
          targetCustomerId = existingByPhone.id;
        } else {
          const createdCustomer = await tx.customer.create({
            data: {
              organizationId: ctx.organizationId,
              fullName: input.newCustomerName.trim(),
              phone: normPhone,
            },
          });
          await appendAudit(tx, {
            organizationId: ctx.organizationId,
            action: "CUSTOMER_CREATED",
            entityType: "Customer",
            entityId: createdCustomer.id,
            actor: ctx.actor,
            detail: `${createdCustomer.fullName} (via AI Intake Approval)`,
          });
          targetCustomerId = createdCustomer.id;
        }
      } else {
        const existingCustomer = await tx.customer.findFirst({
          where: { id: targetCustomerId, organizationId: ctx.organizationId },
        });
        if (!existingCustomer) {
          throw new AppError("Selected customer does not exist in this workspace.", "NOT_FOUND");
        }
      }

      const claimed = await tx.aIIntakeDraft.updateMany({
        where: { id: input.draftId, organizationId: ctx.organizationId, status: "DRAFT" },
        data: { status: "CONFIRMED", confirmedAt: new Date(), customerId: targetCustomerId },
      });
      if (claimed.count === 0) {
        const existing = await tx.aIIntakeDraft.findFirst({
          where: { id: input.draftId, organizationId: ctx.organizationId },
        });
        if (!existing) throw new AppError("Draft not found.", "NOT_FOUND");
        throw new AppError("This draft has already been processed.", "CONFLICT");
      }

      const draft = await tx.aIIntakeDraft.findUniqueOrThrow({ where: { id: input.draftId } });
      let extracted: Partial<ExtractedIntake> = {};
      try {
        extracted = JSON.parse(draft.extractedJson) as Partial<ExtractedIntake>;
      } catch {
        extracted = {};
      }

      const woInput = workOrderSchema.parse({
        template: input.template,
        workMode: input.workMode,
        customerId: targetCustomerId,
        title: input.title,
        reportedIssue: input.reportedIssue,
        priority: input.priority,
        agreedAmount: paiseToRupees(input.agreedAmount),
        scheduledAt: input.scheduledAt?.toISOString(),
        language: draft.language,
        assetKind: extracted.deviceType && extracted.deviceType !== "OTHER" ? extracted.deviceType : tpl.defaultAssetKind,
        assetBrand: input.assetBrand || extracted.brand || "",
        assetModel: input.assetModel || extracted.model || "",
      });

      const sourceTag =
        draft.parser === "GEMINI"
          ? "VOICEDESK_GEMINI_AI"
          : extracted.sourceChannel === "WHATSAPP"
            ? "WHATSAPP_INTAKE_REVIEWED"
            : "VOICEDESK_DEMO_PARSER";

      const wo = await workOrderService.createInTx(tx, ctx, woInput, sourceTag);
      await tx.aIIntakeDraft.update({ where: { id: draft.id }, data: { workOrderId: wo.id } });

      // Preserve original intake media on the created WorkOrder as an Evidence record
      if (extracted.mediaAttachment?.filePath && extracted.mediaAttachment.mediaKind !== "AUDIO") {
        const evType =
          extracted.mediaAttachment.mediaKind === "IMAGE" ? "BEFORE_PHOTO" : "SERVICE_DOCUMENT";
        const e = await tx.workOrderEvidence.create({
          data: {
            organizationId: ctx.organizationId,
            workOrderId: wo.id,
            type: evType,
            note: `Attached from AI Intake Draft #${draft.id.slice(-6)}`,
            fileName: extracted.mediaAttachment.fileName,
            mimeType: extracted.mediaAttachment.mimeType,
            sizeBytes: extracted.mediaAttachment.sizeBytes,
            filePath: extracted.mediaAttachment.filePath,
            createdBy: ctx.actor,
          },
        });
        await appendEvent(tx, {
          organizationId: ctx.organizationId,
          workOrderId: wo.id,
          actor: ctx.actor,
          type: "EVIDENCE_ADDED",
          description: `Intake media attached: ${extracted.mediaAttachment.fileName}`,
          relatedType: "WorkOrderEvidence",
          relatedId: e.id,
        });
      }

      await appendAudit(tx, {
        organizationId: ctx.organizationId,
        action: "INTAKE_CONFIRMED",
        entityType: "AIIntakeDraft",
        entityId: draft.id,
        actor: ctx.actor,
        detail: `${wo.ticketNumber} (${draft.parser})`,
      });
      return wo;
    });
  },

  async discard(ctx: RequestContext, rawDraftId: string, reason?: string) {
    assertPermission(ctx, "intake:use");
    const draftId = entityIdSchema.parse(rawDraftId);
    const d = await db.aIIntakeDraft.findFirst({
      where: { id: draftId, organizationId: ctx.organizationId },
    });
    if (!d) throw new AppError("Draft not found.", "NOT_FOUND");
    if (d.status !== "DRAFT") throw new AppError("This draft has already been processed.", "CONFLICT");

    await db.aIIntakeDraft.update({ where: { id: draftId }, data: { status: "DISCARDED" } });
    await appendAudit(db, {
      organizationId: ctx.organizationId,
      action: "INTAKE_DISCARDED",
      entityType: "AIIntakeDraft",
      entityId: draftId,
      actor: ctx.actor,
      detail: reason ? reason.slice(0, 200) : "Rejected during human review",
    });
  },
};
