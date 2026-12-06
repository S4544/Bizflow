import Link from "next/link";
import { notFound } from "next/navigation";
import { getContext } from "@/server/context";
import { hasPermission } from "@/server/auth/permissions";
import { db } from "@/server/db/client";
import { workOrderService } from "@/server/services/work-order.service";
import { getServerI18n } from "@/i18n/server";
import { formatINR } from "@/domain/calculations/money";
import { statusLabel } from "@/templates";
import { formatDate, formatDateTime } from "@/lib/format";
import { Badge, Card, CardTitle, EmptyState, PageHeader, StatCard, Table, Td, Th } from "@/components/ui/card";
import { LinkButton } from "@/components/ui/button";
import { AcknowledgeButton, ApprovalButtons, EvidenceForm, NoteForm, StatusChanger } from "@/features/work-orders/panels";
import { CostForm, PaymentForm, VoidPaymentButton } from "@/features/money-guard/money-forms";
import { WorkOrderDetailAiPanel } from "@/features/ai/ai-panels";

export default async function WorkOrderDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await getContext();
  const [w, techs, { t }] = await Promise.all([
    workOrderService.get(ctx, id),
    db.staffMember.findMany({ where: { organizationId: ctx.organizationId, active: true }, orderBy: { name: "asc" } }),
    getServerI18n(),
  ]);
  if (!w) notFound();
  const techOptions = techs.map((s) => ({ id: s.id, label: s.name }));
  const pendingApproval = w.approvals.find((a) => a.status === "PENDING");
  const overpaid = w.outstandingPaise < 0;
  const canVoidPayment = hasPermission(ctx.role, "money:void_payment");
  const canAddCost = hasPermission(ctx.role, "money:add_cost");
  const canAckCustomer = hasPermission(ctx.role, "work_order:ack");

  return (
    <>
      <PageHeader
        title={`${w.ticketNumber} · ${w.title}`}
        subtitle={`${w.customer.fullName} · ${statusLabel(w.template, w.status)}`}
        actions={
          <>
            <LinkButton href={`/work-orders/${w.id}/passport`} variant="secondary">{t("passport.title")}</LinkButton>
            <LinkButton href={`/work-orders/${w.id}/receipt`} variant="secondary">{t("wo.receipt")}</LinkButton>
            <LinkButton href={`/work-orders/${w.id}/edit`} variant="secondary">{t("common.edit")}</LinkButton>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5" data-testid="wo-money">
        <StatCard label={t("wo.agreed")} value={formatINR(w.agreedAmountPaise)} />
        <StatCard label={t("wo.collected")} value={formatINR(w.collectedPaise)} tone="good" />
        <StatCard label={t("wo.outstanding")} value={formatINR(w.outstandingPaise)} tone={w.outstandingPaise > 0 ? "warn" : overpaid ? "bad" : "default"} hint={overpaid ? t("wo.overpaidReview") : undefined} />
        <StatCard label={t("wo.costs")} value={formatINR(w.costsPaise)} />
        <StatCard label={t("wo.estProfit")} value={formatINR(w.estimatedProfitPaise)} hint={t("dash.profitHint")} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardTitle>{t("wo.details")}</CardTitle>
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <Item label={t("wo.customer")}><Link className="text-brand-700 hover:underline" href={`/customers/${w.customerId}`}>{w.customer.fullName}</Link> · {w.customer.phone}</Item>
            <Item label={t("wo.technician")}>{w.technician?.name ?? t("wo.unassigned")}</Item>
            <Item label={t("wo.template")}>{w.template} · {t(`mode.${w.workMode}`)}</Item>
            <Item label={t("wo.priority")}>{t(`priority.${w.priority}`)}</Item>
            <Item label={t("wo.asset")}>{w.asset ? [w.asset.brand, w.asset.model, w.asset.serialNumber].filter(Boolean).join(" ") || w.asset.kind : "—"}</Item>
            <Item label={t("wo.site")}>{w.site?.address ?? "—"}</Item>
            <Item label={t("wo.scheduled")}>{formatDate(w.scheduledAt)}</Item>
            <Item label={t("wo.expected")}>{formatDate(w.expectedCompletionAt)}</Item>
            <Item label={t("wo.completedAt")}>{formatDate(w.completedAt)}</Item>
            <Item label={t("wo.warranty")}>{formatDate(w.warrantyUntil)}</Item>
            <div className="sm:col-span-2"><Item label={t("wo.reportedIssue")}><span className="whitespace-pre-wrap">{w.reportedIssue || "—"}</span></Item></div>
            <div className="sm:col-span-2"><Item label={t("wo.diagnosis")}><span className="whitespace-pre-wrap">{w.diagnosis || "—"}</span></Item></div>
            <div className="sm:col-span-2"><Item label={t("wo.workPerformed")}><span className="whitespace-pre-wrap">{w.workPerformed || "—"}</span></Item></div>
            <div className="sm:col-span-2"><Item label={t("wo.partsUsed")}><span className="whitespace-pre-wrap">{w.partsUsed || "—"}</span></Item></div>
          </dl>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardTitle>{t("wo.workflow")}</CardTitle>
            <StatusChanger workOrderId={w.id} template={w.template} current={w.status} />
            {pendingApproval && <div className="mt-4 border-t border-slate-200 pt-4"><ApprovalButtons workOrderId={w.id} /></div>}
            {canAckCustomer && <div className="mt-4 border-t border-slate-200 pt-4"><AcknowledgeButton workOrderId={w.id} /></div>}
          </Card>
        </div>
      </div>

      <WorkOrderDetailAiPanel
        workOrderId={w.id}
        canDraftQuotation={hasPermission(ctx.role, "work_order:write")}
      />

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardTitle>{t("pay.ledger")}</CardTitle>
          {w.payments.length === 0 ? <EmptyState>{t("pay.none")}</EmptyState> : (
            <Table>
              <thead><tr><Th>{t("common.date")}</Th><Th>{t("pay.method")}</Th><Th>{t("pay.amount")}</Th><Th>{t("common.status")}</Th><Th /></tr></thead>
              <tbody>
                {w.payments.map((p) => (
                  <tr key={p.id} className={p.status === "VOIDED" ? "text-slate-400" : ""}>
                    <Td>{formatDateTime(p.paidAt)}</Td>
                    <Td>{t(`method.${p.method}`)}{p.kind === "REFUND" ? ` (${t("pay.refund")})` : ""}</Td>
                    <Td className={p.status === "VOIDED" ? "line-through" : ""}>{p.kind === "REFUND" ? "-" : ""}{formatINR(p.amountPaise)}</Td>
                    <Td>{p.status === "VOIDED" ? <span title={p.voidReason}><Badge tone="red">{t("pay.voided")}</Badge></span> : <Badge tone="green">{t("pay.recorded")}</Badge>}</Td>
                    <Td>{p.status !== "VOIDED" && canVoidPayment && <VoidPaymentButton paymentId={p.id} />}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
          <div className="mt-4 border-t border-slate-200 pt-4"><PaymentForm workOrderId={w.id} technicians={techOptions} defaultTechnicianId={w.technicianId ?? undefined} /></div>
        </Card>

        <Card>
          <CardTitle>{t("cost.title")}</CardTitle>
          {w.jobCosts.length === 0 ? <EmptyState>{t("cost.none")}</EmptyState> : (
            <Table>
              <thead><tr><Th>{t("cost.category")}</Th><Th>{t("cost.description")}</Th><Th>{t("pay.amount")}</Th></tr></thead>
              <tbody>
                {w.jobCosts.map((c) => (
                  <tr key={c.id}><Td>{t(`cost.${c.category}`)}</Td><Td>{c.description || "—"}{c.paidInCash ? ` (${t("cost.cashTag")})` : ""}</Td><Td>{formatINR(c.amountPaise)}</Td></tr>
                ))}
              </tbody>
            </Table>
          )}
          {canAddCost && <div className="mt-4 border-t border-slate-200 pt-4"><CostForm workOrderId={w.id} technicians={techOptions} defaultTechnicianId={w.technicianId ?? undefined} /></div>}
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardTitle>{t("evidence.title")}</CardTitle>
          {w.evidence.length === 0 ? <EmptyState>{t("evidence.none")}</EmptyState> : (
            <ul className="divide-y divide-slate-100 text-sm">
              {w.evidence.map((e) => (
                <li key={e.id} className="py-2">
                  <Badge tone="blue">{t(`evidence.${e.type}`)}</Badge>{" "}
                  {e.filePath ? <a className="text-brand-700 underline" href={`/api/evidence/${e.id}`} target="_blank" rel="noreferrer">{e.fileName}</a> : null}
                  {e.note && <span className="ml-1">{e.note}</span>}
                  {e.latitude !== null && e.longitude !== null && <span className="ml-1 text-slate-500">({e.latitude}, {e.longitude})</span>}
                  <p className="text-xs text-slate-500">{e.createdBy} · {formatDateTime(e.createdAt)}</p>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4 border-t border-slate-200 pt-4"><EvidenceForm workOrderId={w.id} /></div>
        </Card>

        <Card>
          <CardTitle action={<Link href={`/work-orders/${w.id}/passport`} className="text-xs text-brand-700 underline">{t("passport.openFull")}</Link>}>{t("passport.title")}</CardTitle>
          <NoteForm workOrderId={w.id} />
          <ol className="mt-3 space-y-2 text-sm">
            {[...w.events].reverse().slice(0, 6).map((e) => (
              <li key={e.id}><span className="text-xs text-slate-500">{formatDateTime(e.createdAt)}</span><br />{e.description}</li>
            ))}
          </ol>
        </Card>
      </div>
    </>
  );
}

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><dt className="text-xs text-slate-500">{label}</dt><dd>{children}</dd></div>;
}
