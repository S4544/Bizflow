import Link from "next/link";
import { getContext } from "@/server/context";
import { workOrderService } from "@/server/services/work-order.service";
import { staffService } from "@/server/services/staff-settings.service";
import { getServerI18n } from "@/i18n/server";
import { formatINR } from "@/domain/calculations/money";
import { TEMPLATES, statusLabel } from "@/templates";
import { formatDate } from "@/lib/format";
import { Badge, EmptyState, PageHeader, Table, Td, Th } from "@/components/ui/card";
import { LinkButton } from "@/components/ui/button";

type SP = Promise<{ q?: string; status?: string; template?: string; technicianId?: string; sort?: string; dir?: string; page?: string }>;
const SORTS = ["createdAt", "ticketNumber", "status", "agreedAmountPaise", "expectedCompletionAt"] as const;

export default async function WorkOrdersPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const ctx = await getContext();
  const sort = SORTS.find((s) => s === sp.sort) ?? "createdAt";
  const dir = sp.dir === "asc" ? "asc" : "desc";
  const [res, techs, { t }] = await Promise.all([
    workOrderService.list(ctx, { q: sp.q, status: sp.status, template: sp.template, technicianId: sp.technicianId, sort, dir, page: Number(sp.page) || 1 }),
    staffService.listTechnicians(ctx),
    getServerI18n(),
  ]);

  const allStatuses = new Map<string, string>();
  for (const tp of Object.values(TEMPLATES)) for (const s of tp.statuses) allStatuses.set(s.id, s.label);

  const qs = (over: Record<string, string>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...sp, ...over })) if (v) p.set(k, v);
    return `?${p.toString()}`;
  };
  const sortLink = (key: string, label: string) => (
    <Link href={qs({ sort: key, dir: sort === key && dir === "desc" ? "asc" : "desc", page: "1" })} className="hover:underline">
      {label}{sort === key ? (dir === "asc" ? " ▲" : " ▼") : ""}
    </Link>
  );

  return (
    <>
      <PageHeader title={t("nav.workOrders")} actions={<LinkButton href="/work-orders/new">{t("wo.new")}</LinkButton>} />
      <form className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-5" role="search">
        <input name="q" defaultValue={sp.q} placeholder={t("wo.searchPlaceholder")} aria-label={t("common.search")} className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm lg:col-span-2" />
        <select name="status" defaultValue={sp.status ?? ""} aria-label={t("wo.status")} className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm">
          <option value="">{t("wo.allStatuses")}</option>
          {[...allStatuses.entries()].map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
        <select name="technicianId" defaultValue={sp.technicianId ?? ""} aria-label={t("wo.technician")} className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm">
          <option value="">{t("wo.allTechnicians")}</option>
          {techs.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <button className="min-h-10 rounded-lg bg-brand-600 px-4 text-sm font-medium text-white hover:bg-brand-700">{t("common.filter")}</button>
      </form>

      {res.rows.length === 0 ? <EmptyState>{t("wo.empty")}</EmptyState> : (
        <Table>
          <thead>
            <tr>
              <Th>{sortLink("ticketNumber", t("wo.ticket"))}</Th><Th>{t("wo.title")}</Th><Th>{t("wo.customer")}</Th><Th>{t("wo.technician")}</Th>
              <Th>{sortLink("status", t("wo.status"))}</Th><Th>{sortLink("agreedAmountPaise", t("wo.agreed"))}</Th><Th>{t("wo.outstanding")}</Th>
              <Th>{sortLink("expectedCompletionAt", t("wo.expected"))}</Th>
            </tr>
          </thead>
          <tbody>
            {res.rows.map((w) => (
              <tr key={w.id} className="hover:bg-slate-50">
                <Td><Link className="font-medium text-brand-700 hover:underline" href={`/work-orders/${w.id}`}>{w.ticketNumber}</Link></Td>
                <Td>{w.title}</Td>
                <Td>{w.customer.fullName}</Td>
                <Td>{w.technician?.name ?? "—"}</Td>
                <Td><Badge tone="blue">{statusLabel(w.template, w.status)}</Badge></Td>
                <Td>{formatINR(w.agreedAmountPaise)}</Td>
                <Td>{w.outstandingPaise > 0 ? <Badge tone="amber">{formatINR(w.outstandingPaise)}</Badge> : w.outstandingPaise < 0 ? <Badge tone="red">{t("wo.overpaid")}</Badge> : formatINR(0)}</Td>
                <Td>{formatDate(w.expectedCompletionAt)}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}

      <nav className="mt-4 flex items-center justify-between text-sm" aria-label="Pagination">
        <span className="text-slate-500">{t("common.pageOf", { page: res.page, total: res.pageCount, count: res.total })}</span>
        <div className="flex gap-2">
          {res.page > 1 && <Link className="rounded-lg border border-slate-300 bg-white px-3 py-2" href={qs({ page: String(res.page - 1) })}>{t("common.prev")}</Link>}
          {res.page < res.pageCount && <Link className="rounded-lg border border-slate-300 bg-white px-3 py-2" href={qs({ page: String(res.page + 1) })}>{t("common.next")}</Link>}
        </div>
      </nav>
    </>
  );
}
