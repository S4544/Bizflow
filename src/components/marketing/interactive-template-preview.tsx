"use client";

import { useState } from "react";
import { CheckCircle2, Clock, FileCheck, IndianRupee, ShieldAlert, Wrench } from "lucide-react";

type TemplateKey = "REPAIR" | "RO_SERVICE" | "AC_SERVICE" | "INSTALLATION";

interface TicketItem {
  code: string;
  customer: string;
  phone: string;
  asset: string;
  summary: string;
  technician: string;
  stageIndex: number;
  quoted: string;
  collected: string;
  balance: string;
  isPaid: boolean;
  evidenceNote: string;
}

interface TemplatePreviewData {
  key: TemplateKey;
  label: string;
  businessName: string;
  warrantyDays: number;
  stages: string[];
  metrics: {
    activeJobs: number;
    overdueJobs: number;
    readyUnpaid: string;
    unsettledCash: string;
  };
  tickets: TicketItem[];
}

const TEMPLATE_PREVIEWS: Record<TemplateKey, TemplatePreviewData> = {
  REPAIR: {
    key: "REPAIR",
    label: "Mobile & Laptop Repair",
    businessName: "SmartFix Mobile & Laptop Care",
    warrantyDays: 30,
    stages: [
      "Checked In",
      "Diagnosing",
      "Awaiting Customer Approval",
      "Repair in Progress",
      "Quality Check",
      "Ready for Pickup",
      "Delivered",
    ],
    metrics: {
      activeJobs: 14,
      overdueJobs: 2,
      readyUnpaid: "₹6,500",
      unsettledCash: "₹3,200",
    },
    tickets: [
      {
        code: "WO-1042",
        customer: "Aarav Sharma",
        phone: "9876543210",
        asset: "MacBook Pro 14 M2 · A2779",
        summary: "Liquid damage clean-up & USB-C controller IC replacement",
        technician: "Rohan Verma",
        stageIndex: 5,
        quoted: "₹8,500.00",
        collected: "₹2,000.00",
        balance: "₹6,500.00",
        isPaid: false,
        evidenceNote: "2 diagnostic board photos + post-repair boot test attached",
      },
      {
        code: "WO-1041",
        customer: "Priya Nair",
        phone: "9820114455",
        asset: "iPhone 14 Pro · 256GB",
        summary: "Original OLED display assembly swap & TrueTone calibration",
        technician: "Rohan Verma",
        stageIndex: 4,
        quoted: "₹6,200.00",
        collected: "₹2,000.00",
        balance: "₹4,200.00",
        isPaid: false,
        evidenceNote: "Pre-check corner frame photo + touch digitizer grid pass",
      },
      {
        code: "WO-1039",
        customer: "Vikram Patel",
        phone: "9811223344",
        asset: "Dell XPS 13 · 9315",
        summary: "Battery cell replacement & thermal paste service",
        technician: "Amit Deshmukh",
        stageIndex: 6,
        quoted: "₹4,800.00",
        collected: "₹4,800.00",
        balance: "₹0.00",
        isPaid: true,
        evidenceNote: "Old battery serial sticker + 30-day warranty stamped",
      },
    ],
  },
  RO_SERVICE: {
    key: "RO_SERVICE",
    label: "RO Water Purifier Service",
    businessName: "AquaPure Field Service Desk",
    warrantyDays: 15,
    stages: [
      "Booked",
      "Technician Assigned",
      "Site Visit & Inspection",
      "Filter / Membrane Service",
      "TDS Verification",
      "Completed",
    ],
    metrics: {
      activeJobs: 19,
      overdueJobs: 1,
      readyUnpaid: "₹2,450",
      unsettledCash: "₹4,800",
    },
    tickets: [
      {
        code: "WO-2088",
        customer: "Meera Kulkarni",
        phone: "9820112233",
        asset: "Kent Grand+ RO + UV · Kitchen Under-Sink",
        summary: "Annual sediment + carbon filter kit replacement & TDS calibration",
        technician: "Sandeep Yadav",
        stageIndex: 4,
        quoted: "₹2,450.00",
        collected: "₹0.00",
        balance: "₹2,450.00",
        isPaid: false,
        evidenceNote: "Input TDS 640 ppm → Output TDS 68 ppm meter photo logged",
      },
      {
        code: "WO-2087",
        customer: "Karan Malhotra",
        phone: "9819001122",
        asset: "Aquaguard Geneus RO+UV",
        summary: "Booster pump pressure repair & membrane flush",
        technician: "Sandeep Yadav",
        stageIndex: 5,
        quoted: "₹1,850.00",
        collected: "₹1,850.00",
        balance: "₹0.00",
        isPaid: true,
        evidenceNote: "Output TDS 54 ppm verified + customer sign-off",
      },
      {
        code: "WO-2085",
        customer: "Neha Joshi",
        phone: "9822334411",
        asset: "Livpure Glo Pro RO",
        summary: "Low water flow complaint & pre-filter cartridge change",
        technician: "Mahesh Pawar",
        stageIndex: 1,
        quoted: "₹1,200.00",
        collected: "₹0.00",
        balance: "₹1,200.00",
        isPaid: false,
        evidenceNote: "Dispatched for 4:00 PM doorstep slot",
      },
    ],
  },
  AC_SERVICE: {
    key: "AC_SERVICE",
    label: "AC Maintenance & Gas Refill",
    businessName: "CoolBreeze HVAC Operations",
    warrantyDays: 30,
    stages: [
      "Scheduled",
      "Dispatched",
      "Diagnosing Pressure & Coils",
      "Quote Approved",
      "Service & Gas Charge",
      "Cooling Test Passed",
      "Closed",
    ],
    metrics: {
      activeJobs: 22,
      overdueJobs: 3,
      readyUnpaid: "₹5,400",
      unsettledCash: "₹7,150",
    },
    tickets: [
      {
        code: "WO-3115",
        customer: "Rajesh Menon",
        phone: "9845098450",
        asset: "Daikin 1.5T Inverter Split · FTKF50TV",
        summary: "Jet-pump indoor/outdoor coil wash + R32 refrigerant top-up",
        technician: "Imran Shaikh",
        stageIndex: 5,
        quoted: "₹3,400.00",
        collected: "₹1,000.00",
        balance: "₹2,400.00",
        isPaid: false,
        evidenceNote: "Manifold pressure gauge reading + grill outlet 11.4°C photo",
      },
      {
        code: "WO-3112",
        customer: "Ananya Rao",
        phone: "9845112299",
        asset: "Voltas 2T Window AC",
        summary: "Capacitor replacement & flare nut leak sealing",
        technician: "Imran Shaikh",
        stageIndex: 4,
        quoted: "₹3,000.00",
        collected: "₹0.00",
        balance: "₹3,000.00",
        isPaid: false,
        evidenceNote: "Nitrogen pressure hold test photo uploaded",
      },
      {
        code: "WO-3109",
        customer: "Siddharth Jain",
        phone: "9820998877",
        asset: "LG Dual Cool 1.5T Split",
        summary: "Seasonal foam jet service & drain pipe flush",
        technician: "Naveen Kumar",
        stageIndex: 6,
        quoted: "₹1,100.00",
        collected: "₹1,100.00",
        balance: "₹0.00",
        isPaid: true,
        evidenceNote: "Before/after evaporator fin photo logged",
      },
    ],
  },
  INSTALLATION: {
    key: "INSTALLATION",
    label: "On-Site Installation & Setup",
    businessName: "SecureGrid CCTV & Appliance Setup",
    warrantyDays: 90,
    stages: [
      "Order Received",
      "Site Survey",
      "Materials Staged",
      "Installation in Progress",
      "Client Sign-Off",
      "Handed Over",
    ],
    metrics: {
      activeJobs: 9,
      overdueJobs: 0,
      readyUnpaid: "₹12,000",
      unsettledCash: "₹5,500",
    },
    tickets: [
      {
        code: "WO-4019",
        customer: "Apex Dental Clinic",
        phone: "9900112244",
        asset: "8-Channel IP Camera + NVR Rack Kit",
        summary: "4 indoor dome + 2 outdoor bullet cameras, PoE cabling & mobile NVR view",
        technician: "Deepak Kumar",
        stageIndex: 3,
        quoted: "₹24,000.00",
        collected: "₹12,000.00",
        balance: "₹12,000.00",
        isPaid: false,
        evidenceNote: "Site cable routing plan + serial barcode photos uploaded",
      },
      {
        code: "WO-4017",
        customer: "Sunrise Pharmacy",
        phone: "9900334455",
        asset: "Biometric Attendance + UPS Setup",
        summary: "Wall mount installation, LAN static IP config & staff enrollment",
        technician: "Deepak Kumar",
        stageIndex: 5,
        quoted: "₹8,500.00",
        collected: "₹8,500.00",
        balance: "₹0.00",
        isPaid: true,
        evidenceNote: "Signed client handover sheet + 90-day warranty active",
      },
      {
        code: "WO-4016",
        customer: "Ritu Malhotra",
        phone: "9810445566",
        asset: "Faber Chimney & 4-Burner Hob Install",
        summary: "Core-cut ducting installation & suction test",
        technician: "Vikas Sharma",
        stageIndex: 4,
        quoted: "₹3,850.00",
        collected: "₹2,000.00",
        balance: "₹1,850.00",
        isPaid: false,
        evidenceNote: "Duct seal photo + customer sign-off pending balance",
      },
    ],
  },
};

export function InteractiveTemplatePreview() {
  const [selected, setSelected] = useState<TemplateKey>("REPAIR");
  const [selectedTicketIdx, setSelectedTicketIdx] = useState<number>(0);
  const [customStageIdx, setCustomStageIdx] = useState<number | null>(null);

  const current = TEMPLATE_PREVIEWS[selected];
  const activeTicket = current.tickets[selectedTicketIdx] ?? current.tickets[0];
  const activeStageIndex = customStageIdx ?? activeTicket.stageIndex;
  const activeStageLabel = current.stages[activeStageIndex] ?? current.stages[0];
  const progressPct = Math.round(((activeStageIndex + 1) / current.stages.length) * 100);

  const handleSelectTemplate = (key: TemplateKey) => {
    setSelected(key);
    setSelectedTicketIdx(0);
    setCustomStageIdx(null);
  };

  const handleSelectTicket = (idx: number) => {
    setSelectedTicketIdx(idx);
    setCustomStageIdx(null);
  };

  return (
    <div
      id="live-preview"
      className="scroll-mt-20 rounded-lg border border-[#E6E4DD] bg-white shadow-[0_4px_20px_rgba(20,20,19,0.06)] transition-shadow duration-300"
    >
      {/* Window Header + Template Switcher */}
      <div className="flex flex-col justify-between gap-3 border-b border-[#E6E4DD] bg-[#F3F1EC] px-4 py-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#D8D5CD]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#D8D5CD]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#1B4332]" />
          </div>
          <span className="text-xs font-semibold text-[#141413]">{current.businessName}</span>
          <span className="hidden rounded border border-[#E6E4DD] bg-white px-2 py-0.5 text-[11px] font-medium text-[#6E6C65] sm:inline-block">
            {current.warrantyDays}-day service warranty
          </span>
        </div>

        <div
          className="flex flex-wrap gap-1.5"
          role="tablist"
          aria-label="Workflow template preview"
        >
          {(Object.keys(TEMPLATE_PREVIEWS) as TemplateKey[]).map((key) => {
            const active = key === selected;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectTemplate(key)}
                className={`bf-pressable cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium ${
                  active
                    ? "bg-[#1B4332] text-white shadow-sm"
                    : "border border-[#E6E4DD] bg-white text-[#3D3C38] hover:border-[#1B4332]/40 hover:bg-[#FAF8F5]"
                }`}
              >
                {TEMPLATE_PREVIEWS[key].label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Animated Main Preview Body */}
      <div key={selected} className="animate-bf-fade-slide p-4 sm:p-6">
        {/* 4 KPI Strip */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="bf-interactive-card rounded-md border border-[#E6E4DD] bg-[#FAF8F5] p-3">
            <div className="flex items-center justify-between text-xs text-[#6E6C65]">
              <span>Active Work Orders</span>
              <Wrench className="h-3.5 w-3.5 text-[#1B4332]" />
            </div>
            <p className="mt-1.5 text-xl font-bold tabular-nums text-[#141413]">
              {current.metrics.activeJobs}
            </p>
          </div>

          <div className="bf-interactive-card rounded-md border border-[#E6E4DD] bg-[#FAF8F5] p-3">
            <div className="flex items-center justify-between text-xs text-[#6E6C65]">
              <span>Overdue / SLA Risk</span>
              <Clock className="h-3.5 w-3.5 text-[#B45309]" />
            </div>
            <p className="mt-1.5 text-xl font-bold tabular-nums text-[#B45309]">
              {current.metrics.overdueJobs}
            </p>
          </div>

          <div className="bf-interactive-card rounded-md border border-[#E6E4DD] bg-[#FAF8F5] p-3">
            <div className="flex items-center justify-between text-xs text-[#6E6C65]">
              <span>Ready · Unpaid Balance</span>
              <IndianRupee className="h-3.5 w-3.5 text-[#1B4332]" />
            </div>
            <p className="mt-1.5 text-xl font-bold tabular-nums text-[#141413]">
              {current.metrics.readyUnpaid}
            </p>
          </div>

          <div className="bf-interactive-card rounded-md border border-[#E6E4DD] bg-[#FAF8F5] p-3">
            <div className="flex items-center justify-between text-xs text-[#6E6C65]">
              <span>Unsettled Tech Cash</span>
              <ShieldAlert className="h-3.5 w-3.5 text-[#B45309]" />
            </div>
            <p className="mt-1.5 text-xl font-bold tabular-nums text-[#141413]">
              {current.metrics.unsettledCash}
            </p>
          </div>
        </div>

        {/* Interactive Stage Pipeline Strip */}
        <div className="mt-5 rounded-md border border-[#E6E4DD] bg-[#FAF8F5] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6E6C65]">
              Interactive Workflow Stages ({current.key}) —{" "}
              <span className="font-normal normal-case text-[#3D3C38]">
                Click any stage or ticket below to inspect
              </span>
            </p>
            <span className="text-xs font-semibold text-[#1B4332]">
              Stage {activeStageIndex + 1} of {current.stages.length}: {activeStageLabel} (
              {progressPct}%)
            </span>
          </div>

          {/* Animated Progress Bar */}
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E6E4DD]">
            <div
              className="h-full rounded-full bg-[#1B4332] transition-all duration-500 ease-out"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {current.stages.map((stage, idx) => {
              const isCompleted = idx < activeStageIndex;
              const isCurrent = idx === activeStageIndex;
              return (
                <button
                  key={stage}
                  type="button"
                  onClick={() => setCustomStageIdx(idx)}
                  className={`bf-pressable inline-flex cursor-pointer items-center gap-1 rounded px-2.5 py-1 text-xs font-medium ${
                    isCurrent
                      ? "bg-[#1B4332] text-white shadow-sm"
                      : isCompleted
                        ? "bg-[#E8F0EC] text-[#1B4332] hover:bg-[#d8eadf]"
                        : "border border-[#E6E4DD] bg-white text-[#6E6C65] hover:border-[#1B4332]/40 hover:text-[#141413]"
                  }`}
                >
                  {isCompleted && <CheckCircle2 className="h-3 w-3" />}
                  <span>
                    {idx + 1}. {stage}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Featured Work Order + MoneyGuard Ledger */}
        <div className="mt-5 grid gap-4 lg:grid-cols-12">
          <div
            key={activeTicket.code}
            className="animate-bf-fade-slide rounded-md border border-[#E6E4DD] p-4 lg:col-span-7"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E4DD] pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#1B4332]">
                    {activeTicket.code}
                  </span>
                  <span className="text-sm font-semibold text-[#141413]">
                    {activeTicket.customer}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[#6E6C65]">{activeTicket.asset}</p>
              </div>
              <span className="rounded bg-[#E8F0EC] px-2.5 py-1 text-xs font-semibold text-[#1B4332] transition-all duration-300">
                {activeStageLabel}
              </span>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-[#3D3C38]">
              <strong className="text-[#141413]">Scope of Work:</strong> {activeTicket.summary}
            </p>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded bg-[#FAF8F5] px-3 py-2 text-xs text-[#6E6C65]">
              <span>
                Assigned Technician:{" "}
                <strong className="text-[#141413]">{activeTicket.technician}</strong>
              </span>
              <span className="inline-flex items-center gap-1 text-[#1B4332]">
                <FileCheck className="h-3.5 w-3.5" />
                {activeTicket.evidenceNote}
              </span>
            </div>

            {/* Interactive Queue Table */}
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E6E4DD] text-[11px] font-semibold uppercase tracking-wider text-[#6E6C65]">
                    <th className="pb-2">Ticket (Click to Inspect)</th>
                    <th className="pb-2">Customer &amp; Asset</th>
                    <th className="pb-2">Stage</th>
                    <th className="pb-2 text-right">Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E4DD]">
                  {current.tickets.map((row, idx) => {
                    const isRowSelected = idx === selectedTicketIdx;
                    return (
                      <tr
                        key={row.code}
                        onClick={() => handleSelectTicket(idx)}
                        className={`cursor-pointer transition-colors duration-150 ${
                          isRowSelected
                            ? "bg-[#E8F0EC]/60 font-medium"
                            : "hover:bg-[#FAF8F5]"
                        }`}
                      >
                        <td className="py-2.5 pl-1.5 font-mono font-semibold text-[#1B4332]">
                          {isRowSelected ? `▸ ${row.code}` : row.code}
                        </td>
                        <td className="py-2.5">
                          <span className="font-medium text-[#141413]">{row.customer}</span>
                          <span className="ml-1.5 text-[#6E6C65]">· {row.asset}</span>
                        </td>
                        <td className="py-2.5 text-[#3D3C38]">
                          {current.stages[row.stageIndex]}
                        </td>
                        <td
                          className={`py-2.5 pr-1.5 text-right font-semibold tabular-nums ${
                            row.isPaid ? "text-[#15803D]" : "text-[#B45309]"
                          }`}
                        >
                          {row.balance}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* MoneyGuard Panel */}
          <div
            key={`${activeTicket.code}-${activeStageIndex}`}
            className="animate-bf-fade-slide flex flex-col justify-between rounded-md border border-[#E6E4DD] bg-[#FAF8F5] p-4 lg:col-span-5"
          >
            <div>
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
                  MoneyGuard · {activeTicket.code}
                </p>
                <span className="rounded border border-[#E6E4DD] bg-white px-2 py-0.5 text-[11px] font-medium text-[#6E6C65]">
                  Accurate Payment Tracking
                </span>
              </div>

              <div className="mt-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#6E6C65]">Quoted Amount</span>
                  <span className="font-semibold tabular-nums text-[#141413]">
                    {activeTicket.quoted}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#6E6C65]">Verified Payments</span>
                  <span className="font-semibold tabular-nums text-[#15803D]">
                    {activeTicket.collected}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-[#E6E4DD] pt-2.5 text-sm">
                  <span className="font-semibold text-[#141413]">Balance Due</span>
                  <span
                    className={`font-bold tabular-nums ${
                      activeTicket.isPaid ? "text-[#15803D]" : "text-[#B45309]"
                    }`}
                  >
                    {activeTicket.balance}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 rounded border border-[#E6E4DD] bg-white p-3 text-xs text-[#3D3C38]">
              {activeTicket.isPaid ? (
                <>
                  <p className="font-semibold text-[#15803D]">Ledger Balanced · Warranty Active</p>
                  <p className="mt-1 leading-relaxed text-[#6E6C65]">
                    All payments for <strong>{activeTicket.code}</strong> are verified in integer paise. The {current.warrantyDays}-day service warranty is active and stamped on the receipt.
                  </p>
                </>
              ) : (
                <>
                  <p className="font-semibold text-[#141413]">Leakage Prevention Active</p>
                  <p className="mt-1 leading-relaxed text-[#6E6C65]">
                    If {activeTicket.code} is moved to{" "}
                    <strong>{current.stages[current.stages.length - 1]}</strong> before collecting{" "}
                    <strong className="tabular-nums text-[#141413]">
                      {activeTicket.balance}
                    </strong>
                    , BizFlow automatically raises a high-severity{" "}
                    <span className="font-mono text-[11px] text-[#B91C1C]">
                      DELIVERED_UNPAID
                    </span>{" "}
                    alert.
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
