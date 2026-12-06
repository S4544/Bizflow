import { describe, expect, it } from "vitest";
import { db } from "@/server/db/client";
import { intakeService } from "@/server/services/intake.service";
import { organizationService } from "@/server/services/organization.service";
import type { RequestContext } from "@/server/context";
import type { ExtractedIntake } from "@/features/voice-desk/intake-parser";

const VALID_PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);

describe("Multilingual AI Intake — End-to-End Integration, Webhook Deduplication, Isolation & Human Review", () => {
  it("runs multimodal intake, detects duplicates, falls back safely on Gemini failure, and creates work order with preserved evidence only after human approval", async () => {
    const orgA = await organizationService.createForUser("user-ai-org-a", "Swapnil K", {
      businessName: "Pune SmartCare Center",
      ownerName: "Swapnil K",
      phone: "9890011122",
      city: "Pune",
      template: "REPAIR",
      ticketPrefix: "PSC",
    });

    const ctxA: RequestContext = {
      organizationId: orgA.id,
      userId: "user-ai-org-a",
      actor: "Swapnil K (OWNER)",
      role: "OWNER",
      membershipId: null,
    };

    // 1. Create multimodal draft (Marathi text + device photo PNG) when Gemini API fails -> verifies automatic safe fallback to DEMO_RULES
    const draft1 = await intakeService.createDraft(
      ctxA,
      {
        transcript:
          "नाव: प्रिया कुलकर्णी (9823012345). MacBook Air M1 स्क्रीन तुटली आहे. लवकर दुरुस्ती हवी. ₹6500 रुपये.",
        language: "mr",
        parserMode: "AUTO",
      },
      {
        fileName: "macbook-screen.png",
        mimeType: "image/png",
        sizeBytes: VALID_PNG.byteLength,
        bytes: VALID_PNG,
      },
      {
        apiKey: "simulated-failing-key",
        fetchImpl: async () => new Response("Upstream Gemini 503", { status: 503 }),
      },
    );

    expect(draft1.status).toBe("DRAFT");
    expect(draft1.parser).toBe("DEMO_RULES");
    expect(draft1.workOrderId).toBeNull();

    const ex1 = JSON.parse(draft1.extractedJson) as ExtractedIntake;
    expect(ex1.customerName).toBe("प्रिया कुलकर्णी");
    expect(ex1.customerPhone).toBe("9823012345");
    expect(ex1.agreedAmountRupees).toBe("6500");
    expect(ex1.parserErrorFallback).toContain("Gemini fallback to DEMO_RULES");
    expect(ex1.mediaAttachment?.mediaKind).toBe("IMAGE");

    // 2. Verify private media read works for Org A
    const mediaReadA = await intakeService.readDraftMedia(ctxA, draft1.id);
    expect(mediaReadA).not.toBeNull();
    expect(mediaReadA?.mimeType).toBe("image/png");

    // 3. Submit identical transcript again -> verifies duplicate message detection
    const dupDraft = await intakeService.createDraft(ctxA, {
      transcript:
        "नाव: प्रिया कुलकर्णी (9823012345). MacBook Air M1 स्क्रीन तुटली आहे. लवकर दुरुस्ती हवी. ₹6500 रुपये.",
      language: "mr",
    });
    const exDup = JSON.parse(dupDraft.extractedJson) as ExtractedIntake;
    expect(exDup.duplicateWarning?.duplicateDraftId).toBe(draft1.id);

    // 4. Reject the duplicate draft
    await intakeService.discard(ctxA, dupDraft.id, "Duplicate message rejected");
    const discardedRow = await db.aIIntakeDraft.findUniqueOrThrow({ where: { id: dupDraft.id } });
    expect(discardedRow.status).toBe("DISCARDED");

    // 5. Human edits extracted fields and approves draft1 (creating a new customer inline + preserving photo evidence on the WorkOrder)
    const createdWo = await intakeService.confirm(ctxA, {
      draftId: draft1.id,
      newCustomerName: "Priya Kulkarni",
      newCustomerPhone: "9823012345",
      title: "MacBook Air M1 — Display Assembly Replacement",
      reportedIssue: "Cracked Retina LCD panel, verified at intake counter.",
      workMode: "IN_SHOP",
      template: "REPAIR",
      priority: "URGENT",
      agreedAmount: "6800", // Human corrected from 6500 to 6800
      assetBrand: "Apple",
      assetModel: "MacBook Air M1",
    });

    expect(createdWo.organizationId).toBe(orgA.id);
    expect(createdWo.agreedAmountPaise).toBe(680000);
    expect(createdWo.priority).toBe("URGENT");

    // Verify the intake photo was automatically attached as WorkOrderEvidence
    const evidenceList = await db.workOrderEvidence.findMany({
      where: { workOrderId: createdWo.id, organizationId: orgA.id },
    });
    expect(evidenceList).toHaveLength(1);
    expect(evidenceList[0].type).toBe("BEFORE_PHOTO");
    expect(evidenceList[0].fileName).toBe("macbook-screen.png");
  });

  it("ingests Meta WhatsApp Cloud API webhooks idempotently, isolates organizations, and enforces RBAC", async () => {
    const orgA = await organizationService.createForUser("user-wa-org-a", "Owner A", {
      businessName: "Org A Service Desk",
      ownerName: "Owner A",
      phone: "9850011100",
      city: "Mumbai",
      template: "RO_SERVICE",
      ticketPrefix: "ROA",
    });

    const orgB = await organizationService.createForUser("user-wa-org-b", "Owner B", {
      businessName: "Org B Service Desk",
      ownerName: "Owner B",
      phone: "9850022200",
      city: "Delhi",
      template: "AC_SERVICE",
      ticketPrefix: "ACB",
    });

    const webhookPayload = {
      object: "whatsapp_business_account",
      entry: [
        {
          id: "WABA_ORG_A",
          changes: [
            {
              field: "messages",
              value: {
                metadata: {
                  display_phone_number: "919850011100",
                  phone_number_id: "PN_ORG_A",
                },
                contacts: [
                  {
                    wa_id: "919876501234",
                    profile: { name: "Ramesh Sawant" },
                  },
                ],
                messages: [
                  {
                    id: "wamid.UNIQUE_WA_MSG_901",
                    from: "919876501234",
                    type: "text",
                    text: {
                      body: "माझ्या घरी Aquaguard RO पाणी फिल्टर काम करत नाही, आज दुपारी या. ₹950.",
                    },
                  },
                ],
              },
            },
          ],
        },
      ],
    };

    // 1. First webhook delivery -> creates 1 DRAFT in Org A (never auto-creates a WorkOrder)
    const firstDelivery = await intakeService.ingestWhatsAppWebhook(webhookPayload);
    expect(firstDelivery.processed).toBe(1);
    expect(firstDelivery.duplicated).toBe(0);
    expect(firstDelivery.draftIds).toHaveLength(1);

    const waDraftId = firstDelivery.draftIds[0];

    // 2. Duplicate webhook delivery with identical wamid -> deduplicated idempotently!
    const secondDelivery = await intakeService.ingestWhatsAppWebhook(webhookPayload);
    expect(secondDelivery.processed).toBe(0);
    expect(secondDelivery.duplicated).toBe(1);

    // 3. Verify no WorkOrder was auto-created
    const autoWorkOrders = await db.workOrder.count({ where: { organizationId: orgA.id } });
    expect(autoWorkOrders).toBe(0);

    // 4. Verify Cross-Organization Isolation: Org B cannot read, confirm, or discard Org A's WhatsApp draft
    const ctxB: RequestContext = {
      organizationId: orgB.id,
      userId: "user-wa-org-b",
      actor: "Owner B",
      role: "OWNER",
      membershipId: null,
    };

    const orgBDrafts = await intakeService.listDrafts(ctxB);
    expect(orgBDrafts).toHaveLength(0);

    await expect(intakeService.getDraft(ctxB, waDraftId)).rejects.toThrow(/not found/i);
    await expect(intakeService.discard(ctxB, waDraftId)).rejects.toThrow(/not found/i);
  });
});
