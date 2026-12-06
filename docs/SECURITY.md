# BizFlow — Security Model & Practices

## 1. Multi-Tenant Scoping & Server Context

- Tenant isolation is strictly enforced on the server.
- The `organizationId` is resolved via `src/server/context.ts` and is never trusted or accepted from browser requests, forms, or headers.
- Every transactional query explicitly includes `organizationId: ctx.organizationId`.

## 2. Input Validation & Injection Defense

- All inputs received by server actions and API routes are validated with Zod schemas in `src/server/validation/schemas.ts`.
- Prisma ORM is used with parameterized queries for all database operations, preventing SQL injection.
- Numeric inputs for currency are parsed, validated, and normalized to integer paise.

## 3. Safe File Upload Policy

- File uploads are validated in `src/lib/uploads.ts`:
  - Maximum size: 2MB.
  - Allowed MIME types: `image/jpeg`, `image/png`, `image/webp`, `application/pdf`, `text/plain`.
  - Extension allowlist enforcement.
  - Magic-byte binary signature verification to ensure file contents match declared types.
  - Files are written to disk using cryptographic UUIDs (`crypto.randomUUID()`), completely ignoring user-provided filenames.
  - Served via `/api/evidence/[id]` with `nosniff`, sandboxed Content-Security-Policy headers, and tenant ownership verification.
  - *Note*: Local storage is a development demo store, not a public cloud bucket.

## 4. Error Masking & Information Disclosure

- Server errors are caught by `src/server/actions/helpers.ts`.
- Expected user-correctable errors are exposed as user-friendly messages.
- Unhandled system exceptions and database stack traces are logged server-side and masked as generic error messages in the browser.
