import Link from "next/link";
import { notFound } from "next/navigation";
import { getContext } from "@/server/context";
import { workOrderService } from "@/server/services/work-order.service";
import { getServerI18n } from "@/i18n/server";
import { formatDateTime } from "@/lib/format";
import { Badge, Card, PageHeader } from "@/components/ui/card";
import { CorrectionForm, NoteForm } from "@/features/work-orders/panels";

const TONES: Record<string, "gray" | "blue" | "green" | "amber" | "red"> = {
  PAYMENT_RECEIVED: "green", PAYMENT_VOIDED: "red", JOB_COMPLETED: "green", CORRECTION: "amber", STATUS_CHANGED: "blue",
  CUSTOMER_APPROVAL: "blue", QUOTATION: "blue", EVIDENCE_ADDED: "gray", COST_ADDED: "gray",
};

/** Job Passport: append-only chronological history. There is no edit or delete control by design. */
export default async function PassportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await getContext();
  const [w, { t }] = await Promise.all([workOrderService.get(ctx, id), getServerI18n()]);
  if (!w) notFound();
  const corrections = new Map<string, number>();
  for (const e of w.events) if (e.correctsEventId) corrections.set(e.correctsEventId, (corrections.get(e.correctsEventId) ?? 0) + 1);

  return (
    <>
      <PageHeader
        title={`${t("passport.title")} · ${w.ticketNumber}`}
        subtitle={`${w.title} · ${w.customer.fullName}`}
        actions={<Link href={`/work-orders/${w.id}`} className="text-sm text-brand-700 underline">{t("passport.back")}</Link>}
      />
      <Card className="mb-4"><NoteForm workOrderId={w.id} /><p className="mt-2 text-xs text-slate-500">{t("passport.appendOnly")}</p></Card>
      <Card>
        <ol className="relative space-y-5 border-l-2 border-brand-100 pl-5" data-testid="passport-timeline">
          {w.events.map((e) => (
            <li key={e.id} className="relative" data-event-type={e.type}>
              <span className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-white bg-brand-600" aria-hidden />
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={TONES[e.type] ?? "gray"}>{t(`event.${e.type}`)}</Badge>
                <span className="text-xs text-slate-500">{formatDateTime(e.createdAt)}</span>
              </div>
              <p className="mt-1 text-sm">{e.description}</p>
              <p className="text-xs text-slate-500">
                {e.actor} · {e.source}{e.relatedType ? ` · ${e.relatedType}` : ""}
                {e.correctsEventId ? ` · ${t("passport.corrects")} ${e.correctsEventId.slice(-6)}` : ""}
                {corrections.get(e.id) ? ` · ${t("passport.hasCorrections", { n: corrections.get(e.id) ?? 0 })}` : ""}
              </p>
              {e.type !== "CORRECTION" && <CorrectionForm workOrderId={w.id} eventId={e.id} />}
            </li>
          ))}
        </ol>
      </Card>
    </>
  );
}
