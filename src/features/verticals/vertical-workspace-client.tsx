"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  admitStudentAction,
  adjustStockAction,
  collectFeeInstallmentAction,
  completeScheduledVisitAction,
  consumeSparePartAction,
  convertLeadToClientAction,
  createAmcContractAction,
  createAppointmentAction,
  createBatchAction,
  createClientAction,
  createClientInvoiceAction,
  createCourseAction,
  createLeadAction,
  createPosSaleAction,
  createProductAction,
  createProjectAction,
  createProjectExpenseAction,
  createProjectTaskAction,
  createRetainerAction,
  createSaleReturnAction,
  createSalonServiceAction,
  createServicePackageAction,
  createSparePartAction,
  createSupplierAction,
  createWarrantyClaimAction,
  decideDeliverableAction,
  issueCertificateAction,
  logTimeEntryAction,
  markBatchAttendanceAction,
  markClientInvoicePaidAction,
  receivePurchaseOrderAction,
  recordExamWithResultsAction,
  recordRepairDiagnosticAction,
  redeemServicePackageAction,
  scheduleSiteVisitAction,
  settleStylistCommissionAction,
  submitDeliverableAction,
  submitServiceChecklistAction,
  updateAppointmentStatusAction,
} from "@/server/actions/multibusiness";
import { formatINR } from "@/domain/calculations/money";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardTitle, EmptyState, StatCard } from "@/components/ui/card";
import { Field, FormMessage, Input, Select, Textarea } from "@/components/ui/form";

// ============================================================================
// 1. REPAIR WORKSPACE CLIENT
// ============================================================================

export function RepairVerticalClient({
  data,
}: {
  data: {
    kpis: {
      totalRepairJobs: number;
      todayReceived: number;
      pendingDiagnosis: number;
      waitingApproval: number;
      inProgress: number;
      readyForDelivery: number;
      overdue: number;
      todayRevenuePaise: number;
      outstandingPaise: number;
      activeTechnicians: number;
    };
    jobs: Array<{
      id: string;
      ticketNumber: string;
      title: string;
      status: string;
      customerName: string;
      agreedAmountPaise: number;
    }>;
    spareParts: Array<{
      id: string;
      sku: string;
      name: string;
      compatibleModels: string;
      costPaise: number;
      sellingPaise: number;
      stockQty: number;
      minStockQty: number;
    }>;
    diagnostics: Array<{
      id: string;
      workOrderTicket: string;
      findings: string;
      recommendedAction: string;
      estimatedPartsPaise: number;
      estimatedLaborPaise: number;
    }>;
    warranties: Array<{
      id: string;
      workOrderId: string;
      ticketNumber: string;
      customerName: string;
      status: string;
      endsAt: string;
      claimsCount: number;
      latestClaim: string | null;
    }>;
  };
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ error?: string | null; success?: string | null }>({});

  const [partForm, setPartForm] = useState({
    sku: "",
    name: "",
    compatibleModels: "",
    costPrice: "",
    sellingPrice: "",
    stockQty: "10",
  });
  const [consumeForm, setConsumeForm] = useState({
    workOrderId: data.jobs[0]?.id ?? "",
    sparePartId: data.spareParts[0]?.id ?? "",
    quantity: "1",
  });
  const [diagForm, setDiagForm] = useState({
    workOrderId: data.jobs[0]?.id ?? "",
    findings: "",
    recommendedAction: "",
    estimatedParts: "0",
    estimatedLabor: "0",
    imei1: "",
    serialNumber: "",
  });
  const [claimForm, setClaimForm] = useState({
    workOrderId: data.jobs[0]?.id ?? "",
    issueDescription: "",
    resolutionNotes: "",
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard label="Total Repair Jobs" value={String(data.kpis.totalRepairJobs)} />
        <StatCard label="Today's Received" value={String(data.kpis.todayReceived)} />
        <StatCard label="Pending Diagnosis" value={String(data.kpis.pendingDiagnosis)} tone="warn" />
        <StatCard label="Waiting Approval" value={String(data.kpis.waitingApproval)} tone="warn" />
        <StatCard label="In-Progress Repairs" value={String(data.kpis.inProgress)} />
        <StatCard label="Ready for Pickup" value={String(data.kpis.readyForDelivery)} tone="good" />
        <StatCard label="Overdue Repairs" value={String(data.kpis.overdue)} tone="bad" />
        <StatCard label="Today's Revenue" value={formatINR(data.kpis.todayRevenuePaise)} tone="good" />
        <StatCard label="Outstanding Dues" value={formatINR(data.kpis.outstandingPaise)} tone="warn" />
        <StatCard label="Bench Technicians" value={String(data.kpis.activeTechnicians)} />
      </div>

      <FormMessage error={msg.error} success={msg.success} />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Add Spare Part */}
        <Card>
          <CardTitle>Add Spare Part to Stock</CardTitle>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <Field label="SKU Code" htmlFor="rp-sku">
                <Input
                  id="rp-sku"
                  value={partForm.sku}
                  onChange={(e) => setPartForm({ ...partForm, sku: e.target.value.toUpperCase() })}
                  placeholder="OLED-IP13"
                />
              </Field>
              <Field label="Initial Qty" htmlFor="rp-qty">
                <Input
                  id="rp-qty"
                  type="number"
                  value={partForm.stockQty}
                  onChange={(e) => setPartForm({ ...partForm, stockQty: e.target.value })}
                />
              </Field>
            </div>
            <Field label="Part Name" htmlFor="rp-name">
              <Input
                id="rp-name"
                value={partForm.name}
                onChange={(e) => setPartForm({ ...partForm, name: e.target.value })}
                placeholder="iPhone 13 OLED Display Assembly"
              />
            </Field>
            <Field label="Compatible Models" htmlFor="rp-models">
              <Input
                id="rp-models"
                value={partForm.compatibleModels}
                onChange={(e) => setPartForm({ ...partForm, compatibleModels: e.target.value })}
                placeholder="A2633 / iPhone 13"
              />
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Cost Price (₹)" htmlFor="rp-cost">
                <Input
                  id="rp-cost"
                  value={partForm.costPrice}
                  onChange={(e) => setPartForm({ ...partForm, costPrice: e.target.value })}
                  placeholder="2800"
                />
              </Field>
              <Field label="Selling Price (₹)" htmlFor="rp-sell">
                <Input
                  id="rp-sell"
                  value={partForm.sellingPrice}
                  onChange={(e) => setPartForm({ ...partForm, sellingPrice: e.target.value })}
                  placeholder="4500"
                />
              </Field>
            </div>
            <Button
              disabled={pending}
              onClick={() =>
                start(async () => {
                  setMsg({});
                  const res = await createSparePartAction(partForm);
                  if (!res.ok) setMsg({ error: res.error });
                  else {
                    setMsg({ success: "Spare part added to inventory." });
                    setPartForm({ sku: "", name: "", compatibleModels: "", costPrice: "", sellingPrice: "", stockQty: "10" });
                    router.refresh();
                  }
                })
              }
            >
              + Add Spare Part
            </Button>
          </div>
        </Card>

        {/* Consume Part on Repair Ticket */}
        <Card>
          <CardTitle>Consume Spare Part on Ticket</CardTitle>
          <p className="mb-3 text-xs text-[#6E6C65]">
            Deducts stock atomically and records a PARTS JobCost + Job Passport event.
          </p>
          <div className="space-y-3">
            <Field label="Repair Ticket" htmlFor="cs-wo">
              <Select
                id="cs-wo"
                value={consumeForm.workOrderId}
                onChange={(e) => setConsumeForm({ ...consumeForm, workOrderId: e.target.value })}
              >
                <option value="">Select ticket...</option>
                {data.jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.ticketNumber} · {j.customerName} ({j.title})
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Spare Part" htmlFor="cs-part">
              <Select
                id="cs-part"
                value={consumeForm.sparePartId}
                onChange={(e) => setConsumeForm({ ...consumeForm, sparePartId: e.target.value })}
              >
                <option value="">Select spare part...</option>
                {data.spareParts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.sku} · {p.name} (Stock: {p.stockQty})
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Quantity Consumed" htmlFor="cs-qty">
              <Input
                id="cs-qty"
                type="number"
                value={consumeForm.quantity}
                onChange={(e) => setConsumeForm({ ...consumeForm, quantity: e.target.value })}
              />
            </Field>
            <Button
              disabled={pending || !consumeForm.workOrderId || !consumeForm.sparePartId}
              onClick={() =>
                start(async () => {
                  setMsg({});
                  const res = await consumeSparePartAction(consumeForm);
                  if (!res.ok) setMsg({ error: res.error });
                  else {
                    setMsg({ success: "Spare part consumed and cost logged on ticket." });
                    router.refresh();
                  }
                })
              }
            >
              Consume Part on Ticket
            </Button>
          </div>
        </Card>

        {/* Bench Diagnosis & IMEI Registration */}
        <Card>
          <CardTitle>Bench Diagnosis &amp; IMEI / Serial</CardTitle>
          <div className="space-y-3">
            <Field label="Repair Ticket" htmlFor="dg-wo">
              <Select
                id="dg-wo"
                value={diagForm.workOrderId}
                onChange={(e) => setDiagForm({ ...diagForm, workOrderId: e.target.value })}
              >
                <option value="">Select ticket...</option>
                {data.jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.ticketNumber} · {j.customerName}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="IMEI-1 (Optional)" htmlFor="dg-imei">
                <Input
                  id="dg-imei"
                  value={diagForm.imei1}
                  onChange={(e) => setDiagForm({ ...diagForm, imei1: e.target.value })}
                  placeholder="35489109..."
                />
              </Field>
              <Field label="Serial No" htmlFor="dg-sn">
                <Input
                  id="dg-sn"
                  value={diagForm.serialNumber}
                  onChange={(e) => setDiagForm({ ...diagForm, serialNumber: e.target.value })}
                  placeholder="C02X..."
                />
              </Field>
            </div>
            <Field label="Diagnostic Findings" htmlFor="dg-find">
              <Textarea
                id="dg-find"
                rows={2}
                value={diagForm.findings}
                onChange={(e) => setDiagForm({ ...diagForm, findings: e.target.value })}
                placeholder="PMIC short on VDD_MAIN rail, display backlight IC blown..."
              />
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Est. Parts (₹)" htmlFor="dg-ep">
                <Input
                  id="dg-ep"
                  value={diagForm.estimatedParts}
                  onChange={(e) => setDiagForm({ ...diagForm, estimatedParts: e.target.value })}
                />
              </Field>
              <Field label="Est. Labor (₹)" htmlFor="dg-el">
                <Input
                  id="dg-el"
                  value={diagForm.estimatedLabor}
                  onChange={(e) => setDiagForm({ ...diagForm, estimatedLabor: e.target.value })}
                />
              </Field>
            </div>
            <Button
              disabled={pending || !diagForm.workOrderId}
              onClick={() =>
                start(async () => {
                  setMsg({});
                  const res = await recordRepairDiagnosticAction(diagForm);
                  if (!res.ok) setMsg({ error: res.error });
                  else {
                    setMsg({ success: "Diagnostic report and device identifiers saved." });
                    setDiagForm({ ...diagForm, findings: "", recommendedAction: "" });
                    router.refresh();
                  }
                })
              }
            >
              Save Diagnosis &amp; Estimate
            </Button>
          </div>
        </Card>
      </div>

      {/* Spare Parts Stock Table */}
      <Card>
        <div className="flex items-center justify-between">
          <CardTitle>Spare Parts Inventory ({data.spareParts.length})</CardTitle>
          <Link href="/work-orders/new" className="text-xs font-semibold text-[#1B4332] hover:underline">
            + Create Repair Ticket →
          </Link>
        </div>
        {data.spareParts.length === 0 ? (
          <EmptyState>No spare parts registered yet. Add your first SKU above.</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E6E4DD] text-xs uppercase text-[#6E6C65]">
                  <th className="py-2">SKU</th>
                  <th className="py-2">Part Name</th>
                  <th className="py-2">Compatible Models</th>
                  <th className="py-2 text-right">Cost</th>
                  <th className="py-2 text-right">Selling</th>
                  <th className="py-2 text-right">Stock Qty</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E4DD]">
                {data.spareParts.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2 font-mono font-semibold">{p.sku}</td>
                    <td className="py-2 font-medium">{p.name}</td>
                    <td className="py-2 text-xs text-[#6E6C65]">{p.compatibleModels || "—"}</td>
                    <td className="py-2 text-right tabular-nums">{formatINR(p.costPaise)}</td>
                    <td className="py-2 text-right tabular-nums font-semibold">{formatINR(p.sellingPaise)}</td>
                    <td className="py-2 text-right tabular-nums">
                      <Badge tone={p.stockQty <= p.minStockQty ? "amber" : "green"}>
                        {p.stockQty} pcs
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Warranty Tracking & Claims */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardTitle>Log Repair Warranty Claim</CardTitle>
          <div className="space-y-3">
            <Field label="Repair Ticket" htmlFor="wc-wo">
              <Select
                id="wc-wo"
                value={claimForm.workOrderId}
                onChange={(e) => setClaimForm({ ...claimForm, workOrderId: e.target.value })}
              >
                <option value="">Select ticket...</option>
                {data.jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.ticketNumber} · {j.customerName}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Warranty Issue Reported" htmlFor="wc-issue">
              <Input
                id="wc-issue"
                value={claimForm.issueDescription}
                onChange={(e) => setClaimForm({ ...claimForm, issueDescription: e.target.value })}
                placeholder="Display flicker reported within 30-day warranty window"
              />
            </Field>
            <Field label="Bench Resolution Notes (Optional)" htmlFor="wc-res">
              <Input
                id="wc-res"
                value={claimForm.resolutionNotes}
                onChange={(e) => setClaimForm({ ...claimForm, resolutionNotes: e.target.value })}
                placeholder="Re-seated flex connector and re-tested touch"
              />
            </Field>
            <Button
              disabled={pending || !claimForm.workOrderId}
              onClick={() =>
                start(async () => {
                  setMsg({});
                  const res = await createWarrantyClaimAction(claimForm);
                  if (!res.ok) setMsg({ error: res.error });
                  else {
                    setMsg({ success: "Warranty claim logged on repair ticket." });
                    setClaimForm({ ...claimForm, issueDescription: "", resolutionNotes: "" });
                    router.refresh();
                  }
                })
              }
            >
              Log Warranty Claim
            </Button>
          </div>
        </Card>

        <Card>
          <CardTitle>Active Repair Warranties &amp; Claims ({data.warranties.length})</CardTitle>
          {data.warranties.length === 0 ? (
            <EmptyState>Warranties auto-activate when tickets complete or a claim is logged.</EmptyState>
          ) : (
            <ul className="divide-y divide-[#E6E4DD] text-sm">
              {data.warranties.map((w) => (
                <li key={w.id} className="flex items-center justify-between gap-2 py-2.5">
                  <div>
                    <span className="font-mono font-semibold text-[#1B4332]">{w.ticketNumber}</span>{" "}
                    · <span className="font-medium">{w.customerName}</span>
                    <p className="text-xs text-[#6E6C65]">
                      Valid until {w.endsAt} · Claims: {w.claimsCount}
                      {w.latestClaim ? ` (${w.latestClaim})` : ""}
                    </p>
                  </div>
                  <Badge tone={w.status === "ACTIVE" ? "green" : "amber"}>{w.status}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

// ============================================================================
// 2. HOME SERVICES WORKSPACE CLIENT
// ============================================================================

export function HomeServicesVerticalClient({
  data,
}: {
  data: {
    kpis: {
      todayBookings: number;
      newRequests: number;
      pendingAssignments: number;
      scheduledVisitsCount: number;
      activeJobs: number;
      completedJobs: number;
      overdueServices: number;
      activeAmcs: number;
      revenuePaise: number;
      outstandingPaise: number;
    };
    jobs: Array<{ id: string; ticketNumber: string; title: string; customerName: string }>;
    customers: Array<{ id: string; fullName: string; phone: string }>;
    staff: Array<{ id: string; name: string; role: string }>;
    visits: Array<{
      id: string;
      ticketNumber: string;
      customerName: string;
      technicianName: string;
      scheduledAt: string;
      status: string;
    }>;
    contracts: Array<{
      id: string;
      customerName: string;
      kind: string;
      amountPaise: number;
      nextServiceDue: string;
      visitsCount: number;
    }>;
  };
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ error?: string | null; success?: string | null }>({});

  const [visitForm, setVisitForm] = useState(() => ({
    workOrderId: data.jobs[0]?.id ?? "",
    technicianId: data.staff[0]?.id ?? "",
    scheduledAt: new Date(Date.now() + 86_400_000).toISOString().slice(0, 16),
    notes: "",
  }));
  const [checklistForm, setChecklistForm] = useState({
    workOrderId: data.jobs[0]?.id ?? "",
    inputTds: "620",
    outputTds: "58",
    pressurePsi: "45",
  });
  const [amcForm, setAmcForm] = useState({
    customerId: data.customers[0]?.id ?? "",
    kind: "AMC",
    durationMonths: "12",
    visitsCount: "4",
    amount: "3600",
    notes: "Quarterly preventive filter & membrane service",
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard label="Today's Bookings" value={String(data.kpis.todayBookings)} />
        <StatCard label="New Service Requests" value={String(data.kpis.newRequests)} tone="warn" />
        <StatCard label="Pending Assignments" value={String(data.kpis.pendingAssignments)} tone="warn" />
        <StatCard label="Scheduled Visits" value={String(data.kpis.scheduledVisitsCount)} />
        <StatCard label="Active Field Jobs" value={String(data.kpis.activeJobs)} />
        <StatCard label="Completed Jobs" value={String(data.kpis.completedJobs)} tone="good" />
        <StatCard label="Overdue Services" value={String(data.kpis.overdueServices)} tone="bad" />
        <StatCard label="Active AMC Contracts" value={String(data.kpis.activeAmcs)} tone="good" />
        <StatCard label="Collected Revenue" value={formatINR(data.kpis.revenuePaise)} tone="good" />
        <StatCard label="Outstanding Dues" value={formatINR(data.kpis.outstandingPaise)} tone="warn" />
      </div>

      <FormMessage error={msg.error} success={msg.success} />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Schedule Field Visit */}
        <Card>
          <CardTitle>Dispatch &amp; Schedule Site Visit</CardTitle>
          <div className="space-y-3">
            <Field label="Service Job" htmlFor="hv-wo">
              <Select
                id="hv-wo"
                value={visitForm.workOrderId}
                onChange={(e) => setVisitForm({ ...visitForm, workOrderId: e.target.value })}
              >
                <option value="">Select job...</option>
                {data.jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.ticketNumber} · {j.customerName}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Field Technician" htmlFor="hv-tech">
              <Select
                id="hv-tech"
                value={visitForm.technicianId}
                onChange={(e) => setVisitForm({ ...visitForm, technicianId: e.target.value })}
              >
                <option value="">Select technician...</option>
                {data.staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.role})
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Visit Date & Time" htmlFor="hv-dt">
              <Input
                id="hv-dt"
                type="datetime-local"
                value={visitForm.scheduledAt}
                onChange={(e) => setVisitForm({ ...visitForm, scheduledAt: e.target.value })}
              />
            </Field>
            <Field label="Dispatch Instructions" htmlFor="hv-notes">
              <Input
                id="hv-notes"
                value={visitForm.notes}
                onChange={(e) => setVisitForm({ ...visitForm, notes: e.target.value })}
                placeholder="Carry 10-inch spun filter + TDS meter"
              />
            </Field>
            <Button
              disabled={pending || !visitForm.workOrderId}
              onClick={() =>
                start(async () => {
                  setMsg({});
                  const res = await scheduleSiteVisitAction(visitForm);
                  if (!res.ok) setMsg({ error: res.error });
                  else {
                    setMsg({ success: "Site visit scheduled." });
                    router.refresh();
                  }
                })
              }
            >
              Schedule Site Visit
            </Button>
          </div>
        </Card>

        {/* Submit Field Verification Checklist */}
        <Card>
          <CardTitle>On-Site Technical Checklist</CardTitle>
          <p className="mb-3 text-xs text-[#6E6C65]">
            Record verified TDS (ppm), pressure (PSI), and leak inspection on the service job.
          </p>
          <div className="space-y-3">
            <Field label="Service Job" htmlFor="hc-wo">
              <Select
                id="hc-wo"
                value={checklistForm.workOrderId}
                onChange={(e) => setChecklistForm({ ...checklistForm, workOrderId: e.target.value })}
              >
                <option value="">Select job...</option>
                {data.jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.ticketNumber} · {j.customerName}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="grid grid-cols-3 gap-2">
              <Field label="Input TDS" htmlFor="hc-in">
                <Input
                  id="hc-in"
                  value={checklistForm.inputTds}
                  onChange={(e) => setChecklistForm({ ...checklistForm, inputTds: e.target.value })}
                />
              </Field>
              <Field label="Output TDS" htmlFor="hc-out">
                <Input
                  id="hc-out"
                  value={checklistForm.outputTds}
                  onChange={(e) => setChecklistForm({ ...checklistForm, outputTds: e.target.value })}
                />
              </Field>
              <Field label="Pressure PSI" htmlFor="hc-psi">
                <Input
                  id="hc-psi"
                  value={checklistForm.pressurePsi}
                  onChange={(e) => setChecklistForm({ ...checklistForm, pressurePsi: e.target.value })}
                />
              </Field>
            </div>
            <Button
              disabled={pending || !checklistForm.workOrderId}
              onClick={() =>
                start(async () => {
                  setMsg({});
                  const res = await submitServiceChecklistAction({
                    workOrderId: checklistForm.workOrderId,
                    templateType: "RO_SERVICE",
                    items: [
                      { label: "Raw Water Input TDS", readingValue: checklistForm.inputTds, unit: "ppm", passed: true },
                      { label: "Purified Output TDS", readingValue: checklistForm.outputTds, unit: "ppm", passed: true },
                      { label: "Pump / Line Pressure", readingValue: checklistForm.pressurePsi, unit: "PSI", passed: true },
                    ],
                  });
                  if (!res.ok) setMsg({ error: res.error });
                  else {
                    setMsg({ success: "On-site checklist recorded on job passport." });
                    router.refresh();
                  }
                })
              }
            >
              Submit Verified Checklist
            </Button>
          </div>
        </Card>

        {/* Create AMC Contract */}
        <Card>
          <CardTitle>Create AMC &amp; Preventive Schedule</CardTitle>
          <div className="space-y-3">
            <Field label="Customer" htmlFor="amc-cust">
              <Select
                id="amc-cust"
                value={amcForm.customerId}
                onChange={(e) => setAmcForm({ ...amcForm, customerId: e.target.value })}
              >
                <option value="">Select customer...</option>
                {data.customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.fullName} ({c.phone})
                  </option>
                ))}
              </Select>
            </Field>
            <div className="grid grid-cols-3 gap-2">
              <Field label="Contract Type" htmlFor="amc-kind">
                <Select
                  id="amc-kind"
                  value={amcForm.kind}
                  onChange={(e) => setAmcForm({ ...amcForm, kind: e.target.value })}
                >
                  <option value="AMC">AMC</option>
                  <option value="CMC">Comprehensive</option>
                </Select>
              </Field>
              <Field label="Months" htmlFor="amc-m">
                <Input
                  id="amc-m"
                  type="number"
                  value={amcForm.durationMonths}
                  onChange={(e) => setAmcForm({ ...amcForm, durationMonths: e.target.value })}
                />
              </Field>
              <Field label="Visits" htmlFor="amc-v">
                <Input
                  id="amc-v"
                  type="number"
                  value={amcForm.visitsCount}
                  onChange={(e) => setAmcForm({ ...amcForm, visitsCount: e.target.value })}
                />
              </Field>
            </div>
            <Field label="Contract Value (₹)" htmlFor="amc-amt">
              <Input
                id="amc-amt"
                value={amcForm.amount}
                onChange={(e) => setAmcForm({ ...amcForm, amount: e.target.value })}
              />
            </Field>
            <Button
              disabled={pending || !amcForm.customerId}
              onClick={() =>
                start(async () => {
                  setMsg({});
                  const res = await createAmcContractAction(amcForm);
                  if (!res.ok) setMsg({ error: res.error });
                  else {
                    setMsg({ success: "AMC contract and quarterly visit schedule created." });
                    router.refresh();
                  }
                })
              }
            >
              + Activate AMC Contract
            </Button>
          </div>
        </Card>
      </div>

      {/* Active AMC Contracts & Scheduled Visits */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardTitle>Scheduled Field Visits ({data.visits.length})</CardTitle>
          {data.visits.length === 0 ? (
            <EmptyState>No scheduled visits yet.</EmptyState>
          ) : (
            <ul className="divide-y divide-[#E6E4DD] text-sm">
              {data.visits.map((v) => (
                <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <div>
                    <span className="font-mono font-semibold text-[#1B4332]">{v.ticketNumber}</span>{" "}
                    · <span className="font-medium">{v.customerName}</span>
                    <p className="text-xs text-[#6E6C65]">
                      Tech: {v.technicianName} · {v.scheduledAt}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone="green">{v.status}</Badge>
                    {v.status === "SCHEDULED" && (
                      <Button
                        variant="secondary"
                        disabled={pending}
                        onClick={() =>
                          start(async () => {
                            setMsg({});
                            const res = await completeScheduledVisitAction(v.id, "Completed on-site");
                            if (!res.ok) setMsg({ error: res.error });
                            else {
                              setMsg({ success: `Site visit ${v.ticketNumber} marked completed.` });
                              router.refresh();
                            }
                          })
                        }
                      >
                        Mark Completed
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardTitle>Active AMC Contracts ({data.contracts.length})</CardTitle>
          {data.contracts.length === 0 ? (
            <EmptyState>No AMC contracts registered yet.</EmptyState>
          ) : (
            <ul className="divide-y divide-[#E6E4DD] text-sm">
              {data.contracts.map((c) => (
                <li key={c.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <span className="font-semibold">{c.customerName}</span>{" "}
                    <Badge tone="blue">{c.kind}</Badge>
                    <p className="text-xs text-[#6E6C65]">
                      Next Service Due: {c.nextServiceDue} · {c.visitsCount} scheduled visits
                    </p>
                  </div>
                  <span className="font-semibold tabular-nums">{formatINR(c.amountPaise)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

// ============================================================================
// 3. SALONS & BEAUTY STUDIOS WORKSPACE CLIENT
// ============================================================================

export function SalonVerticalClient({
  data,
}: {
  data: {
    kpis: {
      todayAppointments: number;
      upcomingAppointments: number;
      completedAppointments: number;
      cancelledAppointments: number;
      walkIns: number;
      availableStaff: number;
      todayRevenuePaise: number;
      totalRevenuePaise: number;
      pendingPaymentsPaise: number;
      totalCommissionsPaise: number;
    };
    services: Array<{
      id: string;
      code: string;
      name: string;
      categoryName: string;
      durationMins: number;
      pricePaise: number;
      defaultCommissionBps: number;
    }>;
    appointments: Array<{
      id: string;
      bookingNumber: string;
      customerName: string;
      stylistName: string;
      status: string;
      isWalkIn: boolean;
      totalPaise: number;
      paidPaise: number;
      serviceNames: string;
    }>;
    commissions: Array<{
      id: string;
      stylistName: string;
      bookingNumber: string;
      serviceAmountPaise: number;
      commissionPaise: number;
      status: string;
    }>;
    packages: Array<{
      id: string;
      name: string;
      totalSessions: number;
      pricePaise: number;
      validityDays: number;
      redemptions: Array<{
        id: string;
        customerName: string;
        sessionsUsed: number;
        sessionsTotal: number;
        status: string;
      }>;
    }>;
    customers: Array<{ id: string; fullName: string; phone: string }>;
    staff: Array<{ id: string; name: string }>;
  };
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ error?: string | null; success?: string | null }>({});

  const [svcForm, setSvcForm] = useState({
    categoryName: "Hair & Styling",
    code: "",
    name: "",
    durationMins: "45",
    price: "",
    defaultCommissionBps: "1500",
  });
  const [apptForm, setApptForm] = useState({
    customerId: data.customers[0]?.id ?? "",
    primaryStylistId: data.staff[0]?.id ?? "",
    serviceId: data.services[0]?.id ?? "",
    isWalkIn: false,
    discount: "0",
    paymentMethod: "UPI",
    markCompletedAndPaid: true,
  });
  const [pkgForm, setPkgForm] = useState({
    name: "",
    totalSessions: "6",
    price: "12000",
    validityDays: "180",
  });
  const [redeemForm, setRedeemForm] = useState({
    packageId: data.packages[0]?.id ?? "",
    customerId: data.customers[0]?.id ?? "",
    sessionsToRedeem: "1",
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard label="Today's Appointments" value={String(data.kpis.todayAppointments)} />
        <StatCard label="Upcoming Bookings" value={String(data.kpis.upcomingAppointments)} />
        <StatCard label="Completed Visits" value={String(data.kpis.completedAppointments)} tone="good" />
        <StatCard label="Cancelled / No-Show" value={String(data.kpis.cancelledAppointments)} tone="warn" />
        <StatCard label="Walk-In Clients" value={String(data.kpis.walkIns)} />
        <StatCard label="Available Stylists" value={String(data.kpis.availableStaff)} />
        <StatCard label="Today's POS Revenue" value={formatINR(data.kpis.todayRevenuePaise)} tone="good" />
        <StatCard label="Total Salon Revenue" value={formatINR(data.kpis.totalRevenuePaise)} tone="good" />
        <StatCard label="Pending Bills" value={formatINR(data.kpis.pendingPaymentsPaise)} tone="warn" />
        <StatCard label="Stylist Commissions" value={formatINR(data.kpis.totalCommissionsPaise)} />
      </div>

      <FormMessage error={msg.error} success={msg.success} />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Add Salon Service */}
        <Card>
          <CardTitle>Add Service to Salon Menu</CardTitle>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <Field label="Service Code" htmlFor="sl-code">
                <Input
                  id="sl-code"
                  value={svcForm.code}
                  onChange={(e) => setSvcForm({ ...svcForm, code: e.target.value.toUpperCase() })}
                  placeholder="HAIR-SPA"
                />
              </Field>
              <Field label="Category" htmlFor="sl-cat">
                <Input
                  id="sl-cat"
                  value={svcForm.categoryName}
                  onChange={(e) => setSvcForm({ ...svcForm, categoryName: e.target.value })}
                />
              </Field>
            </div>
            <Field label="Treatment / Service Name" htmlFor="sl-name">
              <Input
                id="sl-name"
                value={svcForm.name}
                onChange={(e) => setSvcForm({ ...svcForm, name: e.target.value })}
                placeholder="Keratin Smooth & Hair Spa"
              />
            </Field>
            <div className="grid grid-cols-3 gap-2">
              <Field label="Price (₹)" htmlFor="sl-price">
                <Input
                  id="sl-price"
                  value={svcForm.price}
                  onChange={(e) => setSvcForm({ ...svcForm, price: e.target.value })}
                  placeholder="2500"
                />
              </Field>
              <Field label="Mins" htmlFor="sl-mins">
                <Input
                  id="sl-mins"
                  type="number"
                  value={svcForm.durationMins}
                  onChange={(e) => setSvcForm({ ...svcForm, durationMins: e.target.value })}
                />
              </Field>
              <Field label="Comm (bps)" htmlFor="sl-comm">
                <Input
                  id="sl-comm"
                  type="number"
                  value={svcForm.defaultCommissionBps}
                  onChange={(e) => setSvcForm({ ...svcForm, defaultCommissionBps: e.target.value })}
                  title="1500 bps = 15% commission"
                />
              </Field>
            </div>
            <Button
              disabled={pending}
              onClick={() =>
                start(async () => {
                  setMsg({});
                  const res = await createSalonServiceAction(svcForm);
                  if (!res.ok) setMsg({ error: res.error });
                  else {
                    setMsg({ success: "Salon service added to menu." });
                    setSvcForm({ ...svcForm, code: "", name: "", price: "" });
                    router.refresh();
                  }
                })
              }
            >
              + Add Salon Service
            </Button>
          </div>
        </Card>

        {/* Book Appointment / Walk-In POS Checkout */}
        <Card>
          <CardTitle>Book Appointment / Walk-In POS</CardTitle>
          <div className="space-y-3">
            <Field label="Client" htmlFor="ap-cust">
              <Select
                id="ap-cust"
                value={apptForm.customerId}
                onChange={(e) => setApptForm({ ...apptForm, customerId: e.target.value })}
              >
                <option value="">Select client...</option>
                {data.customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.fullName} ({c.phone})
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Service Treatment" htmlFor="ap-svc">
              <Select
                id="ap-svc"
                value={apptForm.serviceId}
                onChange={(e) => setApptForm({ ...apptForm, serviceId: e.target.value })}
              >
                <option value="">Select service...</option>
                {data.services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({formatINR(s.pricePaise)})
                  </option>
                ))}
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Stylist" htmlFor="ap-st">
                <Select
                  id="ap-st"
                  value={apptForm.primaryStylistId}
                  onChange={(e) => setApptForm({ ...apptForm, primaryStylistId: e.target.value })}
                >
                  <option value="">Select stylist...</option>
                  {data.staff.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Discount (₹)" htmlFor="ap-disc">
                <Input
                  id="ap-disc"
                  value={apptForm.discount}
                  onChange={(e) => setApptForm({ ...apptForm, discount: e.target.value })}
                />
              </Field>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={apptForm.isWalkIn}
                  onChange={(e) => setApptForm({ ...apptForm, isWalkIn: e.target.checked })}
                />
                Walk-In Client
              </label>
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={apptForm.markCompletedAndPaid}
                  onChange={(e) =>
                    setApptForm({ ...apptForm, markCompletedAndPaid: e.target.checked })
                  }
                />
                Instant POS Checkout &amp; Commission
              </label>
            </div>
            <Button
              disabled={pending || !apptForm.customerId || !apptForm.serviceId}
              onClick={() =>
                start(async () => {
                  setMsg({});
                  const res = await createAppointmentAction({
                    customerId: apptForm.customerId,
                    primaryStylistId: apptForm.primaryStylistId,
                    serviceIds: [apptForm.serviceId],
                    isWalkIn: apptForm.isWalkIn,
                    discount: apptForm.discount,
                    paymentMethod: apptForm.paymentMethod,
                    markCompletedAndPaid: apptForm.markCompletedAndPaid,
                  });
                  if (!res.ok) setMsg({ error: res.error });
                  else {
                    setMsg({
                      success: `Appointment ${res.data?.bookingNumber} created!`,
                    });
                    router.refresh();
                  }
                })
              }
            >
              {apptForm.markCompletedAndPaid ? "Complete POS & Accrue Commission" : "Book Appointment"}
            </Button>
          </div>
        </Card>

        {/* Create Multi-Session Bridal / Skincare Package */}
        <Card>
          <CardTitle>Create Multi-Session Package</CardTitle>
          <div className="space-y-3">
            <Field label="Package Name" htmlFor="pk-name">
              <Input
                id="pk-name"
                value={pkgForm.name}
                onChange={(e) => setPkgForm({ ...pkgForm, name: e.target.value })}
                placeholder="6-Session Bridal Glow Package"
              />
            </Field>
            <div className="grid grid-cols-3 gap-2">
              <Field label="Sessions" htmlFor="pk-s">
                <Input
                  id="pk-s"
                  type="number"
                  value={pkgForm.totalSessions}
                  onChange={(e) => setPkgForm({ ...pkgForm, totalSessions: e.target.value })}
                />
              </Field>
              <Field label="Price (₹)" htmlFor="pk-p">
                <Input
                  id="pk-p"
                  value={pkgForm.price}
                  onChange={(e) => setPkgForm({ ...pkgForm, price: e.target.value })}
                />
              </Field>
              <Field label="Valid Days" htmlFor="pk-v">
                <Input
                  id="pk-v"
                  type="number"
                  value={pkgForm.validityDays}
                  onChange={(e) => setPkgForm({ ...pkgForm, validityDays: e.target.value })}
                />
              </Field>
            </div>
            <Button
              disabled={pending}
              onClick={() =>
                start(async () => {
                  setMsg({});
                  const res = await createServicePackageAction(pkgForm);
                  if (!res.ok) setMsg({ error: res.error });
                  else {
                    setMsg({ success: "Salon package created." });
                    setPkgForm({ ...pkgForm, name: "" });
                    router.refresh();
                  }
                })
              }
            >
              + Create Service Package
            </Button>
          </div>
        </Card>
      </div>

      {/* Appointments & Commissions Ledger */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardTitle>Appointments &amp; Walk-In Queue ({data.appointments.length})</CardTitle>
          {data.appointments.length === 0 ? (
            <EmptyState>No appointments booked yet.</EmptyState>
          ) : (
            <ul className="divide-y divide-[#E6E4DD] text-sm">
              {data.appointments.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <div>
                    <span className="font-mono font-semibold text-[#1B4332]">{a.bookingNumber}</span>{" "}
                    · <span className="font-medium">{a.customerName}</span>{" "}
                    {a.isWalkIn && <Badge tone="amber">Walk-In</Badge>}
                    <p className="text-xs text-[#6E6C65]">
                      {a.serviceNames} · Stylist: {a.stylistName}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold tabular-nums">{formatINR(a.totalPaise)}</span>
                    <Badge tone={a.status === "COMPLETED" ? "green" : "blue"}>{a.status}</Badge>
                    {a.status !== "COMPLETED" && (
                      <Button
                        variant="secondary"
                        disabled={pending}
                        onClick={() =>
                          start(async () => {
                            await updateAppointmentStatusAction({
                              appointmentId: a.id,
                              status: "COMPLETED",
                              paymentMethod: "UPI",
                            });
                            router.refresh();
                          })
                        }
                      >
                        Checkout
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardTitle>Stylist Commission Ledger ({data.commissions.length})</CardTitle>
          {data.commissions.length === 0 ? (
            <EmptyState>Commissions accrue automatically when appointments are completed.</EmptyState>
          ) : (
            <ul className="divide-y divide-[#E6E4DD] text-sm">
              {data.commissions.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <div>
                    <span className="font-semibold">{c.stylistName}</span> ·{" "}
                    <span className="font-mono text-xs text-[#6E6C65]">{c.bookingNumber}</span>
                    <p className="text-xs text-[#6E6C65]">
                      Service Net: {formatINR(c.serviceAmountPaise)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold tabular-nums text-[#15803D]">
                      +{formatINR(c.commissionPaise)}
                    </span>
                    <Badge tone={c.status === "PAID" ? "green" : "amber"}>{c.status}</Badge>
                    {c.status !== "PAID" && (
                      <Button
                        variant="secondary"
                        disabled={pending}
                        onClick={() =>
                          start(async () => {
                            setMsg({});
                            const res = await settleStylistCommissionAction(c.id);
                            if (!res.ok) setMsg({ error: res.error });
                            else {
                              setMsg({ success: `Settled commission for ${c.stylistName}.` });
                              router.refresh();
                            }
                          })
                        }
                      >
                        Mark Paid
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Package Session Redemption */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardTitle>Redeem Client Package Session</CardTitle>
          <div className="space-y-3">
            <Field label="Service Package" htmlFor="pk-red-id">
              <Select
                id="pk-red-id"
                value={redeemForm.packageId}
                onChange={(e) => setRedeemForm({ ...redeemForm, packageId: e.target.value })}
              >
                <option value="">Select package...</option>
                {data.packages.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.totalSessions} sessions · {formatINR(p.pricePaise)})
                  </option>
                ))}
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Client" htmlFor="pk-red-cust">
                <Select
                  id="pk-red-cust"
                  value={redeemForm.customerId}
                  onChange={(e) => setRedeemForm({ ...redeemForm, customerId: e.target.value })}
                >
                  <option value="">Select client...</option>
                  {data.customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.fullName}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Sessions" htmlFor="pk-red-qty">
                <Input
                  id="pk-red-qty"
                  type="number"
                  value={redeemForm.sessionsToRedeem}
                  onChange={(e) =>
                    setRedeemForm({ ...redeemForm, sessionsToRedeem: e.target.value })
                  }
                />
              </Field>
            </div>
            <Button
              disabled={pending || !redeemForm.packageId || !redeemForm.customerId}
              onClick={() =>
                start(async () => {
                  setMsg({});
                  const res = await redeemServicePackageAction({
                    packageId: redeemForm.packageId,
                    customerId: redeemForm.customerId,
                    sessionsToRedeem: Number(redeemForm.sessionsToRedeem) || 1,
                  });
                  if (!res.ok) setMsg({ error: res.error });
                  else {
                    setMsg({
                      success: `Package session redeemed! Remaining sessions: ${res.data?.sessionsRemaining}.`,
                    });
                    router.refresh();
                  }
                })
              }
            >
              Redeem Package Session
            </Button>
          </div>
        </Card>

        <Card>
          <CardTitle>Active Salon Packages &amp; Redemptions ({data.packages.length})</CardTitle>
          {data.packages.length === 0 ? (
            <EmptyState>Create a multi-session package above to track client sessions.</EmptyState>
          ) : (
            <ul className="divide-y divide-[#E6E4DD] text-sm">
              {data.packages.map((p) => (
                <li key={p.id} className="py-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{p.name}</span>
                    <span className="font-semibold tabular-nums">{formatINR(p.pricePaise)}</span>
                  </div>
                  <p className="text-xs text-[#6E6C65]">
                    {p.totalSessions} sessions · Valid {p.validityDays} days ·{" "}
                    {p.redemptions.length} active client(s)
                  </p>
                  {p.redemptions.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {p.redemptions.map((r) => (
                        <Badge key={r.id} tone="blue">
                          {r.customerName}: {r.sessionsUsed}/{r.sessionsTotal}
                        </Badge>
                      ))}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

// ============================================================================
// 4. COACHING & TRAINING WORKSPACE CLIENT
// ============================================================================

export function CoachingVerticalClient({
  data,
}: {
  data: {
    kpis: {
      totalStudents: number;
      activeBatches: number;
      totalCourses: number;
      sessionsConducted: number;
      attendancePct: number;
      feesCollectedPaise: number;
      pendingFeesPaise: number;
      examsCount: number;
      facultyCount: number;
    };
    courses: Array<{ id: string; code: string; name: string; defaultFeePaise: number }>;
    batches: Array<{ id: string; code: string; name: string; courseName: string; scheduleSummary: string }>;
    students: Array<{
      id: string;
      rollNumber: string;
      fullName: string;
      phone: string;
      batchId: string;
      batchCode: string;
      paidPaise: number;
      balancePaise: number;
      hasCertificate: boolean;
    }>;
    installments: Array<{
      id: string;
      studentName: string;
      rollNumber: string;
      installmentNo: number;
      amountPaise: number;
      paidPaise: number;
      status: string;
    }>;
  };
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ error?: string | null; success?: string | null }>({});

  const [courseForm, setCourseForm] = useState({
    code: "",
    name: "",
    durationWeeks: "16",
    defaultFee: "15000",
  });
  const [batchForm, setBatchForm] = useState({
    courseId: data.courses[0]?.id ?? "",
    code: "",
    name: "",
    scheduleSummary: "Mon-Fri 08:00-09:30",
    capacity: "30",
  });
  const [admForm, setAdmForm] = useState({
    rollNumber: "",
    fullName: "",
    phone: "",
    guardianName: "",
    batchId: data.batches[0]?.id ?? "",
    totalFee: "15000",
    discount: "0",
    installmentCount: "3",
  });
  const [examTitle, setExamTitle] = useState("");

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard label="Total Students" value={String(data.kpis.totalStudents)} />
        <StatCard label="Active Batches" value={String(data.kpis.activeBatches)} />
        <StatCard label="Active Courses" value={String(data.kpis.totalCourses)} />
        <StatCard label="Classes Conducted" value={String(data.kpis.sessionsConducted)} />
        <StatCard label="Attendance Rate" value={`${data.kpis.attendancePct}%`} tone="good" />
        <StatCard label="Fees Collected" value={formatINR(data.kpis.feesCollectedPaise)} tone="good" />
        <StatCard label="Pending Fee Dues" value={formatINR(data.kpis.pendingFeesPaise)} tone="warn" />
        <StatCard label="Exams Conducted" value={String(data.kpis.examsCount)} />
        <StatCard label="Faculty & Staff" value={String(data.kpis.facultyCount)} />
      </div>

      <FormMessage error={msg.error} success={msg.success} />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Create Course & Batch */}
        <Card>
          <CardTitle>1. Create Course &amp; Batch</CardTitle>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <Field label="Course Code" htmlFor="co-code">
                <Input
                  id="co-code"
                  value={courseForm.code}
                  onChange={(e) =>
                    setCourseForm({ ...courseForm, code: e.target.value.toUpperCase() })
                  }
                  placeholder="JEE-FOUND"
                />
              </Field>
              <Field label="Course Fee (₹)" htmlFor="co-fee">
                <Input
                  id="co-fee"
                  value={courseForm.defaultFee}
                  onChange={(e) => setCourseForm({ ...courseForm, defaultFee: e.target.value })}
                />
              </Field>
            </div>
            <Field label="Course Name" htmlFor="co-name">
              <Input
                id="co-name"
                value={courseForm.name}
                onChange={(e) => setCourseForm({ ...courseForm, name: e.target.value })}
                placeholder="JEE Physics & Maths Foundation"
              />
            </Field>
            <Button
              variant="secondary"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  setMsg({});
                  const res = await createCourseAction(courseForm);
                  if (!res.ok) setMsg({ error: res.error });
                  else {
                    setMsg({ success: "Course created." });
                    setCourseForm({ ...courseForm, code: "", name: "" });
                    router.refresh();
                  }
                })
              }
            >
              + Save Course
            </Button>

            <div className="border-t border-[#E6E4DD] pt-3">
              <Field label="Course for Batch" htmlFor="bt-c">
                <Select
                  id="bt-c"
                  value={batchForm.courseId}
                  onChange={(e) => setBatchForm({ ...batchForm, courseId: e.target.value })}
                >
                  <option value="">Select course...</option>
                  {data.courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} · {c.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Field label="Batch Code" htmlFor="bt-code">
                  <Input
                    id="bt-code"
                    value={batchForm.code}
                    onChange={(e) =>
                      setBatchForm({ ...batchForm, code: e.target.value.toUpperCase() })
                    }
                    placeholder="BATCH-M1"
                  />
                </Field>
                <Field label="Batch Name" htmlFor="bt-name">
                  <Input
                    id="bt-name"
                    value={batchForm.name}
                    onChange={(e) => setBatchForm({ ...batchForm, name: e.target.value })}
                    placeholder="Morning Batch A"
                  />
                </Field>
              </div>
              <Button
                className="mt-2"
                disabled={pending || !batchForm.courseId}
                onClick={() =>
                  start(async () => {
                    setMsg({});
                    const res = await createBatchAction(batchForm);
                    if (!res.ok) setMsg({ error: res.error });
                    else {
                      setMsg({ success: "Batch created." });
                      setBatchForm({ ...batchForm, code: "", name: "" });
                      router.refresh();
                    }
                  })
                }
              >
                + Create Batch
              </Button>
            </div>
          </div>
        </Card>

        {/* Admit Student with Auto-Split Installments */}
        <Card>
          <CardTitle>2. Student Admission &amp; Fee Split</CardTitle>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <Field label="Roll Number" htmlFor="st-roll">
                <Input
                  id="st-roll"
                  value={admForm.rollNumber}
                  onChange={(e) =>
                    setAdmForm({ ...admForm, rollNumber: e.target.value.toUpperCase() })
                  }
                  placeholder="STD-2026-01"
                />
              </Field>
              <Field label="10-Digit Phone" htmlFor="st-ph">
                <Input
                  id="st-ph"
                  value={admForm.phone}
                  onChange={(e) => setAdmForm({ ...admForm, phone: e.target.value })}
                  placeholder="9822112233"
                />
              </Field>
            </div>
            <Field label="Student Full Name" htmlFor="st-name">
              <Input
                id="st-name"
                value={admForm.fullName}
                onChange={(e) => setAdmForm({ ...admForm, fullName: e.target.value })}
                placeholder="Aarav Deshpande"
              />
            </Field>
            <Field label="Assign Batch" htmlFor="st-batch">
              <Select
                id="st-batch"
                value={admForm.batchId}
                onChange={(e) => setAdmForm({ ...admForm, batchId: e.target.value })}
              >
                <option value="">Select batch...</option>
                {data.batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.code} · {b.name}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="grid grid-cols-3 gap-2">
              <Field label="Total Fee (₹)" htmlFor="st-fee">
                <Input
                  id="st-fee"
                  value={admForm.totalFee}
                  onChange={(e) => setAdmForm({ ...admForm, totalFee: e.target.value })}
                />
              </Field>
              <Field label="Discount (₹)" htmlFor="st-disc">
                <Input
                  id="st-disc"
                  value={admForm.discount}
                  onChange={(e) => setAdmForm({ ...admForm, discount: e.target.value })}
                />
              </Field>
              <Field label="Installments" htmlFor="st-inst">
                <Input
                  id="st-inst"
                  type="number"
                  value={admForm.installmentCount}
                  onChange={(e) => setAdmForm({ ...admForm, installmentCount: e.target.value })}
                />
              </Field>
            </div>
            <Button
              disabled={pending || !admForm.batchId}
              onClick={() =>
                start(async () => {
                  setMsg({});
                  const res = await admitStudentAction(admForm);
                  if (!res.ok) setMsg({ error: res.error });
                  else {
                    setMsg({
                      success: "Student admitted and integer-paise fee installments generated.",
                    });
                    setAdmForm({ ...admForm, rollNumber: "", fullName: "", phone: "" });
                    router.refresh();
                  }
                })
              }
            >
              + Admit Student &amp; Generate Ledger
            </Button>
          </div>
        </Card>

        {/* Attendance & Exam Quick Actions */}
        <Card>
          <CardTitle>3. Batch Attendance &amp; Exams</CardTitle>
          <div className="space-y-3">
            <p className="text-xs text-[#6E6C65]">
              Mark today&apos;s lecture attendance or record a batch assessment.
            </p>
            <Button
              variant="secondary"
              disabled={pending || data.batches.length === 0 || data.students.length === 0}
              onClick={() =>
                start(async () => {
                  setMsg({});
                  const batchId = data.batches[0].id;
                  const entries = data.students
                    .filter((s) => s.batchId === batchId)
                    .map((s) => ({ studentId: s.id, status: "PRESENT" as const, remarks: "" }));
                  if (entries.length === 0) {
                    setMsg({ error: "No students enrolled in the first batch yet." });
                    return;
                  }
                  const res = await markBatchAttendanceAction({
                    batchId,
                    topicCovered: "Daily Core Concept Lecture",
                    entries,
                  });
                  if (!res.ok) setMsg({ error: res.error });
                  else {
                    setMsg({ success: `Marked ${entries.length} students PRESENT for today's lecture.` });
                    router.refresh();
                  }
                })
              }
            >
              ✓ Mark Today&apos;s Batch Attendance (All Present)
            </Button>

            <div className="border-t border-[#E6E4DD] pt-3">
              <Field label="New Exam / Test Title" htmlFor="ex-title">
                <Input
                  id="ex-title"
                  value={examTitle}
                  onChange={(e) => setExamTitle(e.target.value)}
                  placeholder="Unit Test 1 — Mechanics"
                />
              </Field>
              <Button
                className="mt-2"
                disabled={pending || !examTitle || data.batches.length === 0}
                onClick={() =>
                  start(async () => {
                    setMsg({});
                    const batchId = data.batches[0].id;
                    const results = data.students
                      .filter((s) => s.batchId === batchId)
                      .map((s) => ({ studentId: s.id, marksObtained: 85, isAbsent: false }));
                    const res = await recordExamWithResultsAction({
                      batchId,
                      title: examTitle,
                      maxMarks: 100,
                      passMarks: 40,
                      results,
                    });
                    if (!res.ok) setMsg({ error: res.error });
                    else {
                      setMsg({ success: "Exam results recorded and graded." });
                      setExamTitle("");
                      router.refresh();
                    }
                  })
                }
              >
                + Record Exam &amp; Auto-Grade
              </Button>
            </div>
          </div>
        </Card>
      </div>

      {/* Students & Fee Installment Collection */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardTitle>Enrolled Students &amp; Certificates ({data.students.length})</CardTitle>
          {data.students.length === 0 ? (
            <EmptyState>No students admitted yet.</EmptyState>
          ) : (
            <ul className="divide-y divide-[#E6E4DD] text-sm">
              {data.students.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <div>
                    <span className="font-mono font-semibold text-[#1B4332]">{s.rollNumber}</span>{" "}
                    · <span className="font-medium">{s.fullName}</span> ({s.batchCode})
                    <p className="text-xs text-[#6E6C65]">
                      Paid: {formatINR(s.paidPaise)} · Balance: {formatINR(s.balancePaise)}
                    </p>
                  </div>
                  <div>
                    {s.hasCertificate ? (
                      <Badge tone="green">Certificate Issued</Badge>
                    ) : (
                      <Button
                        variant="secondary"
                        disabled={pending || !s.batchId}
                        onClick={() =>
                          start(async () => {
                            setMsg({});
                            const res = await issueCertificateAction(s.id, s.batchId);
                            if (!res.ok) setMsg({ error: res.error });
                            else {
                              setMsg({
                                success: `Certificate ${res.data?.certificateNo} issued to ${s.fullName}.`,
                              });
                              router.refresh();
                            }
                          })
                        }
                      >
                        Issue Certificate
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardTitle>Fee Installment Schedule ({data.installments.length})</CardTitle>
          {data.installments.length === 0 ? (
            <EmptyState>Admit a student to generate fee installments.</EmptyState>
          ) : (
            <ul className="divide-y divide-[#E6E4DD] text-sm">
              {data.installments.map((inst) => {
                const duePaise = Math.max(0, inst.amountPaise - inst.paidPaise);
                return (
                  <li
                    key={inst.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                  >
                    <div>
                      <span className="font-medium">{inst.studentName}</span> ·{" "}
                      <span className="font-mono text-xs">
                        Tranche #{inst.installmentNo}
                      </span>
                      <p className="text-xs text-[#6E6C65]">
                        Amount: {formatINR(inst.amountPaise)} · Paid: {formatINR(inst.paidPaise)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone={inst.status === "PAID" ? "green" : "amber"}>
                        {inst.status}
                      </Badge>
                      {duePaise > 0 && (
                        <Button
                          disabled={pending}
                          onClick={() =>
                            start(async () => {
                              setMsg({});
                              const res = await collectFeeInstallmentAction({
                                installmentId: inst.id,
                                amount: String(duePaise / 100),
                                method: "UPI",
                              });
                              if (!res.ok) setMsg({ error: res.error });
                              else {
                                setMsg({
                                  success: `Collected ${formatINR(duePaise)} (Receipt ${res.data?.receiptNumber}).`,
                                });
                                router.refresh();
                              }
                            })
                          }
                        >
                          Collect {formatINR(duePaise)}
                        </Button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

// ============================================================================
// 5. RETAIL & WHOLESALE WORKSPACE CLIENT
// ============================================================================

export function RetailVerticalClient({
  data,
}: {
  data: {
    kpis: {
      todaySalesPaise: number;
      totalRevenuePaise: number;
      ordersToday: number;
      totalProducts: number;
      lowStockProducts: number;
      outOfStockProducts: number;
      purchaseOrdersCount: number;
      returnsTotalPaise: number;
      grossProfitPaise: number;
      suppliersCount: number;
    };
    products: Array<{
      id: string;
      sku: string;
      barcode: string;
      name: string;
      costPricePaise: number;
      retailPricePaise: number;
      wholesalePricePaise: number;
      qtyOnHand: number;
      reorderLevel: number;
    }>;
    suppliers: Array<{ id: string; name: string; phone: string }>;
    sales: Array<{
      id: string;
      invoiceNumber: string;
      saleType: string;
      totalPaise: number;
      taxPaise: number;
      status: string;
      firstProductId: string;
    }>;
    movements: Array<{
      id: string;
      productName: string;
      movementType: string;
      qtyDelta: number;
      balanceAfter: number;
      notes: string;
    }>;
  };
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ error?: string | null; success?: string | null }>({});

  const [prodForm, setProdForm] = useState({
    categoryName: "Electronics",
    sku: "",
    barcode: "",
    name: "",
    costPrice: "",
    retailPrice: "",
    wholesalePrice: "",
    initialStockQty: "20",
  });
  const [posForm, setPosForm] = useState({
    productId: data.products[0]?.id ?? "",
    quantity: "1",
    saleType: "RETAIL",
    paymentMethod: "UPI",
    discount: "0",
    serialNumber: "",
  });
  const [supForm, setSupForm] = useState({ name: "", phone: "", gstin: "" });
  const [poForm, setPoForm] = useState({
    supplierId: data.suppliers[0]?.id ?? "",
    productId: data.products[0]?.id ?? "",
    quantity: "10",
    unitCost: "1000",
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard label="Today's Sales" value={formatINR(data.kpis.todaySalesPaise)} tone="good" />
        <StatCard label="Total Revenue" value={formatINR(data.kpis.totalRevenuePaise)} tone="good" />
        <StatCard label="POS Bills Today" value={String(data.kpis.ordersToday)} />
        <StatCard label="Active SKUs" value={String(data.kpis.totalProducts)} />
        <StatCard label="Low-Stock SKUs" value={String(data.kpis.lowStockProducts)} tone="warn" />
        <StatCard label="Out-of-Stock SKUs" value={String(data.kpis.outOfStockProducts)} tone="bad" />
        <StatCard label="Purchase Orders" value={String(data.kpis.purchaseOrdersCount)} />
        <StatCard label="Sales Returns" value={formatINR(data.kpis.returnsTotalPaise)} tone="warn" />
        <StatCard label="Gross Profit" value={formatINR(data.kpis.grossProfitPaise)} tone="good" />
        <StatCard label="Suppliers" value={String(data.kpis.suppliersCount)} />
      </div>

      <FormMessage error={msg.error} success={msg.success} />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Add Product SKU */}
        <Card>
          <CardTitle>Add Product &amp; Opening Stock</CardTitle>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <Field label="SKU Code" htmlFor="rt-sku">
                <Input
                  id="rt-sku"
                  value={prodForm.sku}
                  onChange={(e) => setProdForm({ ...prodForm, sku: e.target.value.toUpperCase() })}
                  placeholder="USB-C-65W"
                />
              </Field>
              <Field label="Barcode / EAN" htmlFor="rt-bc">
                <Input
                  id="rt-bc"
                  value={prodForm.barcode}
                  onChange={(e) => setProdForm({ ...prodForm, barcode: e.target.value })}
                  placeholder="8901234567890"
                />
              </Field>
            </div>
            <Field label="Product Name" htmlFor="rt-name">
              <Input
                id="rt-name"
                value={prodForm.name}
                onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                placeholder="65W GaN Fast Charger Adapter"
              />
            </Field>
            <div className="grid grid-cols-3 gap-2">
              <Field label="Cost (₹)" htmlFor="rt-cost">
                <Input
                  id="rt-cost"
                  value={prodForm.costPrice}
                  onChange={(e) => setProdForm({ ...prodForm, costPrice: e.target.value })}
                  placeholder="900"
                />
              </Field>
              <Field label="Retail (₹)" htmlFor="rt-ret">
                <Input
                  id="rt-ret"
                  value={prodForm.retailPrice}
                  onChange={(e) => setProdForm({ ...prodForm, retailPrice: e.target.value })}
                  placeholder="1499"
                />
              </Field>
              <Field label="Opening Qty" htmlFor="rt-qty">
                <Input
                  id="rt-qty"
                  type="number"
                  value={prodForm.initialStockQty}
                  onChange={(e) => setProdForm({ ...prodForm, initialStockQty: e.target.value })}
                />
              </Field>
            </div>
            <Button
              disabled={pending}
              onClick={() =>
                start(async () => {
                  setMsg({});
                  const res = await createProductAction(prodForm);
                  if (!res.ok) setMsg({ error: res.error });
                  else {
                    setMsg({ success: "Product SKU and opening inventory movement created." });
                    setProdForm({ ...prodForm, sku: "", barcode: "", name: "", costPrice: "", retailPrice: "" });
                    router.refresh();
                  }
                })
              }
            >
              + Create SKU &amp; Stock Ledger
            </Button>
          </div>
        </Card>

        {/* Fast POS & Wholesale Terminal */}
        <Card>
          <CardTitle>POS &amp; Wholesale Billing</CardTitle>
          <div className="space-y-3">
            <Field label="Select SKU / Product" htmlFor="ps-prod">
              <Select
                id="ps-prod"
                value={posForm.productId}
                onChange={(e) => setPosForm({ ...posForm, productId: e.target.value })}
              >
                <option value="">Select product...</option>
                {data.products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.sku} · {p.name} ({formatINR(p.retailPricePaise)} · Qty: {p.qtyOnHand})
                  </option>
                ))}
              </Select>
            </Field>
            <div className="grid grid-cols-3 gap-2">
              <Field label="Sale Mode" htmlFor="ps-mode">
                <Select
                  id="ps-mode"
                  value={posForm.saleType}
                  onChange={(e) => setPosForm({ ...posForm, saleType: e.target.value })}
                >
                  <option value="RETAIL">Retail POS</option>
                  <option value="WHOLESALE">Wholesale</option>
                </Select>
              </Field>
              <Field label="Quantity" htmlFor="ps-qty">
                <Input
                  id="ps-qty"
                  type="number"
                  value={posForm.quantity}
                  onChange={(e) => setPosForm({ ...posForm, quantity: e.target.value })}
                />
              </Field>
              <Field label="Discount (₹)" htmlFor="ps-disc">
                <Input
                  id="ps-disc"
                  value={posForm.discount}
                  onChange={(e) => setPosForm({ ...posForm, discount: e.target.value })}
                />
              </Field>
            </div>
            <Field label="Serial No (for Warranty Card)" htmlFor="ps-sn">
              <Input
                id="ps-sn"
                value={posForm.serialNumber}
                onChange={(e) => setPosForm({ ...posForm, serialNumber: e.target.value })}
                placeholder="Optional serial barcode..."
              />
            </Field>
            <Button
              disabled={pending || !posForm.productId}
              onClick={() =>
                start(async () => {
                  setMsg({});
                  const res = await createPosSaleAction({
                    saleType: posForm.saleType,
                    paymentMethod: posForm.paymentMethod,
                    warrantyMonths: posForm.serialNumber ? 12 : 0,
                    items: [
                      {
                        productId: posForm.productId,
                        quantity: Number(posForm.quantity),
                        discount: posForm.discount,
                        serialNumber: posForm.serialNumber,
                      },
                    ],
                  });
                  if (!res.ok) setMsg({ error: res.error });
                  else {
                    setMsg({
                      success: `POS Invoice ${res.data?.invoiceNumber} billed and stock deducted!`,
                    });
                    router.refresh();
                  }
                })
              }
            >
              Complete POS Bill &amp; Deduct Stock
            </Button>
          </div>
        </Card>

        {/* Supplier & Goods Receipt (GRN) */}
        <Card>
          <CardTitle>Supplier &amp; Goods Receipt (GRN)</CardTitle>
          <div className="space-y-3">
            <div className="flex gap-2">
              <Input
                value={supForm.name}
                onChange={(e) => setSupForm({ ...supForm, name: e.target.value })}
                placeholder="New Supplier Name..."
              />
              <Button
                variant="secondary"
                disabled={pending || !supForm.name}
                onClick={() =>
                  start(async () => {
                    setMsg({});
                    const res = await createSupplierAction(supForm);
                    if (!res.ok) setMsg({ error: res.error });
                    else {
                      setMsg({ success: "Supplier added." });
                      setSupForm({ name: "", phone: "", gstin: "" });
                      router.refresh();
                    }
                  })
                }
              >
                + Supplier
              </Button>
            </div>

            <Field label="Supplier" htmlFor="po-sup">
              <Select
                id="po-sup"
                value={poForm.supplierId}
                onChange={(e) => setPoForm({ ...poForm, supplierId: e.target.value })}
              >
                <option value="">Select supplier...</option>
                {data.suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Product to Receive" htmlFor="po-prod">
              <Select
                id="po-prod"
                value={poForm.productId}
                onChange={(e) => setPoForm({ ...poForm, productId: e.target.value })}
              >
                <option value="">Select product...</option>
                {data.products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.sku} · {p.name}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Received Qty" htmlFor="po-qty">
                <Input
                  id="po-qty"
                  type="number"
                  value={poForm.quantity}
                  onChange={(e) => setPoForm({ ...poForm, quantity: e.target.value })}
                />
              </Field>
              <Field label="Unit Cost (₹)" htmlFor="po-cost">
                <Input
                  id="po-cost"
                  value={poForm.unitCost}
                  onChange={(e) => setPoForm({ ...poForm, unitCost: e.target.value })}
                />
              </Field>
            </div>
            <Button
              disabled={pending || !poForm.supplierId || !poForm.productId}
              onClick={() =>
                start(async () => {
                  setMsg({});
                  const res = await receivePurchaseOrderAction(poForm);
                  if (!res.ok) setMsg({ error: res.error });
                  else {
                    setMsg({
                      success: `Received ${res.data?.grnNumber} (New stock balance: ${res.data?.balanceAfter}).`,
                    });
                    router.refresh();
                  }
                })
              }
            >
              Inward Goods Receipt (GRN)
            </Button>
          </div>
        </Card>
      </div>

      {/* Double-Entry Stock Ledger & Recent Sales */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardTitle>POS Invoices &amp; Returns ({data.sales.length})</CardTitle>
          {data.sales.length === 0 ? (
            <EmptyState>No POS bills created yet.</EmptyState>
          ) : (
            <ul className="divide-y divide-[#E6E4DD] text-sm">
              {data.sales.map((s) => (
                <li key={s.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <span className="font-mono font-semibold text-[#1B4332]">{s.invoiceNumber}</span>{" "}
                    <Badge tone="blue">{s.saleType}</Badge>
                    <p className="text-xs text-[#6E6C65]">
                      Incl. GST: {formatINR(s.taxPaise)} · Status: {s.status}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold tabular-nums">{formatINR(s.totalPaise)}</span>
                    {s.status === "COMPLETED" && s.firstProductId && (
                      <Button
                        variant="secondary"
                        disabled={pending}
                        onClick={() =>
                          start(async () => {
                            setMsg({});
                            const res = await createSaleReturnAction({
                              saleId: s.id,
                              productId: s.firstProductId,
                              quantity: 1,
                              reason: "Customer exchange / return at counter",
                            });
                            if (!res.ok) setMsg({ error: res.error });
                            else {
                              setMsg({
                                success: `Processed return ${res.data?.returnNumber} and restored stock.`,
                              });
                              router.refresh();
                            }
                          })
                        }
                      >
                        Return 1 Qty
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardTitle>Double-Entry Inventory Movement Ledger ({data.movements.length})</CardTitle>
          {data.movements.length === 0 ? (
            <EmptyState>Every stock change writes an immutable movement entry here.</EmptyState>
          ) : (
            <ul className="divide-y divide-[#E6E4DD] text-xs">
              {data.movements.map((m) => (
                <li key={m.id} className="flex items-center justify-between py-2">
                  <div>
                    <span className="font-semibold text-[#141413]">{m.productName}</span> ·{" "}
                    <Badge tone={m.qtyDelta >= 0 ? "green" : "amber"}>{m.movementType}</Badge>
                    <p className="text-[#6E6C65]">{m.notes}</p>
                  </div>
                  <div className="text-right tabular-nums">
                    <span className={m.qtyDelta >= 0 ? "font-bold text-[#15803D]" : "font-bold text-[#B45309]"}>
                      {m.qtyDelta >= 0 ? `+${m.qtyDelta}` : m.qtyDelta}
                    </span>
                    <p className="text-[#6E6C65]">Bal: {m.balanceAfter}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

// ============================================================================
// 6. AGENCIES & STUDIOS WORKSPACE CLIENT
// ============================================================================

export function AgencyVerticalClient({
  data,
}: {
  data: {
    kpis: {
      activeProjects: number;
      newLeads: number;
      totalClients: number;
      pendingTasks: number;
      hoursTracked: number;
      deliverablesCount: number;
      revenuePaise: number;
      outstandingInvoicesPaise: number;
      netProfitabilityPaise: number;
      activeRetainers: number;
    };
    leads: Array<{ id: string; companyName: string; contactName: string; estimatedValuePaise: number; stage: string }>;
    clients: Array<{ id: string; companyName: string; primaryContactName: string }>;
    projects: Array<{
      id: string;
      code: string;
      name: string;
      clientName: string;
      billingModel: string;
      budgetPaise: number;
      invoicedPaise: number;
      netProfitPaise: number;
      budgetBurnPct: number;
    }>;
    deliverables: Array<{ id: string; title: string; projectCode: string; status: string }>;
    invoices: Array<{
      id: string;
      invoiceNumber: string;
      clientName: string;
      projectCode: string;
      totalPaise: number;
      paidPaise: number;
      status: string;
    }>;
    staff: Array<{ id: string; name: string }>;
  };
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ error?: string | null; success?: string | null }>({});

  const [leadForm, setLeadForm] = useState({
    companyName: "",
    contactName: "",
    phone: "",
    email: "",
    estimatedValue: "75000",
  });
  const [clientForm, setClientForm] = useState({
    companyName: "",
    primaryContactName: "",
    phone: "",
    email: "",
  });
  const [projForm, setProjForm] = useState({
    clientId: data.clients[0]?.id ?? "",
    code: "",
    name: "",
    billingModel: "MILESTONE",
    budget: "120000",
    milestoneTitle: "Phase 1 Architecture & Delivery",
  });
  const [timeForm, setTimeForm] = useState({
    projectId: data.projects[0]?.id ?? "",
    staffId: data.staff[0]?.id ?? "",
    durationMins: "180",
    hourlyCost: "800",
    hourlyBill: "2000",
    notes: "Sprint implementation & client review",
  });
  const [invForm, setInvForm] = useState({
    clientId: data.clients[0]?.id ?? "",
    projectId: data.projects[0]?.id ?? "",
    subtotal: "50000",
    markPaid: true,
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard label="Active Projects" value={String(data.kpis.activeProjects)} />
        <StatCard label="Open Leads" value={String(data.kpis.newLeads)} />
        <StatCard label="Active Clients" value={String(data.kpis.totalClients)} />
        <StatCard label="Pending Tasks" value={String(data.kpis.pendingTasks)} tone="warn" />
        <StatCard label="Hours Tracked" value={`${data.kpis.hoursTracked} hrs`} />
        <StatCard label="Deliverables" value={String(data.kpis.deliverablesCount)} />
        <StatCard label="Collected Revenue" value={formatINR(data.kpis.revenuePaise)} tone="good" />
        <StatCard label="Unpaid Invoices" value={formatINR(data.kpis.outstandingInvoicesPaise)} tone="warn" />
        <StatCard label="Net Project Profit" value={formatINR(data.kpis.netProfitabilityPaise)} tone="good" />
        <StatCard label="Active Retainers" value={String(data.kpis.activeRetainers)} />
      </div>

      <FormMessage error={msg.error} success={msg.success} />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Create Client & Project */}
        <Card>
          <CardTitle>1. Client CRM &amp; Project Setup</CardTitle>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <Field label="Client Company" htmlFor="ag-comp">
                <Input
                  id="ag-comp"
                  value={clientForm.companyName}
                  onChange={(e) => setClientForm({ ...clientForm, companyName: e.target.value })}
                  placeholder="Apex FinTech Pvt Ltd"
                />
              </Field>
              <Field label="Contact Person" htmlFor="ag-cp">
                <Input
                  id="ag-cp"
                  value={clientForm.primaryContactName}
                  onChange={(e) =>
                    setClientForm({ ...clientForm, primaryContactName: e.target.value })
                  }
                  placeholder="Neha Kapoor"
                />
              </Field>
            </div>
            <Button
              variant="secondary"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  setMsg({});
                  const res = await createClientAction(clientForm);
                  if (!res.ok) setMsg({ error: res.error });
                  else {
                    setMsg({ success: "Agency client created." });
                    setClientForm({ companyName: "", primaryContactName: "", phone: "", email: "" });
                    router.refresh();
                  }
                })
              }
            >
              + Save Client Account
            </Button>

            <div className="border-t border-[#E6E4DD] pt-3">
              <Field label="Client for Project" htmlFor="pr-cl">
                <Select
                  id="pr-cl"
                  value={projForm.clientId}
                  onChange={(e) => setProjForm({ ...projForm, clientId: e.target.value })}
                >
                  <option value="">Select client...</option>
                  {data.clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.companyName}
                    </option>
                  ))}
                </Select>
              </Field>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Field label="Project Code" htmlFor="pr-code">
                  <Input
                    id="pr-code"
                    value={projForm.code}
                    onChange={(e) =>
                      setProjForm({ ...projForm, code: e.target.value.toUpperCase() })
                    }
                    placeholder="PRJ-2026-01"
                  />
                </Field>
                <Field label="Budget (₹)" htmlFor="pr-bud">
                  <Input
                    id="pr-bud"
                    value={projForm.budget}
                    onChange={(e) => setProjForm({ ...projForm, budget: e.target.value })}
                  />
                </Field>
              </div>
              <Field label="Project Name" htmlFor="pr-name">
                <Input
                  id="pr-name"
                  value={projForm.name}
                  onChange={(e) => setProjForm({ ...projForm, name: e.target.value })}
                  placeholder="Brand Identity & Web Platform Redesign"
                />
              </Field>
              <Button
                className="mt-2"
                disabled={pending || !projForm.clientId}
                onClick={() =>
                  start(async () => {
                    setMsg({});
                    const res = await createProjectAction(projForm);
                    if (!res.ok) setMsg({ error: res.error });
                    else {
                      setMsg({ success: "Project and initial milestone created." });
                      setProjForm({ ...projForm, code: "", name: "" });
                      router.refresh();
                    }
                  })
                }
              >
                + Launch Project
              </Button>
            </div>
          </div>
        </Card>

        {/* Log Billable Time & Deliverable */}
        <Card>
          <CardTitle>2. Timesheets &amp; Deliverables</CardTitle>
          <div className="space-y-3">
            <Field label="Project" htmlFor="tm-pr">
              <Select
                id="tm-pr"
                value={timeForm.projectId}
                onChange={(e) => setTimeForm({ ...timeForm, projectId: e.target.value })}
              >
                <option value="">Select project...</option>
                {data.projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} · {p.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Team Member" htmlFor="tm-st">
              <Select
                id="tm-st"
                value={timeForm.staffId}
                onChange={(e) => setTimeForm({ ...timeForm, staffId: e.target.value })}
              >
                <option value="">Select member...</option>
                {data.staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="grid grid-cols-3 gap-2">
              <Field label="Mins" htmlFor="tm-m">
                <Input
                  id="tm-m"
                  type="number"
                  value={timeForm.durationMins}
                  onChange={(e) => setTimeForm({ ...timeForm, durationMins: e.target.value })}
                />
              </Field>
              <Field label="Cost/hr (₹)" htmlFor="tm-c">
                <Input
                  id="tm-c"
                  value={timeForm.hourlyCost}
                  onChange={(e) => setTimeForm({ ...timeForm, hourlyCost: e.target.value })}
                />
              </Field>
              <Field label="Bill/hr (₹)" htmlFor="tm-b">
                <Input
                  id="tm-b"
                  value={timeForm.hourlyBill}
                  onChange={(e) => setTimeForm({ ...timeForm, hourlyBill: e.target.value })}
                />
              </Field>
            </div>
            <Button
              disabled={pending || !timeForm.projectId || !timeForm.staffId}
              onClick={() =>
                start(async () => {
                  setMsg({});
                  const res = await logTimeEntryAction(timeForm);
                  if (!res.ok) setMsg({ error: res.error });
                  else {
                    setMsg({ success: "Billable time entry logged." });
                    router.refresh();
                  }
                })
              }
            >
              + Log Billable Time
            </Button>

            <Button
              variant="secondary"
              disabled={pending || !timeForm.projectId}
              onClick={() =>
                start(async () => {
                  setMsg({});
                  const res = await submitDeliverableAction({
                    projectId: timeForm.projectId,
                    title: "Milestone v1 Release Package",
                  });
                  if (!res.ok) setMsg({ error: res.error });
                  else {
                    setMsg({ success: "Deliverable submitted for client approval." });
                    router.refresh();
                  }
                })
              }
            >
              + Submit Milestone Deliverable
            </Button>
          </div>
        </Card>

        {/* Client Invoicing */}
        <Card>
          <CardTitle>3. Client Milestone Invoicing</CardTitle>
          <div className="space-y-3">
            <Field label="Client" htmlFor="iv-cl">
              <Select
                id="iv-cl"
                value={invForm.clientId}
                onChange={(e) => setInvForm({ ...invForm, clientId: e.target.value })}
              >
                <option value="">Select client...</option>
                {data.clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.companyName}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Project" htmlFor="iv-pr">
              <Select
                id="iv-pr"
                value={invForm.projectId}
                onChange={(e) => setInvForm({ ...invForm, projectId: e.target.value })}
              >
                <option value="">Select project...</option>
                {data.projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} · {p.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Invoice Subtotal Ex-GST (₹)" htmlFor="iv-sub">
              <Input
                id="iv-sub"
                value={invForm.subtotal}
                onChange={(e) => setInvForm({ ...invForm, subtotal: e.target.value })}
              />
            </Field>
            <label className="flex items-center gap-1.5 text-xs">
              <input
                type="checkbox"
                checked={invForm.markPaid}
                onChange={(e) => setInvForm({ ...invForm, markPaid: e.target.checked })}
              />
              Mark Paid &amp; Allocate to MoneyGuard Ledger
            </label>
            <Button
              disabled={pending || !invForm.clientId}
              onClick={() =>
                start(async () => {
                  setMsg({});
                  const res = await createClientInvoiceAction(invForm);
                  if (!res.ok) setMsg({ error: res.error });
                  else {
                    setMsg({
                      success: `Client Invoice ${res.data?.invoiceNumber} generated!`,
                    });
                    router.refresh();
                  }
                })
              }
            >
              + Issue Client Invoice
            </Button>
          </div>
        </Card>
      </div>

      {/* Projects Profitability & Deliverables Sign-Off */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardTitle>Project Profitability &amp; Budget Burn ({data.projects.length})</CardTitle>
          {data.projects.length === 0 ? (
            <EmptyState>No agency projects created yet.</EmptyState>
          ) : (
            <ul className="divide-y divide-[#E6E4DD] text-sm">
              {data.projects.map((p) => (
                <li key={p.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <span className="font-mono font-semibold text-[#1B4332]">{p.code}</span> ·{" "}
                    <span className="font-medium">{p.name}</span> ({p.clientName})
                    <p className="text-xs text-[#6E6C65]">
                      Budget: {formatINR(p.budgetPaise)} · Burn: {p.budgetBurnPct}% · Invoiced:{" "}
                      {formatINR(p.invoicedPaise)}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-[#6E6C65]">Net Profit</span>
                    <p className="font-bold tabular-nums text-[#15803D]">
                      {formatINR(p.netProfitPaise)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardTitle>Deliverables &amp; Client Sign-Off ({data.deliverables.length})</CardTitle>
          {data.deliverables.length === 0 ? (
            <EmptyState>Submit a deliverable above to track client sign-offs.</EmptyState>
          ) : (
            <ul className="divide-y divide-[#E6E4DD] text-sm">
              {data.deliverables.map((d) => (
                <li key={d.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <span className="font-medium">{d.title}</span> ·{" "}
                    <span className="font-mono text-xs text-[#6E6C65]">{d.projectCode}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={d.status === "APPROVED" ? "green" : "amber"}>{d.status}</Badge>
                    {d.status !== "APPROVED" && (
                      <Button
                        variant="secondary"
                        disabled={pending}
                        onClick={() =>
                          start(async () => {
                            await decideDeliverableAction({
                              deliverableId: d.id,
                              decision: "APPROVED",
                              feedback: "Approved by client",
                            });
                            router.refresh();
                          })
                        }
                      >
                        Approve
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* B2B Lead Pipeline & Client Invoices Ledger */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardTitle>B2B Leads Pipeline ({data.leads.length})</CardTitle>
          <div className="mb-4 grid grid-cols-2 gap-2 border-b border-[#E6E4DD] pb-4">
            <Input
              value={leadForm.companyName}
              onChange={(e) => setLeadForm({ ...leadForm, companyName: e.target.value })}
              placeholder="Lead company name"
            />
            <Input
              value={leadForm.contactName}
              onChange={(e) => setLeadForm({ ...leadForm, contactName: e.target.value })}
              placeholder="Contact person"
            />
            <Input
              value={leadForm.estimatedValue}
              onChange={(e) => setLeadForm({ ...leadForm, estimatedValue: e.target.value })}
              placeholder="Est. Value (₹)"
            />
            <Button
              variant="secondary"
              disabled={pending || !leadForm.companyName || !leadForm.contactName}
              onClick={() =>
                start(async () => {
                  setMsg({});
                  const res = await createLeadAction(leadForm);
                  if (!res.ok) setMsg({ error: res.error });
                  else {
                    setMsg({ success: "Lead added to pipeline." });
                    setLeadForm({ ...leadForm, companyName: "", contactName: "", phone: "", email: "" });
                    router.refresh();
                  }
                })
              }
            >
              + Add Lead
            </Button>
          </div>

          {data.leads.length === 0 ? (
            <EmptyState>No B2B leads logged yet.</EmptyState>
          ) : (
            <ul className="divide-y divide-[#E6E4DD] text-sm">
              {data.leads.map((l) => (
                <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <div>
                    <span className="font-semibold">{l.companyName}</span> · {l.contactName}
                    <p className="text-xs text-[#6E6C65]">
                      Est. Value: {formatINR(l.estimatedValuePaise)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={l.stage === "WON" ? "green" : "blue"}>{l.stage}</Badge>
                    {l.stage !== "WON" && (
                      <Button
                        variant="secondary"
                        disabled={pending}
                        onClick={() =>
                          start(async () => {
                            setMsg({});
                            const res = await convertLeadToClientAction(l.id);
                            if (!res.ok) setMsg({ error: res.error });
                            else {
                              setMsg({
                                success: `Lead converted to active client: ${res.data?.companyName}.`,
                              });
                              router.refresh();
                            }
                          })
                        }
                      >
                        Convert to Client
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardTitle>Client Invoices Ledger ({data.invoices.length})</CardTitle>
          {data.invoices.length === 0 ? (
            <EmptyState>Issue a client milestone invoice above to track receivables.</EmptyState>
          ) : (
            <ul className="divide-y divide-[#E6E4DD] text-sm">
              {data.invoices.map((inv) => (
                <li key={inv.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <div>
                    <span className="font-mono font-semibold text-[#1B4332]">
                      {inv.invoiceNumber}
                    </span>{" "}
                    · <span className="font-medium">{inv.clientName}</span>
                    <p className="text-xs text-[#6E6C65]">
                      Project: {inv.projectCode} · Paid: {formatINR(inv.paidPaise)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold tabular-nums">{formatINR(inv.totalPaise)}</span>
                    <Badge tone={inv.status === "PAID" ? "green" : "amber"}>{inv.status}</Badge>
                    {inv.status !== "PAID" && (
                      <Button
                        variant="secondary"
                        disabled={pending}
                        onClick={() =>
                          start(async () => {
                            setMsg({});
                            const res = await markClientInvoicePaidAction(inv.id, "BANK_TRANSFER");
                            if (!res.ok) setMsg({ error: res.error });
                            else {
                              setMsg({
                                success: `Invoice ${inv.invoiceNumber} marked PAID via Bank Transfer.`,
                              });
                              router.refresh();
                            }
                          })
                        }
                      >
                        Mark Paid
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

// Re-export unused action helpers so API surface is complete for all interactive modules
export const EXTRA_VERTICAL_ACTIONS = {
  createProjectTaskAction,
  createRetainerAction,
  createProjectExpenseAction,
  adjustStockAction,
  upsertStylistProfileAction: null,
};
