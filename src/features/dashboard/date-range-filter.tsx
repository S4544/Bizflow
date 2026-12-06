"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useState } from "react";
import { useT } from "@/i18n/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { cn } from "@/lib/cn";

const OPTIONS = [
  { key: "today", label: "range.today" },
  { key: "7d", label: "range.7d" },
  { key: "30d", label: "range.30d" },
  { key: "custom", label: "range.custom" },
];

export function DateRangeFilter({ current, from, to }: { current: string; from?: string; to?: string }) {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [custom, setCustom] = useState({ from: from ?? "", to: to ?? "" });

  const go = (next: Record<string, string>) => {
    const sp = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) (v ? sp.set(k, v) : sp.delete(k));
    router.push(`${pathname}?${sp.toString()}`);
  };

  return (
    <div className="flex flex-wrap items-end gap-2" role="group" aria-label={t("range.label")}>
      <div className="inline-flex overflow-hidden rounded-lg border border-slate-300 bg-white">
        {OPTIONS.map((o) => (
          <button
            key={o.key}
            type="button"
            aria-pressed={current === o.key}
            onClick={() => (o.key === "custom" ? go({ range: "custom" }) : go({ range: o.key, from: "", to: "" }))}
            className={cn("min-h-10 px-3 text-sm", current === o.key ? "bg-brand-600 text-white" : "hover:bg-slate-50")}
          >
            {t(o.label)}
          </button>
        ))}
      </div>
      {current === "custom" && (
        <div className="flex flex-wrap items-end gap-2">
          <Input type="date" aria-label={t("range.from")} value={custom.from} onChange={(e) => setCustom({ ...custom, from: e.target.value })} className="w-40" />
          <Input type="date" aria-label={t("range.to")} value={custom.to} onChange={(e) => setCustom({ ...custom, to: e.target.value })} className="w-40" />
          <Button type="button" variant="secondary" disabled={!custom.from || !custom.to} onClick={() => go({ range: "custom", from: custom.from, to: custom.to })}>
            {t("range.apply")}
          </Button>
        </div>
      )}
    </div>
  );
}
