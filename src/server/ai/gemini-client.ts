import "server-only";
import { GoogleGenAI } from "@google/genai";
import type { z } from "zod";
import { AppError } from "@/lib/errors";
import { sanitizeAiErrorMessage } from "./schemas";

export const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";

export interface GeminiRuntimeConfig {
  configured: boolean;
  apiKey: string;
  model: string;
  timeoutMs: number;
  maxOutputTokens: number;
}

export function getGeminiRuntimeConfig(): GeminiRuntimeConfig {
  const apiKey = process.env.GEMINI_API_KEY?.trim() ?? "";
  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const rawTimeout = Number(process.env.AI_REQUEST_TIMEOUT_MS ?? "20000");
  const rawMaxTokens = Number(process.env.AI_MAX_OUTPUT_TOKENS ?? "1024");

  return {
    configured: apiKey.length > 0,
    apiKey,
    model,
    timeoutMs: Number.isFinite(rawTimeout) && rawTimeout >= 3000 ? Math.min(60_000, rawTimeout) : 20_000,
    maxOutputTokens:
      Number.isFinite(rawMaxTokens) && rawMaxTokens >= 128 ? Math.min(4096, rawMaxTokens) : 1024,
  };
}

export function isGeminiApiConfigured(): boolean {
  return getGeminiRuntimeConfig().configured;
}

export interface GeminiUsageMetadata {
  promptTokens: number;
  outputTokens: number;
  totalTokens: number;
}

export interface GeminiRawResponse {
  text: string;
  usage: GeminiUsageMetadata;
  model: string;
}

export type GeminiInlinePart =
  | { text: string }
  | { inlineData: { mimeType: string; data: string } };

export interface GeminiGenerateOptions {
  systemInstruction: string;
  parts: GeminiInlinePart[];
  temperature?: number;
  maxOutputTokens?: number;
  timeoutMs?: number;
  apiKey?: string;
  model?: string;
  /** Optional dependency injection hook for unit/integration testing without live network calls. */
  mockGenerate?: (req: {
    model: string;
    systemInstruction: string;
    parts: GeminiInlinePart[];
  }) => Promise<GeminiRawResponse>;
}

function isTransientError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? "");
  return /\b(429|500|502|503|504|RESOURCE_EXHAUSTED|UNAVAILABLE|ETIMEDOUT|ECONNRESET)\b/i.test(msg);
}

/**
 * Shared server-only Google Gemini client powered by the official `@google/genai` SDK.
 * - Never exposes API keys to the browser or in error messages.
 * - Enforces timeouts, maxOutputTokens, JSON mode, and transient retry (1 retry).
 */
export async function generateGeminiJson<T>(
  options: GeminiGenerateOptions,
  schema: z.ZodType<T>,
): Promise<{
  data: T;
  usage: GeminiUsageMetadata;
  model: string;
}> {
  const cfg = getGeminiRuntimeConfig();
  const apiKey = options.apiKey ?? cfg.apiKey;
  const model = options.model ?? cfg.model;
  const timeoutMs = options.timeoutMs ?? cfg.timeoutMs;
  const maxOutputTokens = options.maxOutputTokens ?? cfg.maxOutputTokens;

  if (!options.mockGenerate && !apiKey) {
    throw new AppError(
      "Google Gemini is not configured. Add GEMINI_API_KEY to server environment variables.",
      "VALIDATION",
    );
  }

  let rawResult: GeminiRawResponse;

  if (options.mockGenerate) {
    rawResult = await options.mockGenerate({
      model,
      systemInstruction: options.systemInstruction,
      parts: options.parts,
    });
  } else {
    const ai = new GoogleGenAI({ apiKey });
    let lastError: unknown;

    for (let attempt = 0; attempt < 2; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const response = await ai.models.generateContent({
          model,
          contents: [
            {
              role: "user",
              parts: options.parts,
            },
          ],
          config: {
            systemInstruction: options.systemInstruction,
            temperature: options.temperature ?? 0.15,
            maxOutputTokens,
            responseMimeType: "application/json",
            abortSignal: controller.signal,
          },
        });
        clearTimeout(timer);

        const text = (response.text ?? "").trim();
        if (!text) {
          throw new AppError("Gemini API returned an empty response.");
        }

        const usageMeta = response.usageMetadata;
        rawResult = {
          text,
          model,
          usage: {
            promptTokens: usageMeta?.promptTokenCount ?? 0,
            outputTokens: usageMeta?.candidatesTokenCount ?? 0,
            totalTokens: usageMeta?.totalTokenCount ?? 0,
          },
        };
        lastError = undefined;
        break;
      } catch (err) {
        clearTimeout(timer);
        lastError = err;
        if (attempt === 0 && isTransientError(err)) {
          await new Promise((resolve) => setTimeout(resolve, 400));
          continue;
        }
        break;
      }
    }

    if (lastError !== undefined) {
      if (lastError instanceof AppError) throw lastError;
      throw new AppError(`Gemini API request failed: ${sanitizeAiErrorMessage(lastError)}`);
    }
  }

  // Strip optional markdown code fences if a model wraps JSON despite responseMimeType
  const cleaned = rawResult!.text
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(cleaned);
  } catch {
    throw new AppError("Gemini output was not valid JSON.");
  }

  const validated = schema.safeParse(parsedJson);
  if (!validated.success) {
    const firstIssue = validated.error.issues[0];
    throw new AppError(
      `Gemini output failed schema validation: ${firstIssue?.path.join(".") || "root"} — ${firstIssue?.message ?? "invalid fields"}`,
    );
  }

  return {
    data: validated.data,
    usage: rawResult!.usage,
    model: rawResult!.model,
  };
}

/**
 * Streaming text helper reusing the exact same official `@google/genai` client configuration,
 * timeout, transient startup retry, maxOutputTokens, secret-safe error sanitization,
 * and final token usage metadata extraction.
 */
export async function streamGeminiText(
  options: GeminiGenerateOptions,
  onChunk: (textChunk: string) => void,
): Promise<{
  fullText: string;
  usage: GeminiUsageMetadata;
  model: string;
}> {
  const cfg = getGeminiRuntimeConfig();
  const apiKey = options.apiKey ?? cfg.apiKey;
  const model = options.model ?? cfg.model;
  const timeoutMs = options.timeoutMs ?? cfg.timeoutMs;
  const maxOutputTokens = options.maxOutputTokens ?? cfg.maxOutputTokens;

  if (options.mockGenerate) {
    const mocked = await options.mockGenerate({
      model,
      systemInstruction: options.systemInstruction,
      parts: options.parts,
    });
    if (mocked.text) {
      onChunk(mocked.text);
    }
    return {
      fullText: mocked.text,
      usage: mocked.usage,
      model: mocked.model,
    };
  }

  if (!apiKey) {
    throw new AppError(
      "Google Gemini is not configured. Add GEMINI_API_KEY to server environment variables.",
      "VALIDATION",
    );
  }

  const ai = new GoogleGenAI({ apiKey });
  let lastError: unknown;

  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let fullText = "";
    let usage: GeminiUsageMetadata = { promptTokens: 0, outputTokens: 0, totalTokens: 0 };

    try {
      const stream = await ai.models.generateContentStream({
        model,
        contents: [{ role: "user", parts: options.parts }],
        config: {
          systemInstruction: options.systemInstruction,
          temperature: options.temperature ?? 0.25,
          maxOutputTokens,
          abortSignal: controller.signal,
        },
      });

      for await (const chunk of stream) {
        const piece = chunk.text ?? "";
        if (piece) {
          fullText += piece;
          onChunk(piece);
        }
        if (chunk.usageMetadata) {
          usage = {
            promptTokens: chunk.usageMetadata.promptTokenCount ?? usage.promptTokens,
            outputTokens: chunk.usageMetadata.candidatesTokenCount ?? usage.outputTokens,
            totalTokens: chunk.usageMetadata.totalTokenCount ?? usage.totalTokens,
          };
        }
      }
      clearTimeout(timer);

      if (!fullText.trim()) {
        throw new AppError("Gemini API returned an empty streamed response.");
      }

      return { fullText: fullText.trim(), usage, model };
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
      if (attempt === 0 && !fullText && isTransientError(err)) {
        await new Promise((resolve) => setTimeout(resolve, 400));
        continue;
      }
      break;
    }
  }

  if (lastError instanceof AppError) throw lastError;
  throw new AppError(`Gemini API streaming failed: ${sanitizeAiErrorMessage(lastError)}`);
}

