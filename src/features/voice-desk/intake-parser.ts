import { z } from "zod";
import {
  ASSET_KINDS,
  PRIORITIES,
  TEMPLATE_IDS,
  WORK_MODES,
  type AssetKind,
  type Language,
  type Priority,
  type TemplateId,
  type WorkMode,
} from "@/domain/models/constants";

export type FieldProvenance = "EXTRACTED" | "AI_SUGGESTED" | "MISSING";
export type ConfidenceLevel = "HIGH" | "MEDIUM" | "LOW";

export interface IntakeMediaAttachment {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  filePath: string;
  mediaKind: "IMAGE" | "AUDIO" | "DOCUMENT";
}

export interface DuplicateWarningInfo {
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  duplicateDraftId?: string;
  reason: string;
}

/**
 * Structured fields an intake parser proposes.
 * Always reviewed by a human before creating a Work Order.
 * Distinguishes directly extracted facts from AI/rule suggestions.
 */
export interface ExtractedIntake {
  title: string;
  reportedIssue: string;
  workMode: WorkMode;
  priority: Priority;
  agreedAmountRupees: string; // "" when not stated in input
  assetHint: string;
  missingFields: string[];

  // Phase 2 structured multilingual fields (never invented when absent)
  customerName: string;
  customerPhone: string;
  businessCategory: TemplateId;
  deviceType: AssetKind;
  brand: string;
  model: string;
  customerInstructions: string;
  urgency: Priority;
  appointmentDetails: string;
  detectedLanguage: "en" | "hi" | "mr" | "mixed";
  overallConfidence: ConfidenceLevel;
  confidenceScore: number; // 0 - 100
  fieldProvenance: Record<string, FieldProvenance>;
  aiSuggestions: string[];

  // Optional source & attachment metadata stored in extractedJson
  sourceChannel?: "WEB" | "WHATSAPP";
  externalMessageId?: string;
  mediaAttachment?: IntakeMediaAttachment;
  duplicateWarning?: DuplicateWarningInfo;
  parserErrorFallback?: string;
}

export interface IntakeMediaInput {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  bytes: Uint8Array;
}

export interface IntakeInput {
  transcript: string;
  language: Language;
  media?: IntakeMediaInput;
}

export interface IntakeParser {
  readonly id: string;
  readonly label: string;
  /** True only for parsers that are real AI integrations. The demo parser is NOT AI. */
  readonly isAI: boolean;
  parse(input: IntakeInput): Promise<ExtractedIntake>;
}

/** Server-side Zod validator for structured AI / parser output. */
export const extractedIntakeSchema = z.object({
  title: z.string().trim().min(1).max(160),
  reportedIssue: z.string().trim().max(2000),
  workMode: z.enum(WORK_MODES),
  priority: z.enum(PRIORITIES),
  agreedAmountRupees: z
    .string()
    .trim()
    .max(20)
    .transform((v) => {
      const cleaned = v.replace(/[^\d.]/g, "");
      return /^\d+(\.\d{1,2})?$/.test(cleaned) ? cleaned : "";
    }),
  assetHint: z.string().trim().max(120).default(""),
  missingFields: z.array(z.string().trim().max(60)).default([]),
  customerName: z.string().trim().max(120).default(""),
  customerPhone: z.string().trim().max(30).default(""),
  businessCategory: z.enum(TEMPLATE_IDS).default("REPAIR"),
  deviceType: z.enum(ASSET_KINDS).default("OTHER"),
  brand: z.string().trim().max(80).default(""),
  model: z.string().trim().max(80).default(""),
  customerInstructions: z.string().trim().max(500).default(""),
  urgency: z.enum(PRIORITIES).default("NORMAL"),
  appointmentDetails: z.string().trim().max(300).default(""),
  detectedLanguage: z.enum(["en", "hi", "mr", "mixed"]).default("en"),
  overallConfidence: z.enum(["HIGH", "MEDIUM", "LOW"]).default("MEDIUM"),
  confidenceScore: z.number().min(0).max(100).default(60),
  fieldProvenance: z.record(z.string(), z.enum(["EXTRACTED", "AI_SUGGESTED", "MISSING"])).default({}),
  aiSuggestions: z.array(z.string().trim().max(240)).default([]),
});

const ISSUE_KEYWORDS = [
  "screen", "display", "battery", "charging", "charger", "water", "speaker", "mic", "camera", "touch", "software", "virus", "keyboard", "motherboard", "no cooling", "cooling", "gas", "leak", "filter", "membrane", "tds", "dvr", "inverter", "panel", "dead", "broken", "cracked",
  "स्क्रीन", "डिस्प्ले", "बैटरी", "चार्जिंग", "चार्जर", "पानी", "स्पीकर", "फिल्टर", "कूलिंग", "गैस", "लीक", "बंद", "फूट", "तुटली", "चालत नाही", "काम नहीं", "खराब",
  "बॅटरी", "पाणी", "थंड", "गळती",
];

const BRAND_CATALOG: Array<{ pattern: RegExp; brand: string; kind: AssetKind; category: TemplateId }> = [
  { pattern: /\b(iphone|apple)\b/i, brand: "Apple", kind: "PHONE", category: "REPAIR" },
  { pattern: /\bmacbook\b/i, brand: "Apple", kind: "LAPTOP", category: "REPAIR" },
  { pattern: /\b(samsung|galaxy|सैमसंग|सॅमसंग)\b/i, brand: "Samsung", kind: "PHONE", category: "REPAIR" },
  { pattern: /\b(redmi|xiaomi|mi|रेडमी)\b/i, brand: "Xiaomi Redmi", kind: "PHONE", category: "REPAIR" },
  { pattern: /\b(oppo|ओप्पो)\b/i, brand: "Oppo", kind: "PHONE", category: "REPAIR" },
  { pattern: /\b(vivo|विवो)\b/i, brand: "Vivo", kind: "PHONE", category: "REPAIR" },
  { pattern: /\b(realme|रियलमी)\b/i, brand: "Realme", kind: "PHONE", category: "REPAIR" },
  { pattern: /\b(oneplus|वनप्लस)\b/i, brand: "OnePlus", kind: "PHONE", category: "REPAIR" },
  { pattern: /\b(dell|latitude|inspiron|xps)\b/i, brand: "Dell", kind: "LAPTOP", category: "REPAIR" },
  { pattern: /\b(hp|pavilion|elitebook)\b/i, brand: "HP", kind: "LAPTOP", category: "REPAIR" },
  { pattern: /\b(lenovo|thinkpad|ideapad)\b/i, brand: "Lenovo", kind: "LAPTOP", category: "REPAIR" },
  { pattern: /\b(asus|vivobook|zenbook)\b/i, brand: "Asus", kind: "LAPTOP", category: "REPAIR" },
  { pattern: /\b(kent|केंट)\b/i, brand: "Kent", kind: "RO_PURIFIER", category: "RO_SERVICE" },
  { pattern: /\b(aquaguard|एक्वागार्ड|अॅक्वागार्ड)\b/i, brand: "Aquaguard", kind: "RO_PURIFIER", category: "RO_SERVICE" },
  { pattern: /\b(livpure|pureit)\b/i, brand: "Livpure", kind: "RO_PURIFIER", category: "RO_SERVICE" },
  { pattern: /\b(voltas|वोल्टास)\b/i, brand: "Voltas", kind: "AC", category: "AC_SERVICE" },
  { pattern: /\b(daikin|डाइकिन)\b/i, brand: "Daikin", kind: "AC", category: "AC_SERVICE" },
  { pattern: /\b(lg|एलजी)\b/i, brand: "LG", kind: "AC", category: "AC_SERVICE" },
  { pattern: /\b(hikvision|dahua|cp\s*plus|cctv|सीपी प्लस|सीसीटीवी)\b/i, brand: "Hikvision", kind: "CCTV", category: "INSTALLATION" },
];

export function detectScriptLanguage(text: string, fallback: Language = "en"): "en" | "hi" | "mr" | "mixed" {
  const hasDevanagari = /[\u0900-\u097F]/.test(text);
  const hasLatin = /[A-Za-z]/.test(text);
  const isMarathiWord = /(आहे|नाही|बदलायचा|ग्राहकाच्या|घरी|पाणी|येत|रुपये|लवकर|बसवायचे|दुरुस्ती|माझा|माझी)/.test(text);
  if (hasDevanagari && hasLatin) {
    return "mixed";
  }
  if (hasDevanagari) {
    return isMarathiWord || fallback === "mr" ? "mr" : "hi";
  }
  return fallback;
}

/**
 * DEMO RULES PARSER — keyword and regex based. It is NOT Gemini and NOT AI.
 * It exists so the human-review workflow can be exercised without credentials.
 */
export class DemoRulesParser implements IntakeParser {
  readonly id = "DEMO_RULES";
  readonly label = "Demo rules parser (not AI)";
  readonly isAI = false;

  async parse({ transcript, language, media }: IntakeInput): Promise<ExtractedIntake> {
    const text = transcript.trim();
    const lower = text.toLowerCase();

    // 1. Extract Rupee Amount (only if explicitly stated with currency marker)
    const amountMatch =
      text.match(/(?:₹|rs\.?|rupees?|रुपये|रु\.?|रुपए)\s*([\d,]+(?:\.\d{1,2})?)/i) ??
      text.match(/([\d,]+(?:\.\d{1,2})?)\s*(?:₹|rs\.?|rupees?|रुपये|रुपए|रु\b)/i);
    const agreedAmountRupees = amountMatch ? amountMatch[1].replace(/,/g, "") : "";

    // 2. Extract Indian Phone Number (never invent)
    const phoneMatch = text.match(/(?:\+91[\s-]?)?([6-9]\d{4}[\s-]?\d{5})\b/);
    const customerPhone = phoneMatch ? phoneMatch[1].replace(/[\s-]/g, "") : "";

    // 3. Extract Customer Name if explicitly labeled (e.g. "Customer: Rahul", "नाव: रमेश", "नाम: अमित", "I am Priya")
    const nameMatch =
      text.match(/(?:customer|name|client|ग्राहक|नाव|नाम)\s*[:\-]\s*([A-Za-z\u0900-\u097F]+(?:\s+[A-Za-z\u0900-\u097F]+){0,2})/i) ??
      text.match(/(?:my name is|i am|मी|मेरा नाम)\s+([A-Za-z\u0900-\u097F]+(?:\s+[A-Za-z\u0900-\u097F]+)?)(?:\s+आहे|\s+है|[,.]|$)/i);
    const customerName = nameMatch ? nameMatch[1].trim() : "";

    // 4. Detect Brand, Model, Device Type, and Business Category
    let brand = "";
    let model = "";
    let deviceType: AssetKind = "OTHER";
    let businessCategory: TemplateId = "REPAIR";

    for (const entry of BRAND_CATALOG) {
      const m = text.match(entry.pattern);
      if (m) {
        brand = entry.brand;
        deviceType = entry.kind;
        businessCategory = entry.category;
        const afterBrand = text.slice((m.index ?? 0) + m[0].length).match(/^\s*([A-Za-z0-9+.\-]{1,18}(?:\s+[A-Za-z0-9+.\-]{1,12})?)/);
        if (afterBrand) {
          const candidate = afterBrand[1].trim();
          if (!/^(is|screen|battery|phone|चा|का|ची|फोन|मोबाईल|चार्जिंग)/i.test(candidate)) {
            model = candidate;
          }
        }
        break;
      }
    }

    if (deviceType === "OTHER") {
      if (/\b(ro|purifier|फिल्टर|आरो|आरओ|पाणी|पानी)\b/i.test(text)) {
        deviceType = "RO_PURIFIER";
        businessCategory = "RO_SERVICE";
      } else if (/\b(ac|air\s*conditioner|एसी|कूलिंग|गैस)\b/i.test(text)) {
        deviceType = "AC";
        businessCategory = "AC_SERVICE";
      } else if (/\b(laptop|लैपटॉप|लॅपटॉप)\b/i.test(text)) {
        deviceType = "LAPTOP";
        businessCategory = "REPAIR";
      } else if (/\b(phone|mobile|फोन|मोबाईल|मोबाइल)\b/i.test(text)) {
        deviceType = "PHONE";
        businessCategory = "REPAIR";
      }
    }

    const onSite = /(at home|ghar|घर|घरी|home visit|on site|onsite|site|office|दुकान पर आओ|visit)/i.test(lower);
    const install = /(install|installation|lagana|लगवाना|बसवायचे|new connection)/i.test(lower);
    const workMode: WorkMode = install
      ? "INSTALLATION"
      : onSite || businessCategory === "RO_SERVICE" || businessCategory === "AC_SERVICE"
        ? "ON_SITE"
        : "IN_SHOP";
    if (install) {
      businessCategory = "INSTALLATION";
    }

    const priority: Priority = /(urgent|asap|jaldi|जल्दी|तुरंत|लवकर|emergency|आजच|आज ही)/i.test(lower)
      ? "URGENT"
      : /(high priority|important)/i.test(lower)
        ? "HIGH"
        : "NORMAL";

    // Appointment / pickup time extraction
    const apptMatch = text.match(
      /\b(today|tomorrow|morning|evening|afternoon|आज|कल|उद्या|सकाळी|संध्याकाळी|शाम को|सुबह|\d{1,2}\s*(?:am|pm|वाजता|बजे))\b[^.!?\n।]{0,40}/i,
    );
    const appointmentDetails = apptMatch ? apptMatch[0].trim() : "";

    // Customer instructions extraction
    const instrMatch = text.match(
      /(?:please|call before|don't|do not|keep backup|डेटा|बैकअप|बॅकअप|फोन करा|कॉल करें)[^.!?\n।]{0,80}/i,
    );
    const customerInstructions = instrMatch ? instrMatch[0].trim() : "";

    const found = ISSUE_KEYWORDS.filter((k) => lower.includes(k.toLowerCase()));
    const assetMatch = text.match(
      /\b(iphone|samsung|redmi|oppo|vivo|realme|oneplus|dell|hp|lenovo|asus|macbook|voltas|daikin|lg|kent|aquaguard|hikvision|dahua)\b[\w\s-]{0,20}/i,
    );
    const assetHint = assetMatch
      ? assetMatch[0].trim()
      : [brand, model].filter(Boolean).join(" ").trim();

    const firstSentence = text.split(/[.!?\n।]/)[0]?.trim() || "";
    const rawTitle = found.length
      ? `${assetHint ? assetHint + " — " : ""}${found[0]} issue`
      : firstSentence || (media ? `Media intake (${media.fileName})` : "Customer request");
    const title = rawTitle.slice(0, 80);

    const missingFields: string[] = [];
    if (!customerName) missingFields.push("customerName");
    if (!customerPhone) missingFields.push("customerPhone");
    if (!agreedAmountRupees) missingFields.push("agreedAmount");
    if (!found.length && !text) missingFields.push("reportedIssue");
    if (!assetHint && deviceType === "OTHER") missingFields.push("asset");

    const fieldProvenance: Record<string, FieldProvenance> = {
      customerName: customerName ? "EXTRACTED" : "MISSING",
      customerPhone: customerPhone ? "EXTRACTED" : "MISSING",
      brand: brand ? "EXTRACTED" : "MISSING",
      model: model ? "EXTRACTED" : "MISSING",
      deviceType: deviceType !== "OTHER" ? "EXTRACTED" : "AI_SUGGESTED",
      businessCategory: "AI_SUGGESTED",
      workMode: install || onSite ? "EXTRACTED" : "AI_SUGGESTED",
      priority: priority === "URGENT" ? "EXTRACTED" : "AI_SUGGESTED",
      agreedAmountRupees: agreedAmountRupees ? "EXTRACTED" : "MISSING",
      reportedIssue: found.length > 0 ? "EXTRACTED" : text.length >= 10 ? "EXTRACTED" : "MISSING",
      appointmentDetails: appointmentDetails ? "EXTRACTED" : "MISSING",
      customerInstructions: customerInstructions ? "EXTRACTED" : "MISSING",
    };

    const extractedCount = Object.values(fieldProvenance).filter((v) => v === "EXTRACTED").length;
    const confidenceScore = Math.min(95, Math.max(25, 30 + extractedCount * 10));
    const overallConfidence: ConfidenceLevel =
      confidenceScore >= 75 ? "HIGH" : confidenceScore >= 50 ? "MEDIUM" : "LOW";

    const aiSuggestions: string[] = [
      `Recommended workflow template: ${businessCategory} (${workMode})`,
    ];
    if (!customerPhone) {
      aiSuggestions.push("Ask customer for a 10-digit mobile number or select an existing customer profile.");
    }
    if (!agreedAmountRupees) {
      aiSuggestions.push("Confirm diagnostic or service estimate before sending quotation approval.");
    }

    return {
      title: title.length >= 3 ? title : "Customer request",
      reportedIssue: text.slice(0, 2000),
      workMode,
      priority,
      agreedAmountRupees,
      assetHint,
      missingFields,
      customerName,
      customerPhone,
      businessCategory,
      deviceType,
      brand,
      model,
      customerInstructions,
      urgency: priority,
      appointmentDetails,
      detectedLanguage: detectScriptLanguage(text, language),
      overallConfidence,
      confidenceScore,
      fieldProvenance,
      aiSuggestions,
    };
  }
}

export const defaultIntakeParser: IntakeParser = new DemoRulesParser();
