# BizFlow WhatsApp Cloud API — Multi-Tenant Architecture Plan

> **Status:** Architectural Foundation Approved for Design · Production Migration Pending Owner Approval.

## 1. Architectural Principle
Each BizFlow organization connects **its own Meta WhatsApp Business Account (WABA) and Phone Number** via Meta's official **WhatsApp Cloud API + Embedded Signup**.
- No unofficial WhatsApp Web / headless browser automation.
- No single shared phone number across multiple tenant businesses.
- Zero automatic outbound messaging without authorized staff action (`whatsapp:send`) and verified customer consent.

## 2. Planned Organization-Scoped Schema (PostgreSQL + RLS)
1. **`WhatsAppAccount`**: Stores `organizationId` (unique), `mode` (`LIVE` | `TEST`), `status`, `wabaId`, `phoneNumberId` (unique globally for strict webhook routing), `displayPhoneNumber`, `verifiedName`, `encryptedAccessToken`, `tokenIv`, `tokenAuthTag`, `tokenKeyVersion`, `tokenExpiresAt`, `webhookSubscribedAt`.
2. **`WhatsAppTemplate`**: Synced Meta templates per organization (`name`, `language`, `category`, `status`, `componentsJson`).
3. **`WhatsAppMessage`**: Immutable message ledger (`externalMessageId`/`wamid`, `direction`, `messageType`, `deliveryStatus`, `errorCode`, timestamps).
4. **`CustomerWhatsAppConsent`**: Tracks `OPTED_IN` / `OPTED_OUT` / `UNKNOWN`, consent source, `STOP` keyword revocations, and `lastInboundAt` (24-hour session window enforcement).

All 4 tables will have PostgreSQL Row-Level Security (RLS) enabled with tenant-scoped `organization_id` policies.

## 3. Security & Encryption
- Per-tenant Meta access tokens are encrypted at rest using **AES-256-GCM** with `WHATSAPP_TOKEN_ENCRYPTION_KEY` (32-byte server-only secret) and unique random 12-byte IVs.
- Inbound webhooks at `/api/webhooks/whatsapp` are verified with constant-time HMAC-SHA256 (`X-Hub-Signature-256` + `WHATSAPP_APP_SECRET`) and routed **strictly** by `metadata.phone_number_id` → `WhatsAppAccount.organizationId`.
- Supports **Meta Test Number mode** (`mode: "TEST"`) for safe onboarding and verification before live WABA cutover.
