import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { AppError } from "@/lib/errors";
import { validateIntakeMedia } from "@/lib/uploads";

export interface WhatsAppConfigStatus {
  connected: boolean;
  webhookReady: boolean;
  mediaDownloadReady: boolean;
  verifyTokenConfigured: boolean;
  appSecretConfigured: boolean;
  accessTokenConfigured: boolean;
  phoneNumberIdConfigured: boolean;
  defaultOrgIdConfigured: boolean;
  missingEnvVars: string[];
}

export function getWhatsAppConfig() {
  const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN?.trim() ?? "";
  const appSecret = process.env.WHATSAPP_APP_SECRET?.trim() ?? "";
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim() ?? "";
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim() ?? "";
  const defaultOrgId = process.env.WHATSAPP_DEFAULT_ORG_ID?.trim() ?? "";

  const missingEnvVars: string[] = [];
  if (!verifyToken) missingEnvVars.push("WHATSAPP_VERIFY_TOKEN");
  if (!appSecret) missingEnvVars.push("WHATSAPP_APP_SECRET");
  if (!accessToken) missingEnvVars.push("WHATSAPP_ACCESS_TOKEN");
  if (!phoneNumberId) missingEnvVars.push("WHATSAPP_PHONE_NUMBER_ID");

  const webhookReady = Boolean(verifyToken && appSecret);
  const mediaDownloadReady = Boolean(accessToken);
  const connected = Boolean(verifyToken && appSecret && accessToken && phoneNumberId);

  return {
    verifyToken,
    appSecret,
    accessToken,
    phoneNumberId,
    defaultOrgId,
    status: {
      connected,
      webhookReady,
      mediaDownloadReady,
      verifyTokenConfigured: Boolean(verifyToken),
      appSecretConfigured: Boolean(appSecret),
      accessTokenConfigured: Boolean(accessToken),
      phoneNumberIdConfigured: Boolean(phoneNumberId),
      defaultOrgIdConfigured: Boolean(defaultOrgId),
      missingEnvVars,
    } satisfies WhatsAppConfigStatus,
  };
}

/**
 * Verifies Meta GET webhook challenge using constant-time comparison.
 */
export function verifyWhatsAppChallenge(params: {
  mode: string | null;
  token: string | null;
  challenge: string | null;
  expectedVerifyToken?: string;
}): { ok: boolean; status: number; challenge?: string; error?: string } {
  const expected = params.expectedVerifyToken ?? getWhatsAppConfig().verifyToken;
  if (!expected) {
    return {
      ok: false,
      status: 503,
      error: "WhatsApp webhook is not connected (WHATSAPP_VERIFY_TOKEN is not configured).",
    };
  }
  if (params.mode !== "subscribe" || !params.token || !params.challenge) {
    return { ok: false, status: 403, error: "Invalid webhook verification parameters." };
  }
  const a = Buffer.from(params.token, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return { ok: false, status: 403, error: "Webhook verify token mismatch." };
  }
  return { ok: true, status: 200, challenge: params.challenge };
}

/**
 * Verifies Meta X-Hub-Signature-256 header against raw request payload bytes/string.
 */
export function verifyWhatsAppSignature(
  rawBody: string | Buffer,
  signatureHeader: string | null,
  appSecretOverride?: string,
): { ok: boolean; status: number; error?: string } {
  const secret = appSecretOverride ?? getWhatsAppConfig().appSecret;
  if (!secret) {
    return {
      ok: false,
      status: 503,
      error: "WhatsApp webhook is not connected (WHATSAPP_APP_SECRET is not configured).",
    };
  }
  if (!signatureHeader || !signatureHeader.startsWith("sha256=")) {
    return { ok: false, status: 401, error: "Missing or malformed X-Hub-Signature-256 header." };
  }
  const providedHex = signatureHeader.slice("sha256=".length).trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(providedHex)) {
    return { ok: false, status: 401, error: "Invalid SHA-256 signature digest format." };
  }
  const expectedHex = createHmac("sha256", secret).update(rawBody).digest("hex").toLowerCase();
  const a = Buffer.from(providedHex, "hex");
  const b = Buffer.from(expectedHex, "hex");
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return { ok: false, status: 401, error: "Webhook signature verification failed." };
  }
  return { ok: true, status: 200 };
}

export function computeWhatsAppSignature(rawBody: string | Buffer, secret: string): string {
  return `sha256=${createHmac("sha256", secret).update(rawBody).digest("hex")}`;
}

const mediaObjectSchema = z.object({
  id: z.string().min(1),
  mime_type: z.string().optional().default("application/octet-stream"),
  sha256: z.string().optional(),
  caption: z.string().optional(),
  filename: z.string().optional(),
});

const whatsappMessageSchema = z.object({
  id: z.string().min(1),
  from: z.string().min(1),
  timestamp: z.string().optional(),
  type: z.string().min(1),
  text: z.object({ body: z.string() }).optional(),
  image: mediaObjectSchema.optional(),
  audio: mediaObjectSchema.optional(),
  document: mediaObjectSchema.optional(),
});

const whatsappValueSchema = z.object({
  messaging_product: z.string().optional(),
  metadata: z
    .object({
      display_phone_number: z.string().optional().default(""),
      phone_number_id: z.string().optional().default(""),
    })
    .optional(),
  contacts: z
    .array(
      z.object({
        wa_id: z.string().optional(),
        profile: z.object({ name: z.string().optional() }).optional(),
      }),
    )
    .optional(),
  messages: z.array(whatsappMessageSchema).optional(),
});

export const whatsappWebhookPayloadSchema = z.object({
  object: z.literal("whatsapp_business_account"),
  entry: z.array(
    z.object({
      id: z.string(),
      changes: z.array(
        z.object({
          field: z.string().optional(),
          value: whatsappValueSchema,
        }),
      ),
    }),
  ),
});

export interface NormalizedWhatsAppInboundMessage {
  externalMessageId: string;
  senderPhone: string;
  senderName: string;
  displayPhoneNumber: string;
  phoneNumberId: string;
  messageType: "text" | "image" | "audio" | "document" | "unsupported";
  textBody: string;
  media?: {
    mediaId: string;
    mimeType: string;
    fileName: string;
  };
}

/**
 * Extracts normalized inbound messages from a validated Meta WhatsApp Cloud API payload.
 */
export function extractWhatsAppMessages(rawPayload: unknown): NormalizedWhatsAppInboundMessage[] {
  const parsed = whatsappWebhookPayloadSchema.safeParse(rawPayload);
  if (!parsed.success) {
    throw new AppError("Invalid Meta WhatsApp webhook payload structure.");
  }

  const results: NormalizedWhatsAppInboundMessage[] = [];
  for (const entry of parsed.data.entry) {
    for (const change of entry.changes) {
      const val = change.value;
      const displayPhoneNumber = val.metadata?.display_phone_number ?? "";
      const phoneNumberId = val.metadata?.phone_number_id ?? "";
      const contacts = val.contacts ?? [];
      const messages = val.messages ?? [];

      for (const msg of messages) {
        const contact =
          contacts.find((c) => c.wa_id === msg.from) ?? contacts[0];
        const senderName = contact?.profile?.name?.trim() ?? "";
        const normalizedPhone = normalizeIndianPhone(msg.from);

        if (msg.type === "text" && msg.text?.body) {
          results.push({
            externalMessageId: msg.id,
            senderPhone: normalizedPhone,
            senderName,
            displayPhoneNumber,
            phoneNumberId,
            messageType: "text",
            textBody: msg.text.body.trim(),
          });
        } else if (msg.type === "image" && msg.image) {
          const cleanMime = msg.image.mime_type.split(";")[0].trim().toLowerCase();
          const ext = cleanMime === "image/png" ? ".png" : cleanMime === "image/webp" ? ".webp" : ".jpg";
          results.push({
            externalMessageId: msg.id,
            senderPhone: normalizedPhone,
            senderName,
            displayPhoneNumber,
            phoneNumberId,
            messageType: "image",
            textBody: msg.image.caption?.trim() ?? "",
            media: {
              mediaId: msg.image.id,
              mimeType: cleanMime,
              fileName: msg.image.filename || `whatsapp-image-${msg.id.slice(-8)}${ext}`,
            },
          });
        } else if (msg.type === "audio" && msg.audio) {
          const cleanMime = msg.audio.mime_type.split(";")[0].trim().toLowerCase();
          const ext = cleanMime === "audio/mpeg" ? ".mp3" : cleanMime === "audio/mp4" ? ".m4a" : cleanMime === "audio/wav" ? ".wav" : ".ogg";
          results.push({
            externalMessageId: msg.id,
            senderPhone: normalizedPhone,
            senderName,
            displayPhoneNumber,
            phoneNumberId,
            messageType: "audio",
            textBody: "",
            media: {
              mediaId: msg.audio.id,
              mimeType: cleanMime,
              fileName: `whatsapp-voice-${msg.id.slice(-8)}${ext}`,
            },
          });
        } else if (msg.type === "document" && msg.document) {
          const cleanMime = msg.document.mime_type.split(";")[0].trim().toLowerCase();
          results.push({
            externalMessageId: msg.id,
            senderPhone: normalizedPhone,
            senderName,
            displayPhoneNumber,
            phoneNumberId,
            messageType: "document",
            textBody: msg.document.caption?.trim() ?? "",
            media: {
              mediaId: msg.document.id,
              mimeType: cleanMime,
              fileName: msg.document.filename || `whatsapp-doc-${msg.id.slice(-8)}.pdf`,
            },
          });
        } else {
          results.push({
            externalMessageId: msg.id,
            senderPhone: normalizedPhone,
            senderName,
            displayPhoneNumber,
            phoneNumberId,
            messageType: "unsupported",
            textBody: `Unsupported WhatsApp message type: ${msg.type}`,
          });
        }
      }
    }
  }
  return results;
}

export function normalizeIndianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return digits.slice(1);
  }
  return digits.slice(-10);
}

/**
 * Safely downloads and validates media from Meta Graph API when WHATSAPP_ACCESS_TOKEN is configured.
 */
export async function downloadWhatsAppMedia(
  mediaId: string,
  expectedFileName: string,
  expectedMimeType: string,
  options: { accessToken?: string; fetchImpl?: typeof fetch } = {},
): Promise<{ fileName: string; mimeType: string; sizeBytes: number; bytes: Uint8Array }> {
  const token = options.accessToken ?? getWhatsAppConfig().accessToken;
  const fetchFn = options.fetchImpl ?? fetch;

  if (!token) {
    throw new AppError("WHATSAPP_ACCESS_TOKEN is not configured for media download.");
  }

  const metaRes = await fetchFn(`https://graph.facebook.com/v21.0/${encodeURIComponent(mediaId)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!metaRes.ok) {
    throw new AppError(`Meta media lookup failed with HTTP ${metaRes.status}.`);
  }
  const metaJson = (await metaRes.json()) as { url?: string; mime_type?: string };
  if (!metaJson.url) {
    throw new AppError("Meta media lookup did not return a download URL.");
  }

  const binRes = await fetchFn(metaJson.url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!binRes.ok) {
    throw new AppError(`Meta media binary download failed with HTTP ${binRes.status}.`);
  }

  const bytes = new Uint8Array(await binRes.arrayBuffer());
  const mimeType = (metaJson.mime_type || expectedMimeType).split(";")[0].trim().toLowerCase();

  validateIntakeMedia({
    name: expectedFileName,
    type: mimeType,
    size: bytes.byteLength,
    bytes,
  });

  return {
    fileName: expectedFileName,
    mimeType,
    sizeBytes: bytes.byteLength,
    bytes,
  };
}
