import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { getContext } from "@/server/context";
import { AppError } from "@/lib/errors";
import { globalAiAssistantService } from "@/server/services/global-ai-assistant.service";
import { sanitizeAiErrorMessage } from "@/server/ai/schemas";

export const dynamic = "force-dynamic";

/**
 * Authenticated, RBAC-protected SSE streaming endpoint for the Website-Wide BizFlow AI Assistant.
 * Reuses the shared Gemini client, governance quotas, token/cost tracking, and server-side context.
 */
export async function POST(request: Request) {
  let ctx;
  try {
    ctx = await getContext();
  } catch (err) {
    if (err instanceof AppError) {
      const status =
        err.code === "UNAUTHORIZED" ? 401 : err.code === "FORBIDDEN" ? 403 : 400;
      return NextResponse.json({ error: err.message }, { status });
    }
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const sendEvent = (event: string, data: unknown) => {
        controller.enqueue(
          encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`),
        );
      };

      try {
        const result = await globalAiAssistantService.stream(ctx, body, (chunk) => {
          sendEvent("chunk", { text: chunk });
        });

        sendEvent("done", {
          source: result.source,
          isAI: result.isAI,
          model: result.model,
          disclaimer: result.disclaimer,
          fallbackReason: result.fallbackReason,
          suggestedRoutes: result.suggestedRoutes,
        });
      } catch (err) {
        if (err instanceof ZodError) {
          sendEvent("error", {
            error: err.issues[0]?.message ?? "Invalid input.",
          });
        } else if (err instanceof AppError) {
          sendEvent("error", { error: err.message });
        } else {
          sendEvent("error", {
            error: sanitizeAiErrorMessage(err) || "AI assistant request failed.",
          });
        }
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
