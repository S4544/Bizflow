import { NextResponse } from "next/server";
import { verifyRazorpayWebhookSignature } from "@/server/adapters/razorpay.adapter";
import { subscriptionService } from "@/server/services/subscription.service";
import { checkRateLimit, RATE_LIMIT_RULES } from "@/server/security/rate-limit";
import type { BillingInterval, SubscriptionPlanCode } from "@/domain/calculations/subscription";

/**
 * Razorpay India-First Subscription & Payment Webhook Endpoint (POST).
 * 1. Rate-limits incoming requests.
 * 2. Verifies X-Razorpay-Signature HMAC-SHA256 against RAZORPAY_WEBHOOK_SECRET.
 * 3. Deduplicates by x-razorpay-event-id or payload event ID.
 * 4. Reconciles organization subscription status only after verified signature.
 */
export async function POST(request: Request) {
  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "razorpay-webhook";

  const rl = await checkRateLimit(`razorpay:${clientIp}`, RATE_LIMIT_RULES.WHATSAPP_WEBHOOK);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } },
    );
  }

  const signature = request.headers.get("x-razorpay-signature");
  const rawBody = await request.text();

  const verification = verifyRazorpayWebhookSignature(rawBody, signature);
  if (!verification.ok) {
    return NextResponse.json({ error: verification.error }, { status: verification.status });
  }

  let payload: {
    event?: string;
    payload?: {
      payment?: {
        entity?: {
          id?: string;
          order_id?: string;
          notes?: {
            organizationId?: string;
            planCode?: SubscriptionPlanCode;
            interval?: BillingInterval;
          };
        };
      };
    };
  };

  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const eventId =
    request.headers.get("x-razorpay-event-id")?.trim() ||
    `rzp_${payload.event ?? "event"}_${payload.payload?.payment?.entity?.id ?? Date.now()}`;
  const eventType = payload.event ?? "unknown";
  const entity = payload.payload?.payment?.entity;
  const organizationId = entity?.notes?.organizationId ?? "";

  if (!organizationId) {
    return NextResponse.json(
      { error: "Missing organizationId in Razorpay payment notes." },
      { status: 400 },
    );
  }

  try {
    const result = await subscriptionService.processRazorpayWebhookEvent({
      eventId,
      eventType,
      organizationId,
      planCode: entity?.notes?.planCode,
      interval: entity?.notes?.interval,
      orderId: entity?.order_id,
      paymentId: entity?.id,
    });
    return NextResponse.json({ ok: true, ...result }, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to process Razorpay webhook.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
