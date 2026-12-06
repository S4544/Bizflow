import Link from "next/link";
import { getContext } from "@/server/context";
import { customerService } from "@/server/services/customer.service";
import { customerRepository } from "@/server/repositories/customer.repository";
import { getServerI18n } from "@/i18n/server";
import { formatINR } from "@/domain/calculations/money";
import { formatDate } from "@/lib/format";
import { Badge, EmptyState, PageHeader, Table, Td, Th } from "@/components/ui/card";
import { LinkButton } from "@/components/ui/button";

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; city?: string; page?: string }>;
}) {
  const { q, city, page } = await searchParams;
  const ctx = await getContext();
  const currentPage = Math.max(1, Number(page) || 1);
  const [res, cities, { t }] = await Promise.all([
    customerService.listPaginated(ctx, { q, city, page: currentPage, pageSize: 20 }),
    customerRepository.distinctCities(ctx.organizationId),
    getServerI18n(),
  ]);

  const qs = (over: Record<string, string>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ q: q ?? "", city: city ?? "", ...over })) {
      if (v) p.set(k, v);
    }
    return `?${p.toString()}`;
  };

  return (
    <>
      <PageHeader title={t("nav.customers")} actions={<LinkButton href="/customers/new">{t("customer.new")}</LinkButton>} />
      <form className="mb-4 flex flex-col gap-2 sm:flex-row" role="search">
        <input name="q" defaultValue={q} placeholder={t("customer.searchPlaceholder")} aria-label={t("common.search")} className="min-h-10 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm" />
        <select name="city" defaultValue={city ?? ""} aria-label={t("customer.city")} className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm">
          <option value="">{t("customer.allCities")}</option>
          {cities.map((c) => <option key={c.city} value={c.city}>{c.city}</option>)}
        </select>
        <button className="min-h-10 rounded-lg bg-brand-600 px-4 text-sm font-medium text-white hover:bg-brand-700">{t("common.search")}</button>
      </form>
      {res.rows.length === 0 ? <EmptyState>{t("customer.empty")}</EmptyState> : (
        <Table>
          <thead><tr><Th>{t("customer.fullName")}</Th><Th>{t("customer.phone")}</Th><Th>{t("customer.city")}</Th><Th>{t("customer.jobs")}</Th><Th>{t("customer.outstanding")}</Th><Th>{t("customer.created")}</Th></tr></thead>
          <tbody>
            {res.rows.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50">
                <Td><Link className="font-medium text-brand-700 hover:underline" href={`/customers/${c.id}`}>{c.fullName}</Link></Td>
                <Td>{c.phone}</Td>
                <Td>{c.city || "—"}</Td>
                <Td>{c.jobCount}</Td>
                <Td>{c.outstandingPaise > 0 ? <Badge tone="amber">{formatINR(c.outstandingPaise)}</Badge> : formatINR(0)}</Td>
                <Td>{formatDate(c.createdAt)}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <nav className="mt-4 flex items-center justify-between text-sm" aria-label="Pagination">
        <span className="text-slate-500">
          {t("common.pageOf", { page: res.page, total: res.pageCount, count: res.total })}
        </span>
        <div className="flex gap-2">
          {res.page > 1 && (
            <Link
              className="rounded-lg border border-slate-300 bg-white px-3 py-2"
              href={qs({ page: String(res.page - 1) })}
            >
              {t("common.prev")}
            </Link>
          )}
          {res.page < res.pageCount && (
            <Link
              className="rounded-lg border border-slate-300 bg-white px-3 py-2"
              href={qs({ page: String(res.page + 1) })}
            >
              {t("common.next")}
            </Link>
          )}
        </div>
      </nav>
    </>
  );
}
