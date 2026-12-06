import { getContext } from "@/server/context";
import { reportService } from "@/server/services/report.service";
import { moneyService } from "@/server/services/money.service";
import { getServerI18n } from "@/i18n/server";
import { formatINR } from "@/domain/calculations/money";
import { formatDateTime } from "@/lib/format";
import { Card, CardTitle, EmptyState, PageHeader, StatCard, Table, Td, Th } from "@/components/ui/card";

export default async function ReportsPage() {
  const ctx = await getContext();
  const [rep, ov, history, mb, { t }] = await Promise.all([
    reportService.payments(ctx),
    moneyService.overview(ctx),
    reportService.settlements(ctx),
    reportService.multiBusinessSummary(ctx),
    getServerI18n(),
  ]);

  const totalJobCostsPaise = mb.jobCostsByCategory.reduce((s, c) => s + c.amountPaise, 0);
  const totalVerticalCollectionsPaise = mb.verticalCollections.reduce((s, v) => s + v.amountPaise, 0);
  const totalExpensesAllPaise =
    totalJobCostsPaise + mb.retailPosSummary.cogsPaise + mb.agencySummary.expensesPaise;
  const totalRevenueAllPaise = rep.totalPaise + totalVerticalCollectionsPaise;

  return (
    <>
      <PageHeader title={t("report.title")} subtitle={t("report.subtitle")} />

      {/* Executive Financial Summary Strip */}
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Total Recorded Revenue"
          value={formatINR(totalRevenueAllPaise)}
          tone="good"
          hint={`Work orders: ${formatINR(rep.totalPaise)} · Suites: ${formatINR(totalVerticalCollectionsPaise)}`}
        />
        <StatCard
          label="Total Direct Expenses & COGS"
          value={formatINR(totalExpensesAllPaise)}
          tone={totalExpensesAllPaise > 0 ? "warn" : "default"}
          hint={`Job costs: ${formatINR(totalJobCostsPaise)} · POS COGS: ${formatINR(mb.retailPosSummary.cogsPaise)}`}
        />
        <StatCard
          label="Net Operating Profit"
          value={formatINR(totalRevenueAllPaise - totalExpensesAllPaise)}
          tone={totalRevenueAllPaise - totalExpensesAllPaise >= 0 ? "good" : "bad"}
        />
        <StatCard
          label="Retail & Agency GST Collected"
          value={formatINR(mb.retailPosSummary.taxPaise)}
          hint={`${mb.retailPosSummary.salesCount} POS sales · ${mb.agencySummary.invoicesCount} agency invoices`}
        />
      </div>

      {/* 6-Vertical Domain Financial Breakdown */}
      <div className="mb-4 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardTitle>Salon POS &amp; Commissions</CardTitle>
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-[#6E6C65]">Completed Visits</span>
              <span className="font-semibold text-[#141413]">{mb.salonSummary.completedAppointments}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#6E6C65]">POS Revenue</span>
              <span className="font-mono font-semibold text-[#15803D]">
                {formatINR(mb.salonSummary.revenuePaise)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#6E6C65]">Stylist Commissions</span>
              <span className="font-mono font-semibold text-[#141413]">
                {formatINR(mb.salonSummary.commissionsPaise)}
              </span>
            </div>
          </div>
        </Card>

        <Card>
          <CardTitle>Coaching Fee Accounts</CardTitle>
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-[#6E6C65]">Net Fee Billed</span>
              <span className="font-mono font-semibold text-[#141413]">
                {formatINR(mb.coachingSummary.netFeeBilledPaise)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#6E6C65]">Fees Collected</span>
              <span className="font-mono font-semibold text-[#15803D]">
                {formatINR(mb.coachingSummary.collectedPaise)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#6E6C65]">Pending Installments</span>
              <span className="font-mono font-semibold text-[#B45309]">
                {formatINR(mb.coachingSummary.pendingPaise)}
              </span>
            </div>
          </div>
        </Card>

        <Card>
          <CardTitle>Retail POS &amp; COGS</CardTitle>
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-[#6E6C65]">POS Sales Revenue</span>
              <span className="font-mono font-semibold text-[#15803D]">
                {formatINR(mb.retailPosSummary.revenuePaise)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#6E6C65]">Cost of Goods Sold</span>
              <span className="font-mono font-semibold text-[#B45309]">
                {formatINR(mb.retailPosSummary.cogsPaise)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#6E6C65]">GST Tax Component</span>
              <span className="font-mono font-semibold text-[#141413]">
                {formatINR(mb.retailPosSummary.taxPaise)}
              </span>
            </div>
          </div>
        </Card>

        <Card>
          <CardTitle>Agency Invoicing &amp; Cost</CardTitle>
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-[#6E6C65]">Client Invoiced</span>
              <span className="font-mono font-semibold text-[#141413]">
                {formatINR(mb.agencySummary.invoicedPaise)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#6E6C65]">Client Collected</span>
              <span className="font-mono font-semibold text-[#15803D]">
                {formatINR(mb.agencySummary.collectedPaise)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#6E6C65]">Direct Project Expenses</span>
              <span className="font-mono font-semibold text-[#B45309]">
                {formatINR(mb.agencySummary.expensesPaise)}
              </span>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardTitle>{t("mg.byMethod")}</CardTitle>
          {rep.byMethod.length === 0 ? (
            <EmptyState>{t("common.noData")}</EmptyState>
          ) : (
            <ul className="space-y-2 text-sm">
              {rep.byMethod.map((m) => (
                <li key={m.label} className="flex justify-between border-b border-slate-100 pb-1.5">
                  <span className="font-medium text-slate-700">{t(`method.${m.label}`)}</span>
                  <span className="font-semibold">{formatINR(m.amountPaise)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardTitle>{t("mg.byTechnician")}</CardTitle>
          {rep.byTechnician.length === 0 ? (
            <EmptyState>{t("common.noData")}</EmptyState>
          ) : (
            <ul className="space-y-2 text-sm">
              {rep.byTechnician.map((tech) => (
                <li key={tech.label} className="flex justify-between border-b border-slate-100 pb-1.5">
                  <span className="font-medium text-slate-700">{tech.label}</span>
                  <span className="font-semibold">{formatINR(tech.amountPaise)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Card>
          <CardTitle>{t("mg.byCustomer")}</CardTitle>
          {rep.byCustomer.length === 0 ? (
            <EmptyState>{t("common.noData")}</EmptyState>
          ) : (
            <ul className="space-y-2 text-sm">
              {rep.byCustomer.slice(0, 10).map((c) => (
                <li key={c.label} className="flex justify-between border-b border-slate-100 pb-1.5">
                  <span className="truncate text-slate-700">{c.label}</span>
                  <span className="font-semibold">{formatINR(c.amountPaise)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardTitle>{t("mg.cashByTech")}</CardTitle>
          <Table>
            <thead>
              <tr>
                <Th>{t("settle.technician")}</Th>
                <Th>{t("settle.collected")}</Th>
                <Th>{t("settle.handed")}</Th>
                <Th>{t("settle.awaiting")}</Th>
              </tr>
            </thead>
            <tbody>
              {ov.technicians.map((x) => (
                <tr key={x.technician.id}>
                  <Td>{x.technician.name}</Td>
                  <Td>{formatINR(x.cashCollectedPaise)}</Td>
                  <Td>{formatINR(x.handedOverPaise)}</Td>
                  <Td><b>{formatINR(x.awaitingSettlementPaise)}</b></Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
      </div>

      <Card className="mt-4">
        <CardTitle>{t("settle.history")}</CardTitle>
        {history.length === 0 ? (
          <EmptyState>{t("common.noData")}</EmptyState>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>{t("common.date")}</Th>
                <Th>{t("settle.technician")}</Th>
                <Th>{t("pay.amount")}</Th>
                <Th>{t("settle.receivedBy")}</Th>
                <Th>{t("pay.notes")}</Th>
              </tr>
            </thead>
            <tbody>
              {history.map((s) => (
                <tr key={s.id}>
                  <Td>{formatDateTime(s.settledAt)}</Td>
                  <Td>{s.technician.name}</Td>
                  <Td>{formatINR(s.amountPaise)}</Td>
                  <Td>{s.receivedBy.name}</Td>
                  <Td>{s.notes || "—"}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </>
  );
}
