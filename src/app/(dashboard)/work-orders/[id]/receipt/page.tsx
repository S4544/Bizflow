import { notFound } from "next/navigation";
import { getContext } from "@/server/context";
import { workOrderService } from "@/server/services/work-order.service";
import { settingsService } from "@/server/services/staff-settings.service";
import { getServerI18n } from "@/i18n/server";
import { formatINR } from "@/domain/calculations/money";
import { statusLabel } from "@/templates";
import { formatDate } from "@/lib/format";
import { PrintButton } from "@/features/work-orders/print-button";

export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await getContext();
  const [w, org, { t }] = await Promise.all([workOrderService.get(ctx, id), settingsService.get(ctx), getServerI18n()]);
  if (!w) notFound();
  const p = org.profile;
  const valid = w.payments.filter((x) => x.status !== "VOIDED");

  return (
    <div className="mx-auto max-w-2xl rounded-xl border border-slate-200 bg-white p-6 text-sm">
      <div className="no-print mb-4 flex justify-end"><PrintButton label={t("wo.print")} /></div>
      <div className="border-b border-slate-300 pb-3">
        <h1 className="text-xl font-semibold">{org.name}</h1>
        <p className="text-slate-600">{[p?.address, p?.city, p?.state].filter(Boolean).join(", ")}</p>
        <p className="text-slate-600">{[p?.phone, p?.email].filter(Boolean).join(" · ")}</p>
      </div>
      <h2 className="mt-4 text-lg font-semibold">{t("wo.receiptTitle")} · {w.ticketNumber}</h2>
      <p className="text-slate-600">{formatDate(w.createdAt)} · {statusLabel(w.template, w.status)}</p>
      <dl className="mt-3 grid grid-cols-2 gap-2">
        <div><dt className="text-xs text-slate-500">{t("wo.customer")}</dt><dd>{w.customer.fullName} · {w.customer.phone}</dd></div>
        <div><dt className="text-xs text-slate-500">{t("wo.asset")}</dt><dd>{w.asset ? [w.asset.brand, w.asset.model].filter(Boolean).join(" ") : "—"}</dd></div>
        <div className="col-span-2"><dt className="text-xs text-slate-500">{t("wo.reportedIssue")}</dt><dd className="whitespace-pre-wrap">{w.reportedIssue || w.title}</dd></div>
        {w.workPerformed && <div className="col-span-2"><dt className="text-xs text-slate-500">{t("wo.workPerformed")}</dt><dd className="whitespace-pre-wrap">{w.workPerformed}</dd></div>}
        {w.partsUsed && <div className="col-span-2"><dt className="text-xs text-slate-500">{t("wo.partsUsed")}</dt><dd>{w.partsUsed}</dd></div>}
      </dl>
      <table className="mt-4 w-full">
        <tbody>
          <tr><td className="py-1">{t("wo.agreed")}</td><td className="text-right">{formatINR(w.agreedAmountPaise)}</td></tr>
          {valid.map((x) => (
            <tr key={x.id}><td className="py-1 text-slate-600">{formatDate(x.paidAt)} · {t(`method.${x.method}`)}{x.kind === "REFUND" ? ` (${t("pay.refund")})` : ""}</td><td className="text-right">{x.kind === "REFUND" ? "-" : ""}{formatINR(x.amountPaise)}</td></tr>
          ))}
          <tr className="border-t border-slate-300 font-semibold"><td className="py-1">{t("wo.collected")}</td><td className="text-right">{formatINR(w.collectedPaise)}</td></tr>
          <tr className="font-semibold"><td className="py-1">{t("wo.outstanding")}</td><td className="text-right">{formatINR(Math.max(0, w.outstandingPaise))}</td></tr>
        </tbody>
      </table>
      {w.warrantyUntil && <p className="mt-3">{t("wo.warranty")}: {formatDate(w.warrantyUntil)}</p>}
      <p className="mt-6 text-xs text-slate-500">{t("wo.receiptFooter")}</p>
      <div className="mt-8 flex justify-between text-xs text-slate-600"><span>{t("wo.customerSignature")}: ____________</span><span>{t("wo.authorizedSignature")}: ____________</span></div>
    </div>
  );
}
