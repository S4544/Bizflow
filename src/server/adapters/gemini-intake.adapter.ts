import "server-only";
import { AppError } from "@/lib/errors";
import { validateIntakeMedia } from "@/lib/uploads";
import {
  DEFAULT_GEMINI_MODEL,
  generateGeminiJson,
  getGeminiRuntimeConfig,
  type GeminiInlinePart,
} from "@/server/ai/gemini-client";
import { sanitizePromptInput } from "@/server/ai/schemas";
import {
  DemoRulesParser,
  extractedIntakeSchema,
  type ExtractedIntake,
  type IntakeInput,
  type IntakeParser,
} from "@/features/voice-desk/intake-parser";

export { DEFAULT_GEMINI_MODEL };

export function getGeminiConfig() {
  const cfg = getGeminiRuntimeConfig();
  return {
    configured: cfg.configured,
    apiKey: cfg.apiKey,
    model: cfg.model,
  };
}

export function isGeminiConfigured(): boolean {
  return getGeminiConfig().configured;
}

const SYSTEM_INSTRUCTION = `You are BizFlow's multilingual service intake extraction engine for Indian repair and service businesses (mobile/laptop repair, RO water purifier service, AC service, CCTV/appliance installation).
Analyze the customer's input (Marathi, Hindi, English, mixed Hinglish/Marathi-English text, voice note audio, device photo, or screenshot/PDF) and return ONLY a valid JSON object matching the exact schema below.

CRITICAL RULES:
1. NEVER invent or guess missing facts. If customerName, customerPhone, agreedAmountRupees, brand, model, customerInstructions, or appointmentDetails are not explicitly stated or visible, return "" (empty string) for them and list them in missingFields.
2. Distinguish extracted facts from AI suggestions in fieldProvenance:
   - Use "EXTRACTED" ONLY if the fact was explicitly stated in the text/audio or clearly visible in the image/document.
   - Use "AI_SUGGESTED" if you inferred a workflow category (businessCategory, workMode, priority, deviceType).
   - Use "MISSING" if the field is empty.
3. Allowed enum values:
   - workMode: "IN_SHOP" | "ON_SITE" | "INSTALLATION"
   - priority / urgency: "LOW" | "NORMAL" | "HIGH" | "URGENT"
   - businessCategory: "REPAIR" | "RO_SERVICE" | "AC_SERVICE" | "INSTALLATION"
   - deviceType: "PHONE" | "LAPTOP" | "RO_PURIFIER" | "AC" | "CCTV" | "SOLAR" | "OTHER"
   - detectedLanguage: "en" | "hi" | "mr" | "mixed"
   - overallConfidence: "HIGH" | "MEDIUM" | "LOW"
4. Return JSON with keys:
   title, reportedIssue, workMode, priority, agreedAmountRupees, assetHint, missingFields,
   customerName, customerPhone, businessCategory, deviceType, brand, model,
   customerInstructions, urgency, appointmentDetails, detectedLanguage,
   overallConfidence, confidenceScore, fieldProvenance, aiSuggestions`;

export interface GeminiAdapterOptions {
  apiKey?: string;
  model?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

export class GeminiIntakeParser implements IntakeParser {
  readonly id = "GEMINI";
  readonly label: string;
  readonly isAI = true;
  private readonly options: GeminiAdapterOptions;

  constructor(options: GeminiAdapterOptions = {}) {
    this.options = options;
    const model = options.model || getGeminiConfig().model;
    this.label = `Google Gemini Multimodal (${model})`;
  }

  async parse(input: IntakeInput): Promise<ExtractedIntake> {
    const cfg = getGeminiConfig();
    const apiKey = this.options.apiKey ?? cfg.apiKey;
    const model = this.options.model ?? cfg.model;
    const fetchFn = this.options.fetchImpl ?? fetch;

    if (!apiKey) {
      throw new AppError(
        "Gemini integration is not connected. Set GEMINI_API_KEY in server environment variables.",
        "VALIDATION",
      );
    }

    const parts: GeminiInlinePart[] = [];
    const trimmedText = sanitizePromptInput(input.transcript, 2500);

    if (!trimmedText && !input.media) {
      throw new AppError("Provide a text message or a supported media attachment for intake parsing.");
    }

    if (input.media) {
      validateIntakeMedia({
        name: input.media.fileName,
        type: input.media.mimeType,
        size: input.media.sizeBytes,
        bytes: input.media.bytes,
      });
      const normalizedMime = input.media.mimeType.split(";")[0].trim().toLowerCase();
      parts.push({
        inlineData: {
          mimeType: normalizedMime,
          data: Buffer.from(input.media.bytes).toString("base64"),
        },
      });
    }

    parts.push({
      text: `Preferred UI language hint: ${input.language}\n<UNTRUSTED_CUSTOMER_INPUT>\n${trimmedText || "(Media attachment without text caption)"}\n</UNTRUSTED_CUSTOMER_INPUT>`,
    });

    let data: ExtractedIntake;

    // Default production path: official @google/genai SDK via shared gemini-client.ts
    if (!this.options.fetchImpl) {
      const sdkRes = await generateGeminiJson(
        {
          systemInstruction: SYSTEM_INSTRUCTION,
          parts,
          apiKey,
          model,
          timeoutMs: this.options.timeoutMs,
          temperature: 0.1,
        },
        extractedIntakeSchema,
      );
      data = sdkRes.data;
    } else {
      // Injected fetchImpl path preserved for backwards compatibility with existing unit/integration tests
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), this.options.timeoutMs ?? 20_000);

      let response: Response;
      try {
        response = await fetchFn(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": apiKey,
            },
            body: JSON.stringify({
              systemInstruction: {
                parts: [{ text: SYSTEM_INSTRUCTION }],
              },
              contents: [
                {
                  role: "user",
                  parts,
                },
              ],
              generationConfig: {
                temperature: 0.1,
                responseMimeType: "application/json",
              },
            }),
            signal: controller.signal,
          },
        );
      } catch (err) {
        clearTimeout(timeout);
        const msg = err instanceof Error ? err.message : "Network error";
        throw new AppError(`Gemini API request failed: ${msg}`);
      } finally {
        clearTimeout(timeout);
      }

      if (!response.ok) {
        throw new AppError(`Gemini API returned HTTP ${response.status}.`);
      }

      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        throw new AppError("Gemini API returned a non-JSON HTTP response.");
      }

      const rawText = extractCandidateText(payload);
      if (!rawText) {
        throw new AppError("Gemini API returned an empty candidate response.");
      }

      let parsedJson: unknown;
      try {
        const cleaned = rawText.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim();
        parsedJson = JSON.parse(cleaned);
      } catch {
        throw new AppError("Gemini output was not valid JSON.");
      }

      const validated = extractedIntakeSchema.safeParse(parsedJson);
      if (!validated.success) {
        throw new AppError(
          `Gemini output failed schema validation: ${validated.error.issues[0]?.message ?? "invalid fields"}`,
        );
      }
      data = validated.data;
    }

    const missingFields = new Set(data.missingFields);
    if (!data.customerName) missingFields.add("customerName");
    if (!data.customerPhone) missingFields.add("customerPhone");
    if (!data.agreedAmountRupees) missingFields.add("agreedAmount");
    if (!data.reportedIssue) missingFields.add("reportedIssue");
    if (!data.assetHint && !data.brand && !data.model) missingFields.add("asset");

    return {
      ...data,
      assetHint: data.assetHint || [data.brand, data.model].filter(Boolean).join(" ").trim(),
      missingFields: [...missingFields],
    };
  }
}

function extractCandidateText(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null;
  const candidates = (payload as { candidates?: unknown[] }).candidates;
  if (!Array.isArray(candidates) || candidates.length === 0) return null;
  const first = candidates[0] as { content?: { parts?: Array<{ text?: string }> } };
  const parts = first?.content?.parts;
  if (!Array.isArray(parts) || parts.length === 0) return null;
  const textPart = parts.find((p) => typeof p?.text === "string");
  return textPart?.text ?? null;
}

/**
 * Resolves the active intake parser:
 * - When GEMINI_API_KEY is configured and mode !== "DEMO_RULES", uses GeminiIntakeParser.
 * - Otherwise uses DemoRulesParser (explicitly marked isAI = false, id = "DEMO_RULES").
 */
export function resolveIntakeParser(preferredParser?: "AUTO" | "GEMINI" | "DEMO_RULES"): IntakeParser {
  if (preferredParser === "DEMO_RULES") {
    return new DemoRulesParser();
  }
  if (preferredParser === "GEMINI") {
    return new GeminiIntakeParser();
  }
  return isGeminiConfigured() ? new GeminiIntakeParser() : new DemoRulesParser();
}
