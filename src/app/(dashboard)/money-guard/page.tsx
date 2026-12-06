import Link from "next/link";
import { getContext } from "@/server/context";
import { db } from "@/server/db/client";
import { moneyService } from "@/server/services/money.service";
import { getServerI18n } from "@/i18n/server";
import { estimatedProfit, formatINR, marginBasisPoints, outstandingBalance, totalCollected } from "@/domain/calculations/money";
import { Badge, Card, CardTitle, EmptyState, PageHeader, StatCard, Table, Td, Th } from "@/components/ui/card";
import { MoneyNav } from "@/features/money-guard/money-nav";

export default async function MoneyGuardPage() {
  const ctx = await getContext();
  const [ov, jobs, { t }] = await Promise.all([
    moneyService.overview(ctx),
    db.workOrder.findMany({ where: { organizationId: ctx.organizationId, status: { not: "CANCELLED" } }, include: { payments: true, jobCosts: true } }),
    getServerI18n(),
  ]);
  const collected = jobs.reduce((s, j) => s + totalCollected(j.payments), 0);
  const outstanding = jobs.reduce((s, j) => s + Math.max(0, outstandingBalance(j.agreedAmountPaise, j.payments)), 0);
  const profit = jobs.reduce((s, j) => s + estimatedProfit(j.agreedAmountPaise, j.jobCosts), 0);
  const awaiting = ov.technicians.reduce((s, x) => s + Math.max(0, x.awaitingSettlementPaise), 0);
  const profitRows = jobs
    .map((j) => ({ j, profit: estimatedProfit(j.agreedAmountPaise, j.jobCosts), margin: marginBasisPoints(j.agreedAmountPaise, j.jobCosts) }))
    .filter((r) => r.j.jobCosts.length > 0)
    .sort((a, b) => (a.margin ?? 0) - (b.margin ?? 0));

  return (
    <>
      <PageHeader title={t("nav.moneyGuard")} subtitle={t("mg.subtitle")} />
      <MoneyNav active="overview" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={t("mg.totalCollected")} value={formatINR(collected)} tone="good" hint={t("mg.recordedNotVerified")} />
        <StatCard label={t("dash.pending")} value={formatINR(outstanding)} tone={outstanding ? "warn" : "default"} />
        <StatCard label={t("dash.cashAwaiting")} value={formatINR(awaiting)} tone={awaiting ? "warn" : "default"} />
        <StatCard label={t("dash.profit")} value={formatINR(profit)} hint={t("dash.profitHint")} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardTitle>{t("mg.byMethod")}</CardTitle>
          {Object.keys(ov.byMethod).length === 0 ? <EmptyState>{t("common.noData")}</EmptyState> : (
            <ul className="space-y-2 text-sm">{Object.entries(ov.byMethod).map(([m, a]) => <li key={m} className="flex justify-between"><span>{t(`method.${m}`)}</span><span className="font-medium">{formatINR(a)}</span></li>)}</ul>
          )}
        </Card>
        <Card>
          <CardTitle action={<Link className="text-xs text-brand-700 underline" href="/money-guard/settlements">{t("mg.settlements")}</Link>}>{t("mg.cashByTech")}</CardTitle>
          <Table>
            <thead><tr><Th>{t("settle.technician")}</Th><Th>{t("settle.collected")}</Th><Th>{t("settle.handed")}</Th><Th>{t("settle.awaiting")}</Th></tr></thead>
            <tbody>
              {ov.technicians.map((x) => (
                <tr key={x.technician.id}><Td>{x.technician.name}</Td><Td>{formatINR(x.cashCollectedPaise)}</Td><Td>{formatINR(x.handedOverPaise)}</Td><Td><b>{formatINR(x.awaitingSettlementPaise)}</b></Td></tr>
              ))}
            </tbody>
          </Table>
        </Card>
      </div>

      {ov.overpaid.length > 0 && (
        <Card className="mt-4">
          <CardTitle>{t("mg.overpaid")}</CardTitle>
          <ul className="space-y-1 text-sm">{ov.overpaid.map((w) => <li key={w.id}><Link className="text-brand-700 underline" href={`/work-orders/${w.id}`}>{w.ticketNumber}</Link> · {formatINR(Math.abs(outstandingBalance(w.agreedAmountPaise, w.payments)))} {t("mg.overBy")}</li>)}</ul>
        </Card>
      )}

      <Card className="mt-4">
        <CardTitle>{t("mg.profitability")}</CardTitle>
        <p className="mb-2 text-xs text-slate-500">{t("mg.profitNote")}</p>
        {profitRows.length === 0 ? <EmptyState>{t("common.noData")}</EmptyState> : (
          <Table>
            <thead><tr><Th>{t("wo.ticket")}</Th><Th>{t("wo.agreed")}</Th><Th>{t("wo.costs")}</Th><Th>{t("wo.estProfit")}</Th><Th>{t("mg.margin")}</Th></tr></thead>
            <tbody>
              {profitRows.map(({ j, profit: p, margin }) => (
                <tr key={j.id}>
                  <Td><Link className="text-brand-700 hover:underline" href={`/work-orders/${j.id}`}>{j.ticketNumber}</Link></Td>
                  <Td>{formatINR(j.agreedAmountPaise)}</Td>
                  <Td>{formatINR(j.agreedAmountPaise - p)}</Td>
                  <Td>{formatINR(p)}</Td>
                  <Td>{margin === null ? "—" : <Badge tone={margin < 1500 ? "red" : "green"}>{(margin / 100).toFixed(1)}%</Badge>}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </>
  );
}
