import Link from "next/link";
import { getContext } from "@/server/context";
import { alertService } from "@/server/services/alert.service";
import { getServerI18n } from "@/i18n/server";
import { formatDateTime } from "@/lib/format";
import { Badge, Card, EmptyState, PageHeader } from "@/components/ui/card";
import { ResolveAlert } from "@/features/early-warnings/resolve-alert";

const TONE = { HIGH: "red", MEDIUM: "amber", LOW: "blue" } as const;

export default async function EarlyWarningsPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view } = await searchParams;
  const resolved = view === "resolved";
  const ctx = await getContext();
  const [alerts, { t }] = await Promise.all([alertService.list(ctx, resolved ? "RESOLVED" : "OPEN"), getServerI18n()]);
  const sevOrder = { HIGH: 0, MEDIUM: 1, LOW: 2 } as Record<string, number>;
  const sorted = [...alerts].sort((a, b) => (resolved ? 0 : sevOrder[a.severity] - sevOrder[b.severity]));

  const link = (a: (typeof alerts)[number]) =>
    a.workOrderId ? `/work-orders/${a.workOrderId}` : a.customerId ? `/customers/${a.customerId}` : "/money-guard/settlements";

  return (
    <>
      <PageHeader title={t("nav.earlyWarnings")} subtitle={t("alert.subtitle")} />
      <div className="mb-4 flex gap-1 border-b border-slate-200">
        <Link href="/early-warnings" className={`border-b-2 px-3 py-2 text-sm font-medium ${!resolved ? "border-brand-600 text-brand-700" : "border-transparent text-slate-600"}`}>{t("alert.open")}</Link>
        <Link href="/early-warnings?view=resolved" className={`border-b-2 px-3 py-2 text-sm font-medium ${resolved ? "border-brand-600 text-brand-700" : "border-transparent text-slate-600"}`}>{t("alert.history")}</Link>
      </div>
      {sorted.length === 0 ? <EmptyState>{resolved ? t("alert.noneResolved") : t("alert.noneOpen")}</EmptyState> : (
        <ul className="space-y-3" data-testid="alert-list">
          {sorted.map((a) => (
            <li key={a.id}>
              <Card>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={TONE[a.severity as keyof typeof TONE] ?? "gray"}>{t(`severity.${a.severity}`)}</Badge>
                  <Badge>{t(`alert.type.${a.type}`)}</Badge>
                  <span className="text-xs text-slate-500">{formatDateTime(a.createdAt)}</span>
                </div>
                <p className="mt-2 text-sm font-medium">
                  <Link href={link(a)} className="text-brand-700 hover:underline">{a.description}</Link>
                </p>
                <p className="mt-1 text-sm text-slate-600">{t("alert.recommended")}: {a.recommendedAction}</p>
                {a.customer && <p className="text-xs text-slate-500">{t("wo.customer")}: {a.customer.fullName}</p>}
                {resolved ? (
                  <p className="mt-2 text-xs text-slate-500">{t("alert.resolvedOn")} {formatDateTime(a.resolvedAt)} — {a.resolutionNote}</p>
                ) : (
                  <div className="mt-3"><ResolveAlert alertId={a.id} /></div>
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
