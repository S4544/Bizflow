"use server";

import { headers } from "next/headers";
import { randomBytes } from "node:crypto";
import { ZodError, z } from "zod";
import { AppError, type ActionResult } from "@/lib/errors";
import { contactInquirySchema } from "../validation/schemas";
import { assertRateLimit } from "../security/rate-limit";

const contactWithHoneypotSchema = contactInquirySchema.extend({
  websiteHoneypot: z.string().optional().default(""),
});

async function getClientIp(): Promise<string> {
  try {
    const h = await headers();
    const fwd = h.get("x-forwarded-for");
    if (fwd) return fwd.split(",")[0]?.trim() || "127.0.0.1";
    return h.get("x-real-ip") ?? "127.0.0.1";
  } catch {
    return "127.0.0.1";
  }
}

export async function submitContactInquiryAction(
  raw: unknown,
): Promise<ActionResult<{ ticketId: string; receivedAt: string }>> {
  try {
    const input = contactWithHoneypotSchema.parse(raw);
    // Reject automated bots that fill the hidden honeypot field
    if (input.websiteHoneypot && input.websiteHoneypot.trim().length > 0) {
      throw new AppError("Automated spam submission rejected.", "FORBIDDEN");
    }

    const ip = await getClientIp();
    await assertRateLimit(`contact:${ip}:${input.email}`, {
      scope: "contact:inquiry",
      maxRequests: 5,
      windowMs: 60_000,
    });

    const ticketId = `SUP-${randomBytes(3).toString("hex").toUpperCase()}`;
    return {
      ok: true,
      data: {
        ticketId,
        receivedAt: new Date().toISOString(),
      },
    };
  } catch (e) {
    if (e instanceof ZodError) {
      return {
        ok: false,
        error: e.issues[0]?.message ?? "Please check your inquiry details.",
      };
    }
    if (e instanceof AppError) {
      return { ok: false, error: e.message };
    }
    return {
      ok: false,
      error: "Unable to submit support inquiry right now. Please try again.",
    };
  }
}
