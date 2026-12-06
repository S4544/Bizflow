import Link from "next/link";
import { notFound } from "next/navigation";
import { getContext } from "@/server/context";
import { customerService } from "@/server/services/customer.service";
import { getServerI18n } from "@/i18n/server";
import { formatINR } from "@/domain/calculations/money";
import { statusLabel } from "@/templates";
import { formatDate, formatDateTime } from "@/lib/format";
import { Badge, Card, CardTitle, EmptyState, PageHeader, Table, Td, Th } from "@/components/ui/card";
import { LinkButton } from "@/components/ui/button";

export default async function CustomerProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await getContext();
  const [c, { t }] = await Promise.all([customerService.getProfile(ctx, id), getServerI18n()]);
  if (!c) notFound();

  return (
    <>
      <PageHeader
        title={c.fullName}
        subtitle={`${c.phone}${c.email ? " · " + c.email : ""}`}
        actions={<><LinkButton variant="secondary" href={`/customers/${c.id}/edit`}>{t("common.edit")}</LinkButton><LinkButton href={`/work-orders/new?customerId=${c.id}`}>{t("wo.new")}</LinkButton></>}
      />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardTitle>{t("customer.details")}</CardTitle>
          <dl className="space-y-2 text-sm">
            <div><dt className="text-xs text-slate-500">{t("customer.address")}</dt><dd>{[c.address, c.city, c.state].filter(Boolean).join(", ") || "—"}</dd></div>
            <div><dt className="text-xs text-slate-500">{t("customer.altPhone")}</dt><dd>{c.altPhone || "—"}</dd></div>
            <div><dt className="text-xs text-slate-500">{t("customer.notes")}</dt><dd className="whitespace-pre-wrap">{c.notes || "—"}</dd></div>
            <div><dt className="text-xs text-slate-500">{t("customer.created")}</dt><dd>{formatDate(c.createdAt)}</dd></div>
            <div><dt className="text-xs text-slate-500">{t("customer.outstanding")}</dt><dd className="text-lg font-semibold">{formatINR(c.outstandingPaise)}</dd></div>
          </dl>
        </Card>
        <Card className="lg:col-span-2">
          <CardTitle>{t("customer.assets")}</CardTitle>
          {c.assets.length === 0 ? <EmptyState>{t("common.noData")}</EmptyState> : (
            <ul className="grid gap-2 sm:grid-cols-2 text-sm">
              {c.assets.map((a) => (
                <li key={a.id} className="rounded-lg border border-slate-200 p-3">
                  <p className="font-medium">{[a.brand, a.model].filter(Boolean).join(" ") || a.kind}</p>
                  <p className="text-xs text-slate-500">{a.kind}{a.serialNumber ? ` · ${a.serialNumber}` : ""}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="mt-4">
        <CardTitle>{t("customer.history")}</CardTitle>
        {c.jobs.length === 0 ? <EmptyState>{t("common.noData")}</EmptyState> : (
          <Table>
            <thead><tr><Th>{t("wo.ticket")}</Th><Th>{t("wo.title")}</Th><Th>{t("wo.status")}</Th><Th>{t("wo.agreed")}</Th><Th>{t("wo.outstanding")}</Th></tr></thead>
            <tbody>
              {c.jobs.map((j) => (
                <tr key={j.id}>
                  <Td><Link className="font-medium text-brand-700 hover:underline" href={`/work-orders/${j.id}`}>{j.ticketNumber}</Link></Td>
                  <Td>{j.title}</Td>
                  <Td><Badge tone="blue">{statusLabel(j.template, j.status)}</Badge></Td>
                  <Td>{formatINR(j.agreedAmountPaise)}</Td>
                  <Td>{formatINR(j.outstandingPaise)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      <Card className="mt-4">
        <CardTitle>{t("customer.payments")}</CardTitle>
        {c.payments.length === 0 ? <EmptyState>{t("common.noData")}</EmptyState> : (
          <Table>
            <thead><tr><Th>{t("common.date")}</Th><Th>{t("wo.ticket")}</Th><Th>{t("pay.method")}</Th><Th>{t("pay.amount")}</Th><Th>{t("common.status")}</Th></tr></thead>
            <tbody>
              {c.payments.map((p) => (
                <tr key={p.id} className={p.status === "VOIDED" ? "text-slate-400 line-through" : ""}>
                  <Td>{formatDateTime(p.paidAt)}</Td>
                  <Td>{p.workOrder.ticketNumber}</Td>
                  <Td>{t(`method.${p.method}`)}</Td>
                  <Td>{p.kind === "REFUND" ? "-" : ""}{formatINR(p.amountPaise)}</Td>
                  <Td>{p.status === "VOIDED" ? t("pay.voided") : t("pay.recorded")}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </>
  );
}
