"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createPartnerAction, recordPartnerTransactionAction } from "@/server/actions/partner";
import { formatINR } from "@/domain/calculations/money";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardTitle, EmptyState, StatCard, Table, Td, Th } from "@/components/ui/card";
import { Field, FormMessage, Input, Select } from "@/components/ui/form";

const PARTNER_TYPE_LABELS: Record<string, string> = {
  SUPPLIER: "Vendor / Supplier",
  CONTRACTOR: "Field Contractor",
  FREELANCER: "Freelancer / Consultant",
  REFERRAL_AGENT: "Referral / Channel Agent",
  BUSINESS_PARTNER: "Business Partner",
  CO_OWNER: "Co-Owner / Equity Partner",
};

const PARTNER_TX_LABELS: Record<string, string> = {
  OPERATING_PAYABLE: "Operating Payable / Commission Accrued (Operating Expense)",
  PARTNER_SETTLEMENT: "Partner Payout / Settlement Handover (Reduces Payable)",
  OWNER_PROFIT_DISTRIBUTION: "Co-Owner Profit Distribution / Drawing (Equity — Not Operating Expense)",
};

export function PartnerManagementClient({
  data,
}: {
  data: {
    summary: {
      partnersCount: number;
      suppliersCount: number;
      totalSupplierPurchasesPaise: number;
      totalStylistCommissionsEarnedPaise: number;
      totalStylistCommissionsPaidPaise: number;
      totalOperatingPartnerPayablesAccruedPaise: number;
      totalPartnerSettlementsPaidPaise: number;
      totalNetPartnerPayablePaise: number;
      totalOwnerProfitDistributionsPaise: number;
    };
    partnerStatements: Array<{
      id: string;
      name: string;
      partnerType: string;
      phone: string;
      email: string;
      commissionBps: number;
      profitShareBps: number;
      operatingPayableAccruedPaise: number;
      settledPaise: number;
      netPayablePaise: number;
      profitDistributedPaise: number;
    }>;
    transactions: Array<{
      id: string;
      partnerName: string;
      partnerType: string;
      kind: string;
      amountPaise: number;
      method: string;
      reference: string;
      notes: string;
      recordedBy: string;
      recordedAt: string;
    }>;
    suppliers: Array<{
      id: string;
      name: string;
      phone: string;
      gstin: string;
      poCount: number;
      totalPurchasedPaise: number;
    }>;
  };
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ error?: string | null; success?: string | null }>({});

  const [partnerForm, setPartnerForm] = useState({
    name: "",
    partnerType: "CONTRACTOR",
    phone: "",
    email: "",
    commissionBps: "1000",
    profitShareBps: "0",
    notes: "",
  });

  const [txForm, setTxForm] = useState({
    partnerId: data.partnerStatements[0]?.id ?? "",
    kind: "OPERATING_PAYABLE",
    amount: "",
    method: "BANK_TRANSFER",
    reference: "",
    notes: "",
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard
          label="Active Partners & Co-Owners"
          value={data.summary.partnersCount}
          hint={`${data.summary.suppliersCount} inventory suppliers`}
        />
        <StatCard
          label="Supplier PO Purchases"
          value={formatINR(data.summary.totalSupplierPurchasesPaise)}
        />
        <StatCard
          label="Operating Payables Accrued"
          value={formatINR(data.summary.totalOperatingPartnerPayablesAccruedPaise)}
          tone="warn"
        />
        <StatCard
          label="Partner Settlements Paid"
          value={formatINR(data.summary.totalPartnerSettlementsPaidPaise)}
          tone="good"
        />
        <StatCard
          label="Net Partner Balance Payable"
          value={formatINR(data.summary.totalNetPartnerPayablePaise)}
          tone={data.summary.totalNetPartnerPayablePaise > 0 ? "warn" : "default"}
        />
        <StatCard
          label="Owner Profit Distributions"
          value={formatINR(data.summary.totalOwnerProfitDistributionsPaise)}
          hint="Equity drawings (excluded from operating expenses)"
        />
      </div>

      <FormMessage error={msg.error} success={msg.success} />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Register Partner / Co-Owner */}
        <Card>
          <CardTitle>Register Partner, Contractor, Referral Agent or Co-Owner</CardTitle>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <Field label="Partner / Entity Name" htmlFor="prt-name">
                <Input
                  id="prt-name"
                  value={partnerForm.name}
                  onChange={(e) => setPartnerForm({ ...partnerForm, name: e.target.value })}
                  placeholder="Amit Deshmukh"
                />
              </Field>
              <Field label="Partner Classification" htmlFor="prt-type">
                <Select
                  id="prt-type"
                  value={partnerForm.partnerType}
                  onChange={(e) => setPartnerForm({ ...partnerForm, partnerType: e.target.value })}
                >
                  {Object.entries(PARTNER_TYPE_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <Field label="Phone" htmlFor="prt-phone">
                <Input
                  id="prt-phone"
                  value={partnerForm.phone}
                  onChange={(e) => setPartnerForm({ ...partnerForm, phone: e.target.value })}
                  placeholder="9822012345"
                />
              </Field>
              <Field label="Email (Optional)" htmlFor="prt-email">
                <Input
                  id="prt-email"
                  value={partnerForm.email}
                  onChange={(e) => setPartnerForm({ ...partnerForm, email: e.target.value })}
                  placeholder="partner@domain.in"
                />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <Field label="Commission Rule (bps, 1000 = 10%)" htmlFor="prt-comm">
                <Input
                  id="prt-comm"
                  type="number"
                  value={partnerForm.commissionBps}
                  onChange={(e) => setPartnerForm({ ...partnerForm, commissionBps: e.target.value })}
                />
              </Field>
              <Field label="Profit Share (bps, 5000 = 50%)" htmlFor="prt-prof">
                <Input
                  id="prt-prof"
                  type="number"
                  value={partnerForm.profitShareBps}
                  onChange={(e) => setPartnerForm({ ...partnerForm, profitShareBps: e.target.value })}
                />
              </Field>
            </div>
            <Button
              disabled={pending}
              onClick={() =>
                start(async () => {
                  setMsg({});
                  const res = await createPartnerAction(partnerForm);
                  if (!res.ok) setMsg({ error: res.error });
                  else {
                    setMsg({ success: "Partner profile registered." });
                    setPartnerForm({ ...partnerForm, name: "", phone: "", email: "" });
                    router.refresh();
                  }
                })
              }
            >
              + Register Partner Profile
            </Button>
          </div>
        </Card>

        {/* Record Partner Payable, Settlement, or Owner Profit Distribution */}
        <Card>
          <CardTitle>Record Payable, Settlement or Co-Owner Profit Distribution</CardTitle>
          <p className="mb-3 text-xs text-[#6E6C65]">
            Accounting safeguard: Partner settlements reduce accrued payables without double-counting expenses, and Co-Owner profit distributions are isolated from operating expenses.
          </p>
          <div className="space-y-3">
            <Field label="Select Partner" htmlFor="ptx-prt">
              <Select
                id="ptx-prt"
                value={txForm.partnerId}
                onChange={(e) => setTxForm({ ...txForm, partnerId: e.target.value })}
              >
                <option value="">Select partner...</option>
                {data.partnerStatements.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({PARTNER_TYPE_LABELS[p.partnerType] ?? p.partnerType})
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Accounting Transaction Type" htmlFor="ptx-kind">
              <Select
                id="ptx-kind"
                value={txForm.kind}
                onChange={(e) => setTxForm({ ...txForm, kind: e.target.value })}
              >
                {Object.entries(PARTNER_TX_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-2.5">
              <Field label="Amount (₹)" htmlFor="ptx-amt">
                <Input
                  id="ptx-amt"
                  value={txForm.amount}
                  onChange={(e) => setTxForm({ ...txForm, amount: e.target.value })}
                  placeholder="5000"
                />
              </Field>
              <Field label="Payment / Settlement Method" htmlFor="ptx-method">
                <Select
                  id="ptx-method"
                  value={txForm.method}
                  onChange={(e) => setTxForm({ ...txForm, method: e.target.value })}
                >
                  <option value="BANK_TRANSFER">Bank Transfer / NEFT</option>
                  <option value="UPI">UPI</option>
                  <option value="CASH">Cash</option>
                  <option value="CHEQUE">Cheque</option>
                </Select>
              </Field>
            </div>
            <Field label="Statement Notes / Agreement Reference" htmlFor="ptx-notes">
              <Input
                id="ptx-notes"
                value={txForm.notes}
                onChange={(e) => setTxForm({ ...txForm, notes: e.target.value })}
                placeholder="Monthly contractor commission / Q4 profit share"
              />
            </Field>
            <Button
              disabled={pending || !txForm.partnerId}
              onClick={() =>
                start(async () => {
                  setMsg({});
                  const res = await recordPartnerTransactionAction(txForm);
                  if (!res.ok) setMsg({ error: res.error });
                  else {
                    setMsg({ success: `Recorded partner transaction (${res.data?.reference}).` });
                    setTxForm({ ...txForm, amount: "", notes: "" });
                    router.refresh();
                  }
                })
              }
            >
              Record Partner Ledger Entry
            </Button>
          </div>
        </Card>
      </div>

      {/* Partner Statements Table */}
      <Card>
        <CardTitle>Partner Statements &amp; Payable Balances ({data.partnerStatements.length})</CardTitle>
        {data.partnerStatements.length === 0 ? (
          <EmptyState>No partners or co-owners registered yet.</EmptyState>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Partner</Th>
                <Th>Classification</Th>
                <Th>Rule</Th>
                <Th>Payable Accrued</Th>
                <Th>Settled Paid</Th>
                <Th>Net Payable Due</Th>
                <Th>Owner Profit Distributed</Th>
              </tr>
            </thead>
            <tbody>
              {data.partnerStatements.map((p) => (
                <tr key={p.id}>
                  <Td>
                    <p className="font-semibold text-[#141413]">{p.name}</p>
                    <p className="text-xs text-[#6E6C65]">{p.phone || p.email || "—"}</p>
                  </Td>
                  <Td>
                    <Badge tone="blue">{PARTNER_TYPE_LABELS[p.partnerType] ?? p.partnerType}</Badge>
                  </Td>
                  <Td className="text-xs text-[#6E6C65]">
                    {p.commissionBps > 0 ? `Comm: ${(p.commissionBps / 100).toFixed(1)}% ` : ""}
                    {p.profitShareBps > 0 ? `Share: ${(p.profitShareBps / 100).toFixed(1)}%` : ""}
                    {p.commissionBps === 0 && p.profitShareBps === 0 ? "Fixed / Ad-hoc" : ""}
                  </Td>
                  <Td className="font-mono tabular-nums">
                    {formatINR(p.operatingPayableAccruedPaise)}
                  </Td>
                  <Td className="font-mono text-[#15803D] tabular-nums">
                    {formatINR(p.settledPaise)}
                  </Td>
                  <Td className="font-mono font-bold tabular-nums">
                    {p.netPayablePaise > 0 ? (
                      <Badge tone="amber">{formatINR(p.netPayablePaise)}</Badge>
                    ) : (
                      formatINR(0)
                    )}
                  </Td>
                  <Td className="font-mono tabular-nums">
                    {formatINR(p.profitDistributedPaise)}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      {/* Inventory Suppliers & Purchase Ledger */}
      <Card>
        <CardTitle>Inventory Suppliers &amp; Purchase Orders ({data.suppliers.length})</CardTitle>
        {data.suppliers.length === 0 ? (
          <EmptyState>No inventory suppliers registered yet.</EmptyState>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Supplier Name</Th>
                <Th>Phone</Th>
                <Th>GSTIN</Th>
                <Th>Purchase Orders</Th>
                <Th>Total Purchased Value</Th>
              </tr>
            </thead>
            <tbody>
              {data.suppliers.map((s) => (
                <tr key={s.id}>
                  <Td className="font-semibold text-[#141413]">{s.name}</Td>
                  <Td>{s.phone || "—"}</Td>
                  <Td className="font-mono text-xs">{s.gstin || "—"}</Td>
                  <Td>{s.poCount}</Td>
                  <Td className="font-mono font-semibold tabular-nums">
                    {formatINR(s.totalPurchasedPaise)}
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
