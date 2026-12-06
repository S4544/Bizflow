import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { db } from "../db/client";
import { AppError } from "@/lib/errors";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { sniffMatches, validateUpload } from "@/lib/uploads";
import { assertPermission } from "../auth/permissions";
import { evidenceMetaSchema } from "../validation/schemas";
import { appendEvent } from "../repositories/events.repository";
import type { RequestContext } from "../context";

export const EVIDENCE_BUCKET = "evidence-vault";
/** Local fallback storage for offline tests/legacy rows when Supabase Storage is not configured. */
export const UPLOAD_DIR = path.join(process.cwd(), "storage", "uploads");

function shouldUseSupabaseStorage(): boolean {
  return isSupabaseConfigured() && Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()) && process.env.VITEST !== "true";
}

export const evidenceService = {
  async add(ctx: RequestContext, rawMeta: unknown, file?: { name: string; type: string; size: number; bytes: Uint8Array }) {
    assertPermission(ctx, "evidence:write");
    const meta = evidenceMetaSchema.parse(rawMeta);
    const wo = await db.workOrder.findFirst({ where: { id: meta.workOrderId, organizationId: ctx.organizationId } });
    if (!wo) throw new AppError("Work order not found.", "NOT_FOUND");

    const photoOrDoc = ["BEFORE_PHOTO", "AFTER_PHOTO", "SERVICE_DOCUMENT", "CUSTOMER_ACK"].includes(meta.type);
    if (photoOrDoc && !file) throw new AppError("This evidence type needs a file.");
    if (meta.type === "WORK_NOTE" && !meta.note) throw new AppError("A work note needs text.");
    if (meta.type === "LOCATION" && (meta.latitude === undefined || meta.longitude === undefined)) throw new AppError("Location needs latitude and longitude.");

    let stored = { fileName: "", mimeType: "", sizeBytes: 0, filePath: "" };
    let uploadedToCloud = false;
    if (file) {
      const { ext } = validateUpload(file);
      if (!sniffMatches(file.type, file.bytes)) throw new AppError("File content does not match its declared type.");
      const storedName = `${randomUUID()}${ext}`; // never use the user-supplied name on disk
      if (shouldUseSupabaseStorage()) {
        const objectPath = `${ctx.organizationId}/${wo.id}/${storedName}`;
        const admin = createSupabaseAdminClient();
        const { error } = await admin.storage.from(EVIDENCE_BUCKET).upload(objectPath, file.bytes, {
          contentType: file.type,
          upsert: false,
        });
        if (error) throw new AppError("Failed to store evidence file securely.");
        uploadedToCloud = true;
        stored = { fileName: file.name.replace(/[^\w.\- ]/g, "_").slice(0, 120), mimeType: file.type, sizeBytes: file.size, filePath: objectPath };
      } else {
        await fs.mkdir(UPLOAD_DIR, { recursive: true });
        await fs.writeFile(path.join(UPLOAD_DIR, storedName), file.bytes);
        stored = { fileName: file.name.replace(/[^\w.\- ]/g, "_").slice(0, 120), mimeType: file.type, sizeBytes: file.size, filePath: storedName };
      }
    }

    try {
      const ev = await db.$transaction(async (tx) => {
        const e = await tx.workOrderEvidence.create({
          data: { organizationId: ctx.organizationId, workOrderId: wo.id, type: meta.type, note: meta.note, latitude: meta.latitude, longitude: meta.longitude, createdBy: ctx.actor, ...stored },
        });
        await appendEvent(tx, {
          organizationId: ctx.organizationId,
          workOrderId: wo.id,
          actor: ctx.actor,
          type: meta.type === "CUSTOMER_ACK" ? "CUSTOMER_ACKNOWLEDGED" : "EVIDENCE_ADDED",
          description: `Evidence added: ${meta.type.replace(/_/g, " ").toLowerCase()}${stored.fileName ? " (" + stored.fileName + ")" : ""}.`,
          relatedType: "WorkOrderEvidence",
          relatedId: e.id,
        });
        return e;
      });
      return ev;
    } catch (err) {
      if (stored.filePath) {
        if (uploadedToCloud) {
          await createSupabaseAdminClient().storage.from(EVIDENCE_BUCKET).remove([stored.filePath]).catch(() => {});
        } else {
          await fs.unlink(path.join(UPLOAD_DIR, path.basename(stored.filePath))).catch(() => {});
        }
      }
      throw err;
    }
  },

  async read(ctx: RequestContext, evidenceId: string) {
    assertPermission(ctx, "evidence:read");
    const e = await db.workOrderEvidence.findFirst({ where: { id: evidenceId, organizationId: ctx.organizationId } });
    if (!e || !e.filePath) return null;
    if (e.filePath.includes("/") && isSupabaseConfigured() && process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()) {
      const admin = createSupabaseAdminClient();
      const { data, error } = await admin.storage.from(EVIDENCE_BUCKET).download(e.filePath);
      if (error || !data) return null;
      return { bytes: Buffer.from(await data.arrayBuffer()), mimeType: e.mimeType, fileName: e.fileName };
    }
    const safe = path.basename(e.filePath);
    const bytes = await fs.readFile(path.join(UPLOAD_DIR, safe));
    return { bytes, mimeType: e.mimeType, fileName: e.fileName };
  },
};
