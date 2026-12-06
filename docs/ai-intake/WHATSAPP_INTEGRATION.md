# Meta WhatsApp Cloud API Webhook Integration Guide

**Adapter Path:** `src/server/adapters/whatsapp-cloud.adapter.ts`  
**Webhook Route:** `src/app/api/webhooks/whatsapp/route.ts`  
**Service Orchestrator:** `src/server/services/intake.service.ts`

---

## 1. End-to-End Webhook Flow

```
Meta WhatsApp Cloud API
  │
  ├── GET /api/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=...&hub.challenge=...
  │     └── Constant-time token verification (WHATSAPP_VERIFY_TOKEN) → Returns plain-text challenge
  │
  └── POST /api/webhooks/whatsapp (Header: X-Hub-Signature-256: sha256=<hmac>)
        ├── 1. Constant-time HMAC-SHA256 verification against raw body (WHATSAPP_APP_SECRET)
        ├── 2. Resolve Organization ID (?orgId=<id>, BusinessProfile.phone match, or WHATSAPP_DEFAULT_ORG_ID)
        ├── 3. Deduplicate by [wamid:<message.id>] in CommunicationLog within organizationId
        ├── 4. Download & magic-byte validate attached image / voice note / PDF (WHATSAPP_ACCESS_TOKEN)
        ├── 5. Run through AI Intake Parser (Gemini Multimodal or DEMO_RULES fallback)
        └── 6. Create AIIntakeDraft (status = "DRAFT") in Voice Desk Inbox for human review
```

> **Safety Rule:** Incoming WhatsApp messages **never** auto-create a `WorkOrder`. Every message lands in the organization's AI Intake Inbox with `status = "DRAFT"` until an authorized staff member reviews, corrects, and approves it.

---

## 2. Required Server Environment Variables

Configure the following in `.env` on your server:

```env
# Custom secret string you enter in Meta App Dashboard -> WhatsApp -> Configuration -> Verify token
WHATSAPP_VERIFY_TOKEN="your-custom-webhook-verify-token"

# Meta App Secret from Meta App Dashboard -> App Settings -> Basic -> App Secret (used for X-Hub-Signature-256)
WHATSAPP_APP_SECRET="your-meta-app-secret"

# Permanent System User Access Token with whatsapp_business_messaging permission (used to download media attachments)
WHATSAPP_ACCESS_TOKEN="EAAG..."

# Your WhatsApp Business Phone Number ID from Meta Developer Console
WHATSAPP_PHONE_NUMBER_ID="109876543210987"

# Optional fallback Organization ID if a single workspace receives all WhatsApp messages
WHATSAPP_DEFAULT_ORG_ID="cmw3bifnf000072d4zd8c7t08"
```

---

## 3. Meta App Dashboard Setup Steps

1. Open [Meta for Developers](https://developers.facebook.com/) and select your WhatsApp Business App.
2. Navigate to **WhatsApp → Configuration → Webhook**.
3. Set the **Callback URL** to:
   - Multi-tenant per-workspace URL: `https://<your-domain>/api/webhooks/whatsapp?orgId=<organizationId>` (visible on `/settings#integrations` inside BizFlow).
   - Or single-workspace URL: `https://<your-domain>/api/webhooks/whatsapp` (matches `BusinessProfile.phone` or `WHATSAPP_DEFAULT_ORG_ID`).
4. Set the **Verify token** to the exact value of `WHATSAPP_VERIFY_TOKEN` in your `.env`.
5. Click **Verify and save**, then subscribe to the **`messages`** webhook field.
