import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/server/db/client";
import { organizationService } from "@/server/services/organization.service";
import { customerService } from "@/server/services/customer.service";
import { workOrderService } from "@/server/services/work-order.service";
import { aiAssistantService } from "@/server/services/ai-assistant.service";
import { aiGovernanceService, clearDuplicateRequestGuard } from "@/server/ai/governance";
import type { RequestContext } from "@/server/context";

describe("BizFlow AI Assistants — Integration, RBAC, Multi-Tenant Isolation & Governance Security", () => {
  beforeEach(() => {
    clearDuplicateRequestGuard();
  });

  it("executes all AI workflows with mocked Gemini, respects RBAC & cross-tenant isolation, enforces quotas/toggles, and mutates zero business records", async () => {
    const orgA = await organizationService.createForUser("user-ai-sec-a", "Owner A", {
      businessName: "Apex Mobile & RO Care",
      ownerName: "Owner A",
      phone: "9811001100",
      city: "Pune",
      template: "REPAIR",
      ticketPrefix: "APX",
    });

    const orgB = await organizationService.createForUser("user-ai-sec-b", "Owner B", {
      businessName: "Beta AC Services",
      ownerName: "Owner B",
      phone: "9822002200",
      city: "Mumbai",
      template: "AC_SERVICE",
      ticketPrefix: "BET",
    });

    const ownerA: RequestContext = {
      organizationId: orgA.id,
      userId: "user-ai-sec-a",
      actor: "Owner A (OWNER)",
      role: "OWNER",
      membershipId: null,
    };

    const techA: RequestContext = {
      organizationId: orgA.id,
      userId: "user-ai-tech-a",
      actor: "Tech A (TECHNICIAN)",
      role: "TECHNICIAN",
      membershipId: null,
    };

    const ownerB: RequestContext = {
      organizationId: orgB.id,
      userId: "user-ai-sec-b",
      actor: "Owner B (OWNER)",
      role: "OWNER",
      membershipId: null,
    };

    // Seed Org A customer, work order, and spare part
    const customerA = await customerService.create(ownerA, {
      fullName: "Neha Deshmukh",
      phone: "9890123456",
      email: "neha@example.com",
      address: "Kothrud, Pune",
      notes: "",
    });

    const woA = await workOrderService.create(ownerA, {
      customerId: customerA.id,
      template: "REPAIR",
      workMode: "IN_SHOP",
      title: "iPhone 13 Display Cracked",
      reportedIssue: "Dropped phone, cracked screen and faint vertical line.",
      priority: "HIGH",
      agreedAmount: "5000",
      language: "en",
      assetKind: "PHONE",
      assetBrand: "Apple",
      assetModel: "iPhone 13",
    });

    const partA = await db.sparePart.create({
      data: {
        organizationId: orgA.id,
        sku: "SP-IP13-OLED",
        name: "iPhone 13 OLED Display Assembly",
        compatibleModels: "iPhone 13",
        costPaise: 320000,
        sellingPaise: 450000,
        stockQty: 1,
        minStockQty: 3,
      },
    });

    // 1. Smart Work Order Assistant with mocked Gemini
    const woAssist = await aiAssistantService.assistWorkOrder(
      ownerA,
      {
        description: "Customer says iPhone 13 screen cracked after falling, touch glitching.",
        language: "en",
      },
      {
        mockGenerate: async () => ({
          model: "gemini-2.5-flash",
          text: JSON.stringify({
            title: "iPhone 13 — Cracked Display & Touch Glitch",
            summary: "Customer reports cracked screen and intermittent touch after drop.",
            template: "REPAIR",
            workMode: "IN_SHOP",
            priority: "HIGH",
            assetKind: "PHONE",
            assetBrand: "Apple",
            assetModel: "iPhone 13",
            customerReportedSymptoms: ["Cracked glass", "Intermittent touch"],
            suggestedInspectionChecklist: ["Test FaceID flex cable", "Inspect frame bends"],
            missingInformation: ["customerPhone"],
            detectedLanguage: "en",
          }),
          usage: { promptTokens: 140, outputTokens: 95, totalTokens: 235 },
        }),
      },
    );
    expect(woAssist.source).toBe("GEMINI");
    expect(woAssist.isAI).toBe(true);
    expect(woAssist.data.customerReportedSymptoms).toContain("Cracked glass");
    expect(woAssist.data.suggestedInspectionChecklist).toContain("Test FaceID flex cable");

    // 2. Customer Communication Assistant — verify PII minimization (no phone/email sent to prompt)
    let capturedPrompt = "";
    const msgRes = await aiAssistantService.draftCustomerMessage(
      ownerA,
      {
        workOrderId: woA.id,
        messageType: "PAYMENT_REMINDER",
        language: "en",
      },
      {
        mockGenerate: async (req) => {
          capturedPrompt = JSON.stringify(req.parts);
          return {
            model: "gemini-2.5-flash",
            text: JSON.stringify({
              subject: `Update on Ticket ${woA.ticketNumber}`,
              messageBody: `Hello Neha, your ticket ${woA.ticketNumber} has an outstanding balance of ₹5,000.`,
              channelSuggestion: "WHATSAPP",
              safetyDisclaimer: "Review before sending.",
            }),
            usage: { promptTokens: 110, outputTokens: 60, totalTokens: 170 },
          };
        },
      },
    );
    expect(msgRes.source).toBe("GEMINI");
    expect(capturedPrompt).not.toContain("9890123456"); // phone never sent to Gemini
    expect(capturedPrompt).not.toContain("neha@example.com"); // email never sent to Gemini
    expect(capturedPrompt).toContain("Neha");

    // 3. Cross-tenant isolation: Org B CANNOT draft customer message or quotation for Org A's work order
    await expect(
      aiAssistantService.draftCustomerMessage(ownerB, {
        workOrderId: woA.id,
        messageType: "STATUS_UPDATE",
        language: "en",
      }),
    ).rejects.toThrow(/not found/i);

    await expect(
      aiAssistantService.draftQuotation(ownerB, {
        workOrderId: woA.id,
        includeTaxRateBps: 1800,
      }),
    ).rejects.toThrow(/not found/i);

    // 4. RBAC enforcement: TECHNICIAN lacks reports:view and settings:manage
    await expect(
      aiAssistantService.generateBusinessInsights(techA, { rangeKey: "30d", language: "en" }),
    ).rejects.toThrow(/permission/i);

    await expect(
      aiGovernanceService.updateSettings(techA, { enabled: false }),
    ).rejects.toThrow(/permission/i);

    // 5. Catalog-grounded Quotation Assistant: prices come strictly from DB, totals computed in integer paise
    const quoteRes = await aiAssistantService.draftQuotation(
      ownerA,
      { workOrderId: woA.id, includeTaxRateBps: 1800 },
      {
        mockGenerate: async () => ({
          model: "gemini-2.5-flash",
          text: JSON.stringify({
            rationale: "Matched iPhone 13 OLED Display Assembly from tenant spare parts catalog.",
            proposedItems: [
              {
                catalogId: `sp:${partA.id}`,
                label: "iPhone 13 OLED Display Assembly",
                kind: "PART",
                quantity: 1,
              },
              {
                catalogId: "sp:nonexistent-injected-id",
                label: "Fake Hallucinated Part",
                kind: "PART",
                quantity: 5,
              },
            ],
            customerNote: "Valid for 7 days pending approval.",
            caveats: ["Verify labor rate before approval."],
          }),
          usage: { promptTokens: 160, outputTokens: 90, totalTokens: 250 },
        }),
      },
    );
    expect(quoteRes.source).toBe("GEMINI");
    expect(quoteRes.data.requiresHumanApproval).toBe(true);
    // Fake catalogId must be ignored; only the verified catalog part (₹4,500 = 450000 paise) is included
    expect(quoteRes.data.quotation.items).toHaveLength(1);
    expect(quoteRes.data.quotation.subtotalPaise).toBe(450000);
    expect(quoteRes.data.quotation.taxPaise).toBe(81000); // 18% GST
    expect(quoteRes.data.quotation.grandTotalPaise).toBe(531000);

    // 6. Business Insights & Inventory Suggestions (honest fallback when forceFallback=true)
    const insights = await aiAssistantService.generateBusinessInsights(
      ownerA,
      { rangeKey: "30d", language: "en" },
      { forceFallback: true },
    );
    expect(insights.source).toBe("DEMO_RULES");
    expect(insights.isAI).toBe(false);
    expect(insights.data.verifiedMetrics.totalCustomers).toBe(1);

    const invAdvice = await aiAssistantService.generateInventorySuggestions(
      ownerA,
      { language: "en" },
      { forceFallback: true },
    );
    expect(invAdvice.source).toBe("DEMO_RULES");
    expect(invAdvice.data.deterministicSignals.lowStockCount).toBe(1);
    expect(invAdvice.data.restockPriorities[0]?.skuOrName).toContain("SP-IP13-OLED");

    // 7. Verify zero business records were mutated by any AI assistant
    const partAfter = await db.sparePart.findUniqueOrThrow({ where: { id: partA.id } });
    expect(partAfter.stockQty).toBe(1);
    const woCountAfter = await db.workOrder.count({ where: { organizationId: orgA.id } });
    expect(woCountAfter).toBe(1);

    // 8. Admin AI Disable Toggle cleanly blocks AI calls
    await aiGovernanceService.updateSettings(ownerA, { enabled: false });
    await expect(
      aiAssistantService.assistVoiceDesk(ownerA, {
        mode: "REWRITE_NOTE",
        rawText: "checked phone battery swollen needs replacement",
        targetLanguage: "en",
        tone: "PROFESSIONAL",
      }),
    ).rejects.toThrow(/disabled/i);

    // Re-enable & verify monitoring counters recorded telemetry accurately
    await aiGovernanceService.updateSettings(ownerA, { enabled: true });
    const summary = await aiGovernanceService.getMonitoringSummary(ownerA);
    expect(summary.usage.geminiRequests).toBe(3);
    expect(summary.usage.fallbackRequests).toBe(2);
    expect(summary.usage.totalPromptTokens).toBe(410);
    expect(summary.usage.totalOutputTokens).toBe(245);
  });
});
