import Link from "next/link";
import { getContext } from "@/server/context";
import { partnerService } from "@/server/services/partner.service";
import { resolveRange } from "@/lib/date-range";
import { formatINR } from "@/domain/calculations/money";
import { Badge, Card, CardTitle, EmptyState, PageHeader, StatCard, Table, Td, Th } from "@/components/ui/card";
import { LinkButton } from "@/components/ui/button";
import { DateRangeFilter } from "@/features/dashboard/date-range-filter";
import { BusinessInsightsAiPanel } from "@/features/ai/ai-panels";
import { getIndustryConfig } from "@/domain/models/industry-config";

export const dynamic = "force-dynamic";

type SP = Promise<{ range?: string; from?: string; to?: string }>;

export default async function OwnerCommandCentrePage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const range = resolveRange(sp.range, sp.from, sp.to);
  const ctx = await getContext();
  const cc = await partnerService.getOwnerCommandCentre(ctx, range);
  const f = cc.financials;
  const activeIndustry = getIndustryConfig(cc.organization.businessCategory);
  const scopedBreakdown = cc.verticalBreakdown.filter(
    (v) => v.href === activeIndustry.verticalHref,
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="BizFlow Owner Command Centre"
        subtitle={`Executive accounting & multi-branch operational overview for ${cc.organization.name} · Work. Trust. Achieve.`}
        actions={
          <>
            <DateRangeFilter current={range.key} from={sp.from} to={sp.to} />
            <LinkButton href="/partners" variant="secondary">
              Partner &amp; Supplier Ledgers
            </LinkButton>
            <LinkButton href="/billing" variant="secondary">
              Subscription &amp; Quotas
            </LinkButton>
          </>
        }
      />

      {/* Traceable Financial Accounting Strip */}
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#6E6C65]">
          1. Revenue, Cash Flow &amp; Profit Summary (All-Time Business Ledger)
        </p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <StatCard
            label="Earned / Billed Revenue"
            value={formatINR(f.totalEarnedRevenuePaise)}
            hint="Total agreed & invoiced across 6 suites"
          />
          <StatCard
            label="Cash & Digital Collected"
            value={formatINR(f.totalCollectedPaise)}
            tone="good"
            hint="Verified payments & POS receipts"
          />
          <StatCard
            label="Outstanding Receivables"
            value={formatINR(f.totalOutstandingReceivablesPaise)}
            tone={f.totalOutstandingReceivablesPaise > 0 ? "warn" : "default"}
            hint="Unpaid work orders, fees & client bills"
          />
          <StatCard
            label="Direct Job Costs & COGS"
            value={formatINR(f.directCostsAndCogsPaise)}
            hint="Spare parts, retail COGS & project costs"
          />
          <StatCard
            label="Gross Profit"
            value={formatINR(f.grossProfitPaise)}
            tone={f.grossProfitPaise >= 0 ? "good" : "bad"}
            hint="Collected revenue minus direct costs/COGS"
          />
          <StatCard
            label="Operating Profit"
            value={formatINR(f.operatingProfitPaise)}
            tone={f.operatingProfitPaise >= 0 ? "good" : "bad"}
            hint="Gross profit minus stylist & contractor commissions"
          />
        </div>
      </div>

      {/* Payables, Cash Handover & Equity Distribution Strip */}
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#6E6C65]">
          2. Cash Custody, Partner Payables &amp; Co-Owner Profit Distributions
        </p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <StatCard
            label="Technician Cash Awaiting Handover"
            value={formatINR(f.cashAwaitingHandoverPaise)}
            tone={f.cashAwaitingHandoverPaise > 0 ? "warn" : "default"}
            hint="Unsettled field/counter cash"
          />
          <StatCard
            label="Operating Commissions Accrued"
            value={formatINR(f.operatingCommissionsAndPartnerPaise)}
            hint="Stylist & contractor operating payables"
          />
          <StatCard
            label="Net Partner Balance Payable"
            value={formatINR(f.netPartnerPayablePaise)}
            tone={f.netPartnerPayablePaise > 0 ? "warn" : "default"}
            hint="Unsettled contractor/referral dues"
          />
          <StatCard
            label="Owner Profit Distributions"
            value={formatINR(f.ownerProfitDistributionsPaise)}
            hint="Equity drawings (excluded from operating expenses)"
          />
          <StatCard
            label="Retained Surplus After Drawings"
            value={formatINR(f.retainedCashAfterDistributionsPaise)}
            tone={f.retainedCashAfterDistributionsPaise >= 0 ? "good" : "warn"}
            hint="Operating profit minus owner distributions"
          />
        </div>
      </div>

      <BusinessInsightsAiPanel
        rangeKey={
          (["today", "7d", "30d", "90d", "all"] as const).includes(
            range.key as "today" | "7d" | "30d" | "90d" | "all",
          )
            ? (range.key as "today" | "7d" | "30d" | "90d" | "all")
            : "30d"
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Industry Performance Summary */}
        <Card className="lg:col-span-7">
          <CardTitle>{activeIndustry.label} — Performance Breakdown</CardTitle>
          <Table>
            <thead>
              <tr>
                <Th>Workspace Operations</Th>
                <Th>Orders / Accounts</Th>
                <Th>Total Billed / Earned</Th>
                <Th>Drill Down</Th>
              </tr>
            </thead>
            <tbody>
              {scopedBreakdown.map((v) => (
                <tr key={v.category}>
                  <Td className="font-semibold text-[#141413]">{v.category}</Td>
                  <Td className="font-mono tabular-nums">{v.ordersCount}</Td>
                  <Td className="font-mono font-semibold tabular-nums">
                    {formatINR(v.billedPaise)}
                  </Td>
                  <Td>
                    <Link
                      href={v.href}
                      className="text-xs font-semibold text-[#1B4332] hover:underline"
                    >
                      {activeIndustry.hubLabel} →
                    </Link>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>

        {/* Subscription & Quota Status Card */}
        <Card className="lg:col-span-5">
          <div className="flex items-center justify-between">
            <CardTitle>Subscription &amp; Usage Health</CardTitle>
            <Badge tone="green">{cc.subscription.status}</Badge>
          </div>
          <p className="text-sm font-bold text-[#141413]">{cc.subscription.planName}</p>
          <p className="mt-1 text-xs text-[#6E6C65]">{cc.subscription.banner}</p>
          <div className="mt-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between rounded-lg bg-[#FAF8F5] px-3 py-2">
              <span className="font-medium text-[#3D3C38]">Branches</span>
              <span className="font-mono font-bold">
                {cc.subscription.quotas.branches.current} / {cc.subscription.quotas.branches.limit}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-[#FAF8F5] px-3 py-2">
              <span className="font-medium text-[#3D3C38]">Active Staff</span>
              <span className="font-mono font-bold">
                {cc.subscription.quotas.staff.current} / {cc.subscription.quotas.staff.limit}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-[#FAF8F5] px-3 py-2">
              <span className="font-medium text-[#3D3C38]">Monthly Orders / Bills</span>
              <span className="font-mono font-bold">
                {cc.subscription.quotas.monthlyOrders.current} / {cc.subscription.quotas.monthlyOrders.limit}
              </span>
            </div>
          </div>
          <div className="mt-4">
            <Link
              href="/billing"
              className="text-xs font-semibold text-[#1B4332] hover:underline"
            >
              Manage Plan, Quotas &amp; Billing History →
            </Link>
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Branch-Wise Directory & Access */}
        <Card>
          <div className="flex items-center justify-between">
            <CardTitle>Branch-Wise Operations ({cc.branches.length})</CardTitle>
            <Link href="/settings" className="text-xs font-semibold text-[#1B4332] hover:underline">
              + Add Branch →
            </Link>
          </div>
          {cc.branches.length === 0 ? (
            <EmptyState>No branches configured.</EmptyState>
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Code</Th>
                  <Th>Branch Name</Th>
                  <Th>City</Th>
                  <Th>Members</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody>
                {cc.branches.map((b) => (
                  <tr key={b.id}>
                    <Td className="font-mono font-bold text-[#1B4332]">{b.code}</Td>
                    <Td>
                      <span className="font-medium text-[#141413]">{b.name}</span>
                      {b.isMain && (
                        <span className="ml-2 rounded bg-[#E8F0EC] px-1.5 py-0.5 text-[10px] font-bold text-[#1B4332]">
                          MAIN
                        </span>
                      )}
                    </Td>
                    <Td>{b.city || "—"}</Td>
                    <Td>{b.authorizedMembersCount}</Td>
                    <Td>
                      <Badge tone={b.active ? "green" : "gray"}>
                        {b.active ? "ACTIVE" : "INACTIVE"}
                      </Badge>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>

        {/* Staff Performance & Cash Custody */}
        <Card>
          <div className="flex items-center justify-between">
            <CardTitle>Team Workload &amp; Unsettled Cash ({cc.staffPerformance.length})</CardTitle>
            <Link href="/money-guard/settlements" className="text-xs font-semibold text-[#1B4332] hover:underline">
              Settle Technician Cash →
            </Link>
          </div>
          {cc.staffPerformance.length === 0 ? (
            <EmptyState>No technician activity recorded yet.</EmptyState>
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Staff Member</Th>
                  <Th>Active Jobs</Th>
                  <Th>Completed</Th>
                  <Th>Cash Awaiting Handover</Th>
                </tr>
              </thead>
              <tbody>
                {cc.staffPerformance.map((st) => (
                  <tr key={st.id}>
                    <Td className="font-medium text-[#141413]">{st.name}</Td>
                    <Td className="font-mono tabular-nums">{st.activeJobs}</Td>
                    <Td className="font-mono tabular-nums">{st.completedInRange}</Td>
                    <Td className="font-mono font-bold tabular-nums">
                      {st.cashAwaitingPaise > 0 ? (
                        <Badge tone="amber">{formatINR(st.cashAwaitingPaise)}</Badge>
                      ) : (
                        formatINR(0)
                      )}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>
      </div>
    </div>
  );
}
