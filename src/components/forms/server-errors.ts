import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import type { ActionResult } from "@/lib/errors";

/** Maps server-side Zod field errors back onto a React Hook Form instance. Returns a general error key/message if any. */
export function applyServerErrors<T extends FieldValues>(
  res: { ok: boolean; error?: string; fieldErrors?: Record<string, string[]> },
  setError: UseFormSetError<T>,
): string | null {
  if (res.ok) return null;
  if (res.fieldErrors) {
    for (const [field, messages] of Object.entries(res.fieldErrors)) {
      if (field !== "_") setError(field as Path<T>, { message: messages[0] });
    }
  }
  return res.error ?? null;
}
