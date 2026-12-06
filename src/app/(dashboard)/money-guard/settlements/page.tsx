import { getContext } from "@/server/context";
import { db } from "@/server/db/client";
import { moneyService } from "@/server/services/money.service";
import { reportService } from "@/server/services/report.service";
import { getServerI18n } from "@/i18n/server";
import { formatINR, paiseToRupees } from "@/domain/calculations/money";
import { formatDateTime } from "@/lib/format";
import { Card, CardTitle, EmptyState, PageHeader, Table, Td, Th } from "@/components/ui/card";
import { MoneyNav } from "@/features/money-guard/money-nav";
import { SettlementForm } from "@/features/money-guard/money-forms";

export default async function SettlementsPage() {
  const ctx = await getContext();
  const [ov, history, staff, { t }] = await Promise.all([
    moneyService.overview(ctx),
    reportService.settlements(ctx),
    db.staffMember.findMany({ where: { organizationId: ctx.organizationId, active: true }, orderBy: { name: "asc" } }),
    getServerI18n(),
  ]);
  const awaitingByTech: Record<string, string> = {};
  for (const x of ov.technicians) awaitingByTech[x.technician.id] = formatINR(Math.max(0, x.awaitingSettlementPaise));
  void paiseToRupees;

  return (
    <>
      <PageHeader title={t("mg.settlements")} subtitle={t("settle.formula")} />
      <MoneyNav active="settlements" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardTitle>{t("mg.cashByTech")}</CardTitle>
          <Table>
            <thead><tr><Th>{t("settle.technician")}</Th><Th>{t("settle.collected")}</Th><Th>{t("settle.refunds")}</Th><Th>{t("settle.expenses")}</Th><Th>{t("settle.handed")}</Th><Th>{t("settle.awaiting")}</Th></tr></thead>
            <tbody>
              {ov.technicians.map((x) => (
                <tr key={x.technician.id}>
                  <Td>{x.technician.name}</Td><Td>{formatINR(x.cashCollectedPaise)}</Td><Td>{formatINR(x.cashRefundsPaise)}</Td><Td>{formatINR(x.eligibleCashExpensesPaise)}</Td><Td>{formatINR(x.handedOverPaise)}</Td>
                  <Td><b data-testid={`awaiting-${x.technician.name}`}>{formatINR(x.awaitingSettlementPaise)}</b></Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
        <Card>
          <CardTitle>{t("settle.record")}</CardTitle>
          <SettlementForm
            technicians={ov.technicians.map((x) => ({ id: x.technician.id, label: x.technician.name }))}
            receivers={staff.filter((s) => s.role === "OWNER" || s.role === "MANAGER").map((s) => ({ id: s.id, label: `${s.name} (${s.role})` }))}
            awaitingByTech={awaitingByTech}
          />
        </Card>
      </div>
      <Card className="mt-4">
        <CardTitle>{t("settle.history")}</CardTitle>
        {history.length === 0 ? <EmptyState>{t("common.noData")}</EmptyState> : (
          <Table>
            <thead><tr><Th>{t("common.date")}</Th><Th>{t("settle.technician")}</Th><Th>{t("pay.amount")}</Th><Th>{t("settle.receivedBy")}</Th><Th>{t("pay.notes")}</Th></tr></thead>
            <tbody>{history.map((s) => <tr key={s.id}><Td>{formatDateTime(s.settledAt)}</Td><Td>{s.technician.name}</Td><Td>{formatINR(s.amountPaise)}</Td><Td>{s.receivedBy.name}</Td><Td>{s.notes || "—"}</Td></tr>)}</tbody>
          </Table>
        )}
      </Card>
    </>
  );
}
