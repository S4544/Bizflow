import Link from "next/link";
import { getContext } from "@/server/context";
import { invoiceInventoryService } from "@/server/services/invoice-inventory.service";
import { formatINR } from "@/domain/calculations/money";
import { formatDate } from "@/lib/format";
import {
  BUSINESS_CATEGORIES,
  BUSINESS_CATEGORY_LABELS,
  type BusinessCategory,
} from "@/domain/models/constants";
import {
  Badge,
  Card,
  CardTitle,
  EmptyState,
  PageHeader,
  StatCard,
  Table,
  Td,
  Th,
} from "@/components/ui/card";
import { LinkButton } from "@/components/ui/button";

type SP = Promise<{ q?: string; source?: string; status?: string; page?: string }>;

const SOURCE_OPTIONS = [
  { value: "", label: "All Invoice Sources (6 Suites)" },
  { value: "WORK_ORDER", label: "Service Jobs & Work Orders" },
  { value: "RETAIL_POS", label: "Retail & Wholesale POS Sales" },
  { value: "SALON_POS", label: "Salon Appointment Bills" },
  { value: "COACHING_FEE", label: "Coaching Fee Installments" },
  { value: "AGENCY_INVOICE", label: "Agency Client GST Invoices" },
];

export default async function InvoicesPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const ctx = await getContext();
  const currentPage = Math.max(1, Number(sp.page) || 1);
  const data = await invoiceInventoryService.listInvoices(ctx, {
    q: sp.q,
    source: sp.source,
    status: sp.status,
    page: currentPage,
    pageSize: 20,
  });

  const qs = (over: Record<string, string>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({
      q: sp.q ?? "",
      source: sp.source ?? "",
      status: sp.status ?? "",
      ...over,
    })) {
      if (v) p.set(k, v);
    }
    return `?${p.toString()}`;
  };

  const activeCat = ((BUSINESS_CATEGORIES as readonly string[]).includes(
    data.organization.businessCategory,
  )
    ? data.organization.businessCategory
    : "REPAIR") as BusinessCategory;

  const primaryBillHref =
    activeCat === "RETAIL"
      ? "/verticals/retail"
      : activeCat === "SALON"
        ? "/verticals/salon"
        : activeCat === "COACHING"
          ? "/verticals/coaching"
          : activeCat === "AGENCY"
            ? "/verticals/agency"
            : "/work-orders/new";

  const primaryBillLabel =
    activeCat === "RETAIL"
      ? "+ New GST POS Invoice"
      : activeCat === "SALON"
        ? "+ New Salon POS Bill"
        : activeCat === "COACHING"
          ? "+ Collect Fee Installment"
          : activeCat === "AGENCY"
            ? "+ New Client GST Invoice"
            : "+ New Job & Service Bill";

  return (
    <>
      <PageHeader
        title="Invoices & Billing Ledger"
        subtitle={`Unified tax invoices, job bills, POS receipts, and fee installments for ${data.organization.name} (${BUSINESS_CATEGORY_LABELS[activeCat]})`}
        actions={
          <>
            <LinkButton href="/money-guard/ledger" variant="secondary">
              Payment Audit Ledger
            </LinkButton>
            <LinkButton href={primaryBillHref}>{primaryBillLabel}</LinkButton>
          </>
        }
      />

      {/* Real Database Summary KPIs */}
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard label="Total Invoices / Bills" value={data.summary.totalInvoices} />
        <StatCard
          label="Total Billed Amount"
          value={formatINR(data.summary.totalBilledPaise)}
        />
        <StatCard
          label="Collected Amount"
          value={formatINR(data.summary.totalCollectedPaise)}
          tone="good"
        />
        <StatCard
          label="Outstanding Receivables"
          value={formatINR(data.summary.totalOutstandingPaise)}
          tone={data.summary.totalOutstandingPaise > 0 ? "warn" : "default"}
        />
        <StatCard
          label="Recorded GST / Tax"
          value={formatINR(data.summary.totalTaxPaise)}
          hint={`${data.summary.paidCount} paid · ${data.summary.unpaidOrPartialCount} open`}
        />
      </div>

      {/* Search & Filter Bar */}
      <Card className="mb-4">
        <form className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4" role="search">
          <input
            name="q"
            defaultValue={sp.q ?? ""}
            placeholder="Search invoice #, ticket #, customer, phone..."
            aria-label="Search invoices"
            className="min-h-10 rounded-md border border-[#CFCBC0] bg-white px-3 text-sm text-[#141413]"
          />
          <select
            name="source"
            defaultValue={sp.source ?? ""}
            aria-label="Filter by invoice source"
            className="min-h-10 rounded-md border border-[#CFCBC0] bg-white px-3 text-sm text-[#141413]"
          >
            {SOURCE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <select
            name="status"
            defaultValue={sp.status ?? ""}
            aria-label="Filter by payment status"
            className="min-h-10 rounded-md border border-[#CFCBC0] bg-white px-3 text-sm text-[#141413]"
          >
            <option value="">All Payment Statuses</option>
            <option value="PAID">Paid in Full</option>
            <option value="PARTIAL">Partially Paid</option>
            <option value="UNPAID">Unpaid / Pending</option>
          </select>
          <div className="flex gap-2">
            <button
              type="submit"
              className="min-h-10 flex-1 cursor-pointer rounded-md bg-[#1B4332] px-4 text-sm font-semibold text-white hover:bg-[#143325]"
            >
              Filter Invoices
            </button>
            {(sp.q || sp.source || sp.status) && (
              <Link
                href="/invoices"
                className="inline-flex min-h-10 items-center rounded-md border border-[#CFCBC0] bg-white px-3 text-xs font-medium text-[#3D3C38] hover:bg-[#F3F1EC]"
              >
                Reset
              </Link>
            )}
          </div>
        </form>
      </Card>

      {/* Invoices Table */}
      <Card>
        <CardTitle>All Invoices, POS Bills &amp; Service Receipts</CardTitle>
        {data.invoices.length === 0 ? (
          <EmptyState>
            No invoices or billable orders match your filters. Create a work order, POS sale, or client invoice to get started.
          </EmptyState>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Invoice / Ticket #</Th>
                <Th>Source Suite</Th>
                <Th>Customer / Client</Th>
                <Th>Description</Th>
                <Th>Issued / Due</Th>
                <Th>Total</Th>
                <Th>Paid</Th>
                <Th>Balance</Th>
                <Th>Status</Th>
                <Th>Actions</Th>
              </tr>
            </thead>
            <tbody>
              {data.invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-[#FAF8F5]">
                  <Td>
                    <Link
                      href={inv.detailHref}
                      className="font-mono font-semibold text-[#1B4332] hover:underline"
                    >
                      {inv.invoiceNumber}
                    </Link>
                  </Td>
                  <Td>
                    <Badge tone="gray">{inv.sourceLabel}</Badge>
                  </Td>
                  <Td>
                    <p className="font-medium text-[#141413]">{inv.partyName}</p>
                    <p className="text-xs text-[#6E6C65]">{inv.partyPhone}</p>
                  </Td>
                  <Td>
                    <span className="line-clamp-1 max-w-xs text-xs text-[#3D3C38]">
                      {inv.title}
                    </span>
                  </Td>
                  <Td>{formatDate(inv.issuedAt)}</Td>
                  <Td className="font-mono font-medium tabular-nums">
                    {formatINR(inv.totalPaise)}
                  </Td>
                  <Td className="font-mono text-[#15803D] tabular-nums">
                    {formatINR(inv.paidPaise)}
                  </Td>
                  <Td className="font-mono font-semibold tabular-nums">
                    {inv.balancePaise > 0 ? (
                      <span className="text-[#B45309]">{formatINR(inv.balancePaise)}</span>
                    ) : (
                      formatINR(0)
                    )}
                  </Td>
                  <Td>
                    <Badge
                      tone={
                        inv.status === "PAID"
                          ? "green"
                          : inv.status === "PARTIAL"
                            ? "amber"
                            : "red"
                      }
                    >
                      {inv.status}
                    </Badge>
                  </Td>
                  <Td>
                    <div className="flex items-center gap-2 text-xs">
                      <Link
                        href={inv.detailHref}
                        className="font-semibold text-[#1B4332] hover:underline"
                      >
                        Open
                      </Link>
                      {inv.printHref && (
                        <Link
                          href={inv.printHref}
                          className="rounded border border-[#E6E4DD] bg-[#FAF8F5] px-2 py-0.5 font-medium text-[#3D3C38] hover:border-[#1B4332]"
                        >
                          Print Receipt
                        </Link>
                      )}
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        <nav className="mt-4 flex items-center justify-between text-xs text-[#6E6C65]" aria-label="Invoices pagination">
          <span>
            Page {data.page} of {data.pageCount} ({data.total} total)
          </span>
          <div className="flex gap-2">
            {data.page > 1 && (
              <Link
                href={qs({ page: String(data.page - 1) })}
                className="rounded-md border border-[#CFCBC0] bg-white px-3 py-1.5 font-medium text-[#141413] hover:bg-[#FAF8F5]"
              >
                Previous
              </Link>
            )}
            {data.page < data.pageCount && (
              <Link
                href={qs({ page: String(data.page + 1) })}
                className="rounded-md border border-[#CFCBC0] bg-white px-3 py-1.5 font-medium text-[#141413] hover:bg-[#FAF8F5]"
              >
                Next
              </Link>
            )}
          </div>
        </nav>
      </Card>
    </>
  );
}
