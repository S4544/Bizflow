import Link from "next/link";
import { getContext } from "@/server/context";
import { db } from "@/server/db/client";
import { reportService } from "@/server/services/report.service";
import { getServerI18n } from "@/i18n/server";
import { resolveRange } from "@/lib/date-range";
import { formatINR } from "@/domain/calculations/money";
import { PAYMENT_METHODS } from "@/domain/models/constants";
import { formatDateTime } from "@/lib/format";
import { Badge, Card, CardTitle, EmptyState, PageHeader, Table, Td, Th } from "@/components/ui/card";
import { DateRangeFilter } from "@/features/dashboard/date-range-filter";
import { MoneyNav } from "@/features/money-guard/money-nav";

type SP = Promise<{ range?: string; from?: string; to?: string; technicianId?: string; method?: string; customerId?: string; workOrderId?: string }>;

export default async function LedgerPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const ctx = await getContext();
  const hasRange = !!sp.range;
  const range = resolveRange(sp.range === "all" ? undefined : sp.range, sp.from, sp.to);
  const [rep, techs, customers, { t }] = await Promise.all([
    reportService.payments(ctx, { range: hasRange ? range : undefined, technicianId: sp.technicianId, method: sp.method, customerId: sp.customerId, workOrderId: sp.workOrderId }),
    db.staffMember.findMany({ where: { organizationId: ctx.organizationId, role: "TECHNICIAN" } }),
    db.customer.findMany({ where: { organizationId: ctx.organizationId }, orderBy: { fullName: "asc" } }),
    getServerI18n(),
  ]);

  return (
    <>
      <PageHeader title={t("mg.ledger")} subtitle={t("mg.ledgerNote")} actions={<DateRangeFilter current={hasRange ? range.key : ""} from={sp.from} to={sp.to} />} />
      <MoneyNav active="ledger" />
      <form className="mb-4 grid gap-2 sm:grid-cols-4">
        {sp.range && <input type="hidden" name="range" value={sp.range} />}
        {sp.from && <input type="hidden" name="from" value={sp.from} />}
        {sp.to && <input type="hidden" name="to" value={sp.to} />}
        <select name="technicianId" defaultValue={sp.technicianId ?? ""} aria-label={t("wo.technician")} className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm"><option value="">{t("wo.allTechnicians")}</option>{techs.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
        <select name="method" defaultValue={sp.method ?? ""} aria-label={t("pay.method")} className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm"><option value="">{t("mg.allMethods")}</option>{PAYMENT_METHODS.map((m) => <option key={m} value={m}>{t(`method.${m}`)}</option>)}</select>
        <select name="customerId" defaultValue={sp.customerId ?? ""} aria-label={t("wo.customer")} className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm"><option value="">{t("mg.allCustomers")}</option>{customers.map((x) => <option key={x.id} value={x.id}>{x.fullName}</option>)}</select>
        <button className="min-h-10 rounded-lg bg-brand-600 px-4 text-sm font-medium text-white">{t("common.filter")}</button>
      </form>
      {!hasRange && <p className="mb-3 text-xs text-slate-500">{t("mg.showingAll")}</p>}

      <p className="mb-3 text-sm">{t("mg.filteredTotal")}: <b data-testid="ledger-total">{formatINR(rep.totalPaise)}</b></p>

      {rep.rows.length === 0 ? <EmptyState>{t("pay.none")}</EmptyState> : (
        <Table>
          <thead><tr><Th>{t("common.date")}</Th><Th>{t("wo.ticket")}</Th><Th>{t("wo.customer")}</Th><Th>{t("wo.technician")}</Th><Th>{t("pay.method")}</Th><Th>{t("pay.amount")}</Th><Th>{t("common.status")}</Th></tr></thead>
          <tbody>
            {rep.rows.map((p) => (
              <tr key={p.id} className={p.status === "VOIDED" ? "text-slate-400" : ""}>
                <Td>{formatDateTime(p.paidAt)}</Td>
                <Td><Link className="text-brand-700 hover:underline" href={`/work-orders/${p.workOrderId}`}>{p.workOrder.ticketNumber}</Link></Td>
                <Td>{p.customer.fullName}</Td>
                <Td>{p.technician?.name ?? "—"}</Td>
                <Td>{t(`method.${p.method}`)}</Td>
                <Td className={p.status === "VOIDED" ? "line-through" : ""}>{p.kind === "REFUND" ? "-" : ""}{formatINR(p.amountPaise)}</Td>
                <Td>{p.status === "VOIDED" ? <span title={p.voidReason}><Badge tone="red">{t("pay.voided")}</Badge></span> : p.kind === "REFUND" ? <Badge tone="amber">{t("pay.refund")}</Badge> : <Badge tone="green">{t("pay.recorded")}</Badge>}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}

      <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[
          [t("mg.byMethod"), rep.byMethod.map((x) => ({ ...x, label: t(`method.${x.label}`) }))],
          [t("mg.byTechnician"), rep.byTechnician],
          [t("mg.byCustomer"), rep.byCustomer],
          [t("mg.byDate"), rep.byDate],
        ].map(([title, rows]) => (
          <Card key={title as string}>
            <CardTitle>{title as string}</CardTitle>
            <ul className="space-y-1 text-sm">
              {(rows as { label: string; amountPaise: number }[]).map((r) => <li key={r.label} className="flex justify-between"><span className="truncate">{r.label}</span><span>{formatINR(r.amountPaise)}</span></li>)}
            </ul>
          </Card>
        ))}
      </div>
    </>
  );
}
