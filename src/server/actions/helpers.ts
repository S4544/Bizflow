import "server-only";
import { ZodError } from "zod";
import { AppError, type ActionResult } from "@/lib/errors";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { assertPermission, type Permission } from "../auth/permissions";
import { getContext, type RequestContext } from "../context";

export function assertDemoResetAllowed(): void {
  const isProdEnv = process.env.NODE_ENV === "production";
  const isCloudDb = isSupabaseConfigured();
  const explicitOverride = process.env.ALLOW_DEMO_RESET === "true";

  if ((isProdEnv || isCloudDb) && !explicitOverride) {
    throw new AppError(
      "Demo data reset is disabled in production and cloud workspaces to protect live customer and financial records.",
      "FORBIDDEN",
    );
  }
}

/**
 * Wraps an action: resolves the server-side context (organization never comes from the browser),
 * enforces server-side RBAC permissions when specified, converts expected errors to messages,
 * and hides internal errors / stack traces from the UI.
 */
export async function run<T = undefined>(
  fn: (ctx: RequestContext) => Promise<T>,
  requiredPermission?: Permission,
): Promise<ActionResult<T>> {
  try {
    const ctx = await getContext();
    if (requiredPermission) {
      assertPermission(ctx, requiredPermission);
    }
    const data = await fn(ctx);
    return { ok: true, data };
  } catch (e) {
    if (e instanceof ZodError) {
      const fieldErrors: Record<string, string[]> = {};
      for (const issue of e.issues) {
        const key = issue.path.join(".") || "_";
        (fieldErrors[key] ??= []).push(issue.message);
      }
      return { ok: false, error: "validation.failed", fieldErrors };
    }
    if (e instanceof AppError) return { ok: false, error: e.message };
    console.error("[action error]", e instanceof Error ? e.message : "unknown");
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

export function formToObject(fd: FormData): Record<string, FormDataEntryValue> {
  const o: Record<string, FormDataEntryValue> = {};
  for (const [k, v] of fd.entries()) o[k] = v;
  return o;
}
