import Link from "next/link";
import { getContext } from "@/server/context";
import { hasPermission } from "@/server/auth/permissions";
import { dashboardService } from "@/server/services/dashboard.service";
import { getServerI18n } from "@/i18n/server";
import { resolveRange } from "@/lib/date-range";
import { formatINR } from "@/domain/calculations/money";
import { formatDate, formatDateTime } from "@/lib/format";
import { Badge, Card, CardTitle, EmptyState, PageHeader, StatCard } from "@/components/ui/card";
import { LinkButton } from "@/components/ui/button";
import { DateRangeFilter } from "@/features/dashboard/date-range-filter";
import { StatusChart } from "@/features/dashboard/status-chart";
import { RevenueAnalyticsChart } from "@/features/dashboard/revenue-chart";
import { BUSINESS_CATEGORIES, BUSINESS_CATEGORY_LABELS, type BusinessCategory } from "@/domain/models/constants";

const VERTICAL_SLUGS: Record<BusinessCategory, string> = {
  REPAIR: "/verticals/repair",
  HOME_SERVICES: "/verticals/home-services",
  SALON: "/verticals/salon",
  COACHING: "/verticals/coaching",
  RETAIL: "/verticals/retail",
  AGENCY: "/verticals/agency",
};

const QUICK_ACTIONS_BY_CATEGORY: Record<
  BusinessCategory,
  Array<{ label: string; href: string; primary?: boolean }>
> = {
  REPAIR: [
    { label: "+ New Repair Ticket", href: "/work-orders/new", primary: true },
    { label: "+ New Customer", href: "/customers/new" },
    { label: "Spare Parts & Stock", href: "/inventory" },
    { label: "Invoices & Receipts", href: "/invoices" },
    { label: "AI WhatsApp Intake", href: "/voice-desk" },
    { label: "Cash Settlements", href: "/money-guard/settlements" },
  ],
  HOME_SERVICES: [
    { label: "+ New Field Service Job", href: "/work-orders/new", primary: true },
    { label: "Dispatch & AMC Suite", href: "/verticals/home-services" },
    { label: "+ New Customer", href: "/customers/new" },
    { label: "Invoices & Receipts", href: "/invoices" },
    { label: "Spare Parts & Filters", href: "/inventory" },
    { label: "Tech Cash Handover", href: "/money-guard/settlements" },
  ],
  SALON: [
    { label: "+ Book Appointment / POS", href: "/verticals/salon", primary: true },
    { label: "+ New Client Profile", href: "/customers/new" },
    { label: "Salon Bills & Invoices", href: "/invoices" },
    { label: "Product Inventory", href: "/inventory" },
    { label: "Stylist & Team Roster", href: "/staff" },
    { label: "MoneyGuard Ledger", href: "/money-guard/ledger" },
  ],
  COACHING: [
    { label: "+ Admit Student / Batch", href: "/verticals/coaching", primary: true },
    { label: "Fee Installment Invoices", href: "/invoices" },
    { label: "MoneyGuard Fee Ledger", href: "/money-guard/ledger" },
    { label: "Faculty & Staff Roster", href: "/staff" },
    { label: "AI Enquiry Intake", href: "/voice-desk" },
    { label: "Financial Reports", href: "/reports" },
  ],
  RETAIL: [
    { label: "+ New GST POS Sale", href: "/verticals/retail", primary: true },
    { label: "SKU Inventory & Stock", href: "/inventory" },
    { label: "POS Tax Invoices", href: "/invoices" },
    { label: "+ New Customer", href: "/customers/new" },
    { label: "MoneyGuard Ledger", href: "/money-guard/ledger" },
    { label: "Sales & Profit Reports", href: "/reports" },
  ],
  AGENCY: [
    { label: "+ New Project / Time Log", href: "/verticals/agency", primary: true },
    { label: "Client GST Invoices", href: "/invoices" },
    { label: "+ New Client Contact", href: "/customers/new" },
    { label: "+ Create Work Order", href: "/work-orders/new" },
    { label: "Team & Consultants", href: "/staff" },
    { label: "Profitability Reports", href: "/reports" },
  ],
};

type SP = Promise<{ range?: string; from?: string; to?: string }>;

export default async function DashboardPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const range = resolveRange(sp.range, sp.from, sp.to);
  const ctx = await getContext();
  const [d, { t }] = await Promise.all([dashboardService.get(ctx, range), getServerI18n()]);
  const c = d.cards;
  const rangeLabel = t(`range.${range.key}`);
  const canViewProfit = hasPermission(ctx.role, "reports:view");
  const activeCat = ((BUSINESS_CATEGORIES as readonly string[]).includes(d.organization.businessCategory)
    ? d.organization.businessCategory
    : "REPAIR") as BusinessCategory;
  const activeVerticalHref = VERTICAL_SLUGS[activeCat];

  return (
    <>
      <PageHeader
        title={t("nav.dashboard")}
        subtitle={t("dashboard.tagline")}
        actions={
          <>
            <DateRangeFilter current={range.key} from={sp.from} to={sp.to} />
            <LinkButton href={activeVerticalHref} variant="secondary">
              Open {BUSINESS_CATEGORY_LABELS[activeCat]} Suite
            </LinkButton>
            <LinkButton href="/work-orders/new">+ {t("wo.new")}</LinkButton>
          </>
        }
      />

      <Card className="mb-4 border-[#1A3F2B]/15 bg-gradient-to-r from-[#1A3F2B]/[0.04] via-[#FAF8F4] to-[#FFFFFF]">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="green">{BUSINESS_CATEGORY_LABELS[activeCat]}</Badge>
              {d.organization.businessSubtype && (
                <span className="text-xs font-medium text-[#6E6C65]">· {d.organization.businessSubtype}</span>
              )}
            </div>
            <p className="mt-1 text-sm font-medium text-[#141413]">
              Dedicated operational tools, domain ledger, and industry workflows for {d.organization.name}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {BUSINESS_CATEGORIES.map((cat) => {
              const isCurrent = cat === activeCat;
              return (
                <Link
                  key={cat}
                  href={VERTICAL_SLUGS[cat]}
                  className={
                    isCurrent
                      ? "rounded-lg bg-[#1A3F2B] px-3 py-1.5 text-xs font-semibold text-white shadow-sm"
                      : "rounded-lg border border-[#E4E1D9] bg-white px-2.5 py-1.5 text-xs font-medium text-[#3D3C38] hover:border-[#1A3F2B]/40 hover:text-[#1A3F2B]"
                  }
                >
                  {BUSINESS_CATEGORY_LABELS[cat]}
                </Link>
              );
            })}
          </div>
        </div>
      </Card>

      {/* Category-Aware Quick Action Toolbar */}
      <Card className="mb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6E6C65]">
            Quick Actions · {BUSINESS_CATEGORY_LABELS[activeCat]}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {QUICK_ACTIONS_BY_CATEGORY[activeCat].map((qa) => (
              <Link
                key={qa.label}
                href={qa.href}
                className={
                  qa.primary
                    ? "rounded-md bg-[#1B4332] px-3 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-[#143325]"
                    : "rounded-md border border-[#E6E4DD] bg-[#FAF8F5] px-3 py-1.5 text-xs font-medium text-[#141413] hover:border-[#1B4332]/40 hover:bg-white"
                }
              >
                {qa.label}
              </Link>
            ))}
          </div>
        </div>
      </Card>

      <section aria-label="Operational and financial metrics" data-testid="dashboard-cards" className="space-y-4">
        {/* Core Executive KPI Strip: Revenue, Expenses, Net Profit, Outstanding, Customers, Active Orders */}
        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#6E6C65]">
            Executive Overview ({rangeLabel})
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            <StatCard
              label={`Total Revenue (${rangeLabel})`}
              value={formatINR(c.totalRevenueInRangePaise)}
              tone="good"
              hint={`All-time: ${formatINR(c.totalRevenueAllTimePaise)}`}
            />
            <StatCard
              label={`Total Expenses (${rangeLabel})`}
              value={formatINR(c.totalExpensesInRangePaise)}
              tone={c.totalExpensesInRangePaise > 0 ? "warn" : "default"}
              hint={`All-time: ${formatINR(c.totalExpensesAllTimePaise)}`}
            />
            {canViewProfit && (
              <StatCard
                label={`Net Profit (${rangeLabel})`}
                value={formatINR(c.netProfitInRangePaise)}
                tone={c.netProfitInRangePaise >= 0 ? "good" : "bad"}
                hint="Collected revenue minus direct costs & COGS"
              />
            )}
            <StatCard
              label="Outstanding Payments"
              value={formatINR(c.totalOutstandingAllVerticalsPaise)}
              tone={c.totalOutstandingAllVerticalsPaise > 0 ? "warn" : "default"}
              hint="Across work orders, bills & fee accounts"
            />
            <StatCard
              label="Total Customers"
              value={c.totalCustomers}
              hint="Customers, students & agency clients"
            />
            <StatCard
              label="Active Jobs / Orders"
              value={c.activeOrdersAllVerticals}
              hint={`${c.activeJobs} work orders · ${c.overdue} overdue`}
            />
          </div>
        </div>

        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#6E6C65]">
            Operational Pulse
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <StatCard label={t("dash.activeJobs")} value={c.activeJobs} />
            <StatCard label={`${t("dash.completed")} (${rangeLabel})`} value={c.completedInRange} tone="good" />
            <StatCard label={t("dash.overdue")} value={c.overdue} tone={c.overdue ? "bad" : "default"} />
          </div>
        </div>

        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#6E6C65]">
            Financial Accountability · MoneyGuard
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <StatCard label={`${t("dash.cash")} (${rangeLabel})`} value={formatINR(c.cashCollectedPaise)} />
            <StatCard label={`${t("dash.upi")} (${rangeLabel})`} value={formatINR(c.upiCollectedPaise)} />
            <StatCard
              label={t("dash.pending")}
              value={formatINR(c.pendingBalancesPaise)}
              tone={c.pendingBalancesPaise ? "warn" : "default"}
              hint={t("dash.pendingHint")}
            />
            <StatCard
              label={t("dash.cashAwaiting")}
              value={formatINR(c.cashAwaitingHandoverPaise)}
              tone={c.cashAwaitingHandoverPaise ? "warn" : "default"}
            />
            {canViewProfit && (
              <StatCard
                label={`${t("dash.profit")} (${rangeLabel})`}
                value={formatINR(c.estimatedProfitPaise)}
                hint={t("dash.profitHint")}
              />
            )}
          </div>
        </div>
      </section>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardTitle
            action={
              <Link className="text-xs font-medium text-brand-700 hover:underline" href="/reports">
                Full Financial Reports →
              </Link>
            }
          >
            Revenue vs. Expenses Analytics (Last 7 Days)
          </CardTitle>
          <RevenueAnalyticsChart data={d.revenueAnalytics} />
        </Card>

        <Card>
          <CardTitle
            action={
              <Link className="text-xs font-medium text-brand-700 hover:underline" href="/early-warnings">
                {t("common.viewAll")} →
              </Link>
            }
          >
            {t("dash.warnings")}
          </CardTitle>
          <div className="space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-[#3D3C38]">{t("severity.HIGH")}</span>
              <Badge tone="red">{d.alertSummary.high}</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#3D3C38]">{t("severity.MEDIUM")}</span>
              <Badge tone="amber">{d.alertSummary.medium}</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#3D3C38]">{t("severity.LOW")}</span>
              <Badge tone="blue">{d.alertSummary.low}</Badge>
            </div>
            <p className="border-t border-[#F3F1EC] pt-2.5 text-xs text-[#6E6C65]">
              {t("dash.warningsTotal", { n: d.alertSummary.total })}
            </p>
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardTitle
            action={
              <Link className="text-xs font-medium text-brand-700 hover:underline" href="/money-guard/ledger">
                Open Payment Ledger →
              </Link>
            }
          >
            Recent Transactions
          </CardTitle>
          {d.recentTransactions.length === 0 ? (
            <EmptyState>{t("common.noData")}</EmptyState>
          ) : (
            <ul className="divide-y divide-[#F3F1EC] text-sm">
              {d.recentTransactions.map((tx) => (
                <li key={`${tx.source}-${tx.id}`} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={tx.href}
                        className="font-mono text-xs font-semibold text-brand-700 hover:underline"
                      >
                        {tx.reference}
                      </Link>
                      <span className="truncate font-medium text-[#141413]">{tx.partyName}</span>
                      <Badge tone={tx.status === "VOIDED" ? "red" : "green"}>{tx.method}</Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-[#6E6C65]">{formatDateTime(tx.paidAt)}</p>
                  </div>
                  <span
                    className={`shrink-0 font-mono text-sm font-bold tabular-nums ${
                      tx.status === "VOIDED"
                        ? "text-[#9E9B92] line-through"
                        : tx.kind === "REFUND"
                          ? "text-[#991B1B]"
                          : "text-[#15803D]"
                    }`}
                  >
                    {tx.kind === "REFUND" ? "-" : "+"}
                    {formatINR(tx.amountPaise)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardTitle>{t("dash.jobsByStatus")}</CardTitle>
          {d.jobsByStatus.length ? <StatusChart data={d.jobsByStatus} /> : <EmptyState>{t("common.noData")}</EmptyState>}
        </Card>

        <Card className="lg:col-span-2">
          <CardTitle>{t("dash.recentActivity")}</CardTitle>
          {d.recentActivity.length === 0 ? (
            <EmptyState>{t("common.noData")}</EmptyState>
          ) : (
            <ul className="divide-y divide-[#F3F1EC] text-sm">
              {d.recentActivity.map((e) => (
                <li key={e.id} className="py-2.5">
                  <Link
                    href={`/work-orders/${e.workOrderId}/passport`}
                    className="font-semibold text-brand-700 tabular-nums hover:underline"
                  >
                    {e.workOrder.ticketNumber}
                  </Link>
                  <span className="ml-2 text-[#141413]">{e.description}</span>
                  <p className="mt-0.5 text-xs text-[#6E6C65]">
                    {e.actor} · {formatDateTime(e.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardTitle>{t("dash.technicians")}</CardTitle>
          {d.technicians.length === 0 ? (
            <EmptyState>{t("common.noData")}</EmptyState>
          ) : (
            <ul className="divide-y divide-[#F3F1EC] text-sm">
              {d.technicians.map((tech) => (
                <li key={tech.id} className="py-2.5 first:pt-0 last:pb-0">
                  <p className="font-medium text-[#141413]">{tech.name}</p>
                  <p className="mt-0.5 text-xs text-[#6E6C65] tabular-nums">
                    {t("dash.techLine", {
                      active: tech.activeJobs,
                      done: tech.completedInRange,
                      cash: formatINR(Math.max(0, tech.cashAwaitingPaise)),
                    })}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardTitle>{t("dash.warranty")}</CardTitle>
          {d.warrantyExpiring.length === 0 ? (
            <EmptyState>{t("common.noData")}</EmptyState>
          ) : (
            <ul className="space-y-2 text-sm">
              {d.warrantyExpiring.map((w) => (
                <li key={w.id}>
                  <Link className="font-semibold text-brand-700 tabular-nums hover:underline" href={`/work-orders/${w.id}`}>
                    {w.ticketNumber}
                  </Link>{" "}
                  · {w.customerName} · <span className="text-xs text-[#6E6C65]">{formatDate(w.warrantyUntil)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="lg:col-span-2">
          <CardTitle>{t("dash.reminders")}</CardTitle>
          {d.serviceReminders.length === 0 ? (
            <EmptyState>{t("common.noData")}</EmptyState>
          ) : (
            <ul className="space-y-2 text-sm">
              {d.serviceReminders.map((r) => (
                <li key={r.id}>
                  <Link className="font-semibold text-brand-700 hover:underline" href={`/customers/${r.customerId}`}>
                    {r.customerName}
                  </Link>{" "}
                  · <Badge tone="gray">{r.kind}</Badge> ·{" "}
                  <span className="text-xs text-[#6E6C65]">{formatDate(r.nextServiceDue)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
