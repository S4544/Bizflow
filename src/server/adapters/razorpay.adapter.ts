import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { AppError } from "@/lib/errors";
import {
  calculatePlanPricePaise,
  type BillingInterval,
  type SubscriptionPlanCode,
} from "@/domain/calculations/subscription";

export interface RazorpayConfigStatus {
  connected: boolean;
  webhookReady: boolean;
  keyId: string;
  keySecret: string;
  webhookSecret: string;
  missingEnvVars: string[];
  modeLabel: "CONNECTED_LIVE_OR_TEST" | "DISCONNECTED_CONTROLLED_MODE";
}

export function getRazorpayConfig(): RazorpayConfigStatus {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim() ?? "";
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() ?? "";
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim() ?? "";

  const missingEnvVars: string[] = [];
  if (!keyId) missingEnvVars.push("RAZORPAY_KEY_ID");
  if (!keySecret) missingEnvVars.push("RAZORPAY_KEY_SECRET");
  if (!webhookSecret) missingEnvVars.push("RAZORPAY_WEBHOOK_SECRET");

  const connected = Boolean(keyId && keySecret);
  const webhookReady = Boolean(webhookSecret);

  return {
    connected,
    webhookReady,
    keyId,
    keySecret,
    webhookSecret,
    missingEnvVars,
    modeLabel: connected ? "CONNECTED_LIVE_OR_TEST" : "DISCONNECTED_CONTROLLED_MODE",
  };
}

/**
 * Verifies a Razorpay checkout payment signature (`razorpay_order_id|razorpay_payment_id`)
 * using constant-time HMAC-SHA256 against `RAZORPAY_KEY_SECRET`.
 * Never trusts client-side payment success callbacks without verifying this cryptographic signature.
 */
export function verifyRazorpayPaymentSignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
  secretOverride?: string;
}): boolean {
  const secret = params.secretOverride ?? getRazorpayConfig().keySecret;
  if (!secret || !params.orderId || !params.paymentId || !params.signature) {
    return false;
  }
  const payload = `${params.orderId}|${params.paymentId}`;
  const expectedHex = createHmac("sha256", secret).update(payload).digest("hex");
  const expectedBuf = Buffer.from(expectedHex, "utf8");
  const actualBuf = Buffer.from(params.signature.trim(), "utf8");
  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }
  return timingSafeEqual(expectedBuf, actualBuf);
}

/**
 * Verifies a Razorpay webhook `X-Razorpay-Signature` header against the raw request body
 * using constant-time HMAC-SHA256 and `RAZORPAY_WEBHOOK_SECRET`.
 */
export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  secretOverride?: string,
): { ok: true } | { ok: false; status: number; error: string } {
  const secret = secretOverride ?? getRazorpayConfig().webhookSecret;
  if (!secret) {
    return {
      ok: false,
      status: 503,
      error: "Razorpay webhook secret (RAZORPAY_WEBHOOK_SECRET) is not configured.",
    };
  }
  if (!signatureHeader || !signatureHeader.trim()) {
    return {
      ok: false,
      status: 401,
      error: "Missing X-Razorpay-Signature header.",
    };
  }

  const expectedHex = createHmac("sha256", secret).update(rawBody).digest("hex");
  const expectedBuf = Buffer.from(expectedHex, "utf8");
  const actualBuf = Buffer.from(signatureHeader.trim(), "utf8");

  if (expectedBuf.length !== actualBuf.length || !timingSafeEqual(expectedBuf, actualBuf)) {
    return {
      ok: false,
      status: 401,
      error: "Invalid Razorpay webhook HMAC-SHA256 signature.",
    };
  }

  return { ok: true };
}

/**
 * Creates a server-side Razorpay order for a subscription upgrade when Razorpay credentials
 * are configured. When credentials are not configured, throws an honest error explaining that
 * live gateway collection is not connected yet.
 */
export async function createRazorpaySubscriptionOrder(params: {
  organizationId: string;
  planCode: SubscriptionPlanCode;
  interval: BillingInterval;
  fetchImpl?: typeof fetch;
}) {
  const cfg = getRazorpayConfig();
  if (!cfg.connected) {
    throw new AppError(
      `Razorpay payment gateway is not connected yet (missing: ${cfg.missingEnvVars.join(", ")}). Use controlled plan assignment or configure Razorpay credentials.`,
      "VALIDATION",
    );
  }

  const pricing = calculatePlanPricePaise(params.planCode, params.interval);
  if (pricing.totalPaise <= 0) {
    throw new AppError("Free Trial does not require a payment gateway order.", "VALIDATION");
  }

  const receipt = `bf_${params.organizationId.slice(-10)}_${Date.now()}`;
  const authHeader = Buffer.from(`${cfg.keyId}:${cfg.keySecret}`).toString("base64");
  const httpFetch = params.fetchImpl ?? fetch;

  const response = await httpFetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${authHeader}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: pricing.totalPaise,
      currency: "INR",
      receipt,
      notes: {
        organizationId: params.organizationId,
        planCode: params.planCode,
        interval: params.interval,
      },
    }),
  });

  if (!response.ok) {
    throw new AppError(`Razorpay order creation failed with HTTP ${response.status}.`);
  }

  const data = (await response.json()) as {
    id: string;
    amount: number;
    currency: string;
    receipt: string;
    status: string;
  };

  return {
    orderId: data.id,
    amountPaise: data.amount,
    currency: data.currency,
    receipt: data.receipt,
    keyId: cfg.keyId,
  };
}
