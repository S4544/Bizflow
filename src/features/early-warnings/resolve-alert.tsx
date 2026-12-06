"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { resolveAlertAction } from "@/server/actions";
import { Button } from "@/components/ui/button";
import { FormMessage, Input } from "@/components/ui/form";
import { useT } from "@/i18n/client";

export function ResolveAlert({ alertId }: { alertId: string }) {
  const t = useT();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (!open) return <Button variant="secondary" className="min-h-9" onClick={() => setOpen(true)}>{t("alert.resolve")}</Button>;
  return (
    <div className="space-y-2">
      <Input aria-label={t("alert.resolutionNote")} placeholder={t("alert.resolutionNote")} value={note} onChange={(e) => setNote(e.target.value)} />
      <FormMessage error={error} />
      <div className="flex gap-2">
        <Button className="min-h-9" disabled={pending} onClick={() => start(async () => {
          const res = await resolveAlertAction({ alertId, note });
          if (!res.ok) return setError(res.fieldErrors?.note?.[0] ?? res.error);
          router.refresh();
        })}>{t("alert.confirmResolve")}</Button>
        <Button variant="secondary" className="min-h-9" onClick={() => setOpen(false)}>{t("common.cancel")}</Button>
      </div>
    </div>
  );
}
