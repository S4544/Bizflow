import { NextResponse } from "next/server";
import {
  verifyWhatsAppChallenge,
  verifyWhatsAppSignature,
} from "@/server/adapters/whatsapp-cloud.adapter";
import { intakeService } from "@/server/services/intake.service";
import { checkRateLimit, RATE_LIMIT_RULES } from "@/server/security/rate-limit";

/**
 * Meta WhatsApp Cloud API Webhook Verification Endpoint (GET).
 * Checks hub.mode, hub.verify_token, and returns hub.challenge as plain text.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  const result = verifyWhatsAppChallenge({ mode, token, challenge });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return new NextResponse(result.challenge, {
    status: 200,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

/**
 * Meta WhatsApp Cloud API Incoming Webhook Event Endpoint (POST).
 * 1. Verifies X-Hub-Signature-256 HMAC-SHA256 signature against WHATSAPP_APP_SECRET.
 * 2. Deduplicates by external message ID (wamid) within the target organization.
 * 3. Creates an AIIntakeDraft (status = DRAFT) for human review — never auto-creates a WorkOrder.
 */
export async function POST(request: Request) {
  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "whatsapp-webhook";
  const rl = await checkRateLimit(clientIp, RATE_LIMIT_RULES.WHATSAPP_WEBHOOK);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded." },
      {
        status: 429,
        headers: { "Retry-After": String(rl.retryAfterSeconds) },
      },
    );
  }

  const signature = request.headers.get("x-hub-signature-256");
  const rawBody = await request.text();

  const verification = verifyWhatsAppSignature(rawBody, signature);
  if (!verification.ok) {
    return NextResponse.json({ error: verification.error }, { status: verification.status });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const { searchParams } = new URL(request.url);
  const orgHint = searchParams.get("orgId") ?? undefined;

  try {
    const result = await intakeService.ingestWhatsAppWebhook(payload, {
      organizationId: orgHint,
    });
    return NextResponse.json({ ok: true, ...result }, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to process WhatsApp webhook.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
