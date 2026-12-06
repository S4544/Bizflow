"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ShieldAlert, Sparkles } from "lucide-react";
import {
  cancelSubscriptionAction,
  changeSubscriptionPlanAction,
  renewSubscriptionAction,
} from "@/server/actions/subscription";
import { formatINR } from "@/domain/calculations/money";
import type {
  BillingInterval,
  SubscriptionEntitlementEvaluation,
  SubscriptionPlanCode,
  SubscriptionPlanDefinition,
} from "@/domain/calculations/subscription";
import type { StoredBillingInvoice, StoredSubscriptionState } from "@/server/services/subscription.service";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardTitle, EmptyState, StatCard, Table, Td, Th } from "@/components/ui/card";
import { FormMessage } from "@/components/ui/form";

export function BillingClient({
  data,
}: {
  data: {
    organization: { id: string; name: string; businessCategory: string };
    state: StoredSubscriptionState;
    plan: SubscriptionPlanDefinition;
    allPlans: SubscriptionPlanDefinition[];
    evaluation: SubscriptionEntitlementEvaluation;
    gateway: {
      provider: "RAZORPAY";
      connected: boolean;
      webhookReady: boolean;
      modeLabel: string;
      missingEnvVars: string[];
    };
  };
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [interval, setInterval] = useState<BillingInterval>(data.state.interval);
  const [msg, setMsg] = useState<{ error?: string | null; success?: string | null }>({});

  const ev = data.evaluation;
  const q = ev.quotas;

  const formatMb = (bytes: number) => `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

  const handleSelectPlan = (planCode: SubscriptionPlanCode) => {
    start(async () => {
      setMsg({});
      const res = await changeSubscriptionPlanAction({ planCode, interval });
      if (!res.ok) {
        setMsg({ error: res.error });
        return;
      }
      setMsg({
        success: `Workspace subscription updated to ${planCode} (${interval}).`,
      });
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      {/* Status Banner */}
      <Card className="border-[#1B4332]/20 bg-[#FAF8F5]">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                tone={
                  ev.effectiveStatus === "ACTIVE" || ev.effectiveStatus === "TRIALING"
                    ? "green"
                    : ev.effectiveStatus === "GRACE_PERIOD" || ev.effectiveStatus === "PAST_DUE"
                      ? "amber"
                      : "red"
                }
              >
                {ev.effectiveStatus}
              </Badge>
              <span className="text-sm font-bold text-[#141413]">
                {data.plan.name} · {data.state.interval}
              </span>
              {data.state.cancelAtPeriodEnd && (
                <Badge tone="amber">Cancels at Period End</Badge>
              )}
            </div>
            <p className="mt-1 text-xs text-[#3D3C38]">{ev.statusBanner}</p>
            <p className="mt-1 text-[11px] text-[#6E6C65]">
              Current Period Ends: <strong>{data.state.currentPeriodEnd.slice(0, 10)}</strong> · Grace Period Until:{" "}
              <strong>{data.state.gracePeriodEndsAt?.slice(0, 10) ?? "—"}</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  setMsg({});
                  const res = await renewSubscriptionAction();
                  if (!res.ok) setMsg({ error: res.error });
                  else {
                    setMsg({ success: "Subscription period renewed / reactivated." });
                    router.refresh();
                  }
                })
              }
            >
              Renew / Reactivate
            </Button>
            {ev.effectiveStatus !== "CANCELED" && (
              <Button
                variant="secondary"
                className="text-[#991B1B]"
                disabled={pending}
                onClick={() =>
                  start(async () => {
                    setMsg({});
                    const res = await cancelSubscriptionAction(false);
                    if (!res.ok) setMsg({ error: res.error });
                    else {
                      setMsg({
                        success:
                          "Subscription scheduled to cancel at period end. All data and exports remain accessible.",
                      });
                      router.refresh();
                    }
                  })
                }
              >
                Cancel at Period End
              </Button>
            )}
          </div>
        </div>
      </Card>

      <FormMessage error={msg.error} success={msg.success} />

      {/* Live Usage Meters */}
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#6E6C65]">
          Real-Time Entitlements &amp; Resource Quotas ({data.plan.name})
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Branches Used"
            value={`${q.branches.current} / ${q.branches.limit}`}
            tone={q.branches.allowed ? "default" : "warn"}
            hint={`${q.branches.usagePct}% of plan quota`}
          />
          <StatCard
            label="Active Staff Members"
            value={`${q.staff.current} / ${q.staff.limit}`}
            tone={q.staff.allowed ? "default" : "warn"}
            hint={`${q.staff.usagePct}% of plan quota`}
          />
          <StatCard
            label="Monthly Orders & Bills"
            value={`${q.monthlyOrders.current} / ${q.monthlyOrders.limit}`}
            tone={q.monthlyOrders.allowed ? "good" : "warn"}
            hint={`${q.monthlyOrders.usagePct}% of monthly quota`}
          />
          <StatCard
            label="Private Evidence Storage"
            value={`${formatMb(q.storageBytes.current)} / ${formatMb(q.storageBytes.limit)}`}
            tone={q.storageBytes.allowed ? "default" : "warn"}
            hint={`${q.storageBytes.usagePct}% of storage vault`}
          />
        </div>
      </div>

      {/* Razorpay Payment Gateway Honest Integration Banner */}
      <Card>
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#1B4332]" />
            <div>
              <h3 className="text-sm font-bold text-[#141413]">
                India-First Payment Gateway Boundary (Razorpay HMAC-SHA256)
              </h3>
              <p className="mt-0.5 text-xs text-[#6E6C65]">
                {data.gateway.connected
                  ? "Razorpay API credentials are configured for server-side order creation and signature verification."
                  : `Controlled Non-Payment Mode active (missing env vars: ${data.gateway.missingEnvVars.join(", ")}). Plan changes below run in Controlled Owner Mode without charging a live card.`}
              </p>
            </div>
          </div>
          <Badge tone={data.gateway.connected ? "green" : "amber"}>
            {data.gateway.connected ? "RAZORPAY CONNECTED" : "CONTROLLED NON-PAYMENT MODE"}
          </Badge>
        </div>
      </Card>

      {/* Plan Comparison & Switcher */}
      <Card>
        <div className="flex flex-col justify-between gap-3 border-b border-[#E6E4DD] pb-4 sm:flex-row sm:items-center">
          <div>
            <CardTitle>Configurable SaaS Plans &amp; Feature Entitlements</CardTitle>
            <p className="text-xs text-[#6E6C65]">
              All prices stored and billed in exact integer paise (18% GST calculated on invoice).
            </p>
          </div>
          <div className="inline-flex rounded-lg border border-[#E6E4DD] bg-[#FAF8F5] p-1 text-xs">
            <button
              type="button"
              onClick={() => setInterval("MONTHLY")}
              className={`cursor-pointer rounded-md px-3 py-1.5 font-semibold ${
                interval === "MONTHLY" ? "bg-[#1B4332] text-white" : "text-[#3D3C38]"
              }`}
            >
              Monthly Billing
            </button>
            <button
              type="button"
              onClick={() => setInterval("ANNUAL")}
              className={`cursor-pointer rounded-md px-3 py-1.5 font-semibold ${
                interval === "ANNUAL" ? "bg-[#1B4332] text-white" : "text-[#3D3C38]"
              }`}
            >
              Annual Billing (2 Months Free)
            </button>
          </div>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          {data.allPlans.map((p) => {
            const isCurrent = p.code === data.plan.code;
            const displayPaise = interval === "ANNUAL" ? p.annualPricePaise : p.monthlyPricePaise;
            return (
              <div
                key={p.code}
                className={`flex flex-col justify-between rounded-xl border p-4 ${
                  isCurrent
                    ? "border-2 border-[#1B4332] bg-[#FAF8F5]"
                    : "border-[#E6E4DD] bg-white"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#1B4332]">
                      {p.name}
                    </span>
                    {isCurrent && <Badge tone="green">Current</Badge>}
                  </div>
                  <p className="mt-2 text-2xl font-bold tabular-nums text-[#141413]">
                    {formatINR(displayPaise)}
                    <span className="text-xs font-normal text-[#6E6C65]">
                      /{interval === "ANNUAL" ? "yr" : "mo"}
                    </span>
                  </p>
                  <p className="mt-1.5 text-xs text-[#6E6C65]">{p.tagline}</p>
                  <ul className="mt-4 space-y-2 text-xs text-[#3D3C38]">
                    {p.highlights.map((h) => (
                      <li key={h} className="flex items-start gap-1.5">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1B4332]" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-5 pt-3">
                  <Button
                    className="w-full"
                    variant={isCurrent ? "secondary" : "primary"}
                    disabled={pending || (isCurrent && interval === data.state.interval)}
                    onClick={() => handleSelectPlan(p.code)}
                  >
                    <Sparkles className="mr-1 h-3.5 w-3.5" />
                    {isCurrent ? "Active Plan" : `Switch to ${p.name}`}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Billing & Subscription Invoice History */}
      <Card>
        <CardTitle>Subscription Billing &amp; Invoice History ({data.state.invoices.length})</CardTitle>
        {data.state.invoices.length === 0 ? (
          <EmptyState>
            No subscription invoices issued yet. Trial and controlled non-payment workspaces incur ₹0 charges.
          </EmptyState>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Invoice #</Th>
                <Th>Plan &amp; Interval</Th>
                <Th>Issued Date</Th>
                <Th>Subtotal</Th>
                <Th>GST (18%)</Th>
                <Th>Total</Th>
                <Th>Gateway / Mode</Th>
                <Th>Status</Th>
              </tr>
            </thead>
            <tbody>
              {data.state.invoices.map((inv: StoredBillingInvoice) => (
                <tr key={inv.id}>
                  <Td className="font-mono font-semibold text-[#1B4332]">{inv.invoiceNumber}</Td>
                  <Td>
                    {inv.planCode} ({inv.interval})
                  </Td>
                  <Td>{inv.issuedAt.slice(0, 10)}</Td>
                  <Td className="font-mono tabular-nums">{formatINR(inv.subtotalPaise)}</Td>
                  <Td className="font-mono tabular-nums">{formatINR(inv.taxPaise)}</Td>
                  <Td className="font-mono font-bold tabular-nums">{formatINR(inv.totalPaise)}</Td>
                  <Td>
                    <Badge tone="gray">{inv.gatewayProvider}</Badge>
                  </Td>
                  <Td>
                    <Badge tone={inv.status === "PAID" ? "green" : "amber"}>{inv.status}</Badge>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}
