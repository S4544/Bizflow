"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  Barcode,
  Briefcase,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Cpu,
  FileSpreadsheet,
  GraduationCap,
  Inbox,
  IndianRupee,
  Layers,
  Laptop,
  LayoutGrid,
  MessageSquare,
  PhoneCall,
  Printer,
  Scissors,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Tablet,
  Wrench,
} from "lucide-react";

// ============================================================================
// 1. HERO CENTERED VISUAL: LUMINOUS SAAS APP WINDOW SHOWCASE
//    (Reference macOS App Frame + Vibrant Dual Gradient Cards + Live Tabs)
// ============================================================================

export function HeroVisualShowcase() {
  const [activeCard, setActiveCard] = useState<"repair" | "pos" | "ai">("repair");

  const menuItems: Array<{
    key: "repair" | "pos" | "ai";
    label: string;
    badge?: string;
    icon: typeof LayoutGrid;
  }> = [
    { key: "repair", label: "Work Orders", badge: "8", icon: Wrench },
    { key: "repair", label: "IMEI & Bench", icon: Inbox },
    { key: "pos", label: "MoneyGuard POS", icon: IndianRupee },
    { key: "ai", label: "WhatsApp Inbox", icon: MessageSquare },
  ];

  return (
    <div className="relative mx-auto w-full max-w-[1040px]">
      {/* Translucent Frosted Outer Window Shell (Reference SaaS Frame) */}
      <div className="relative overflow-hidden rounded-[24px] border border-[#E5E8F5] bg-white/80 p-2 shadow-[0_32px_90px_rgba(79,70,229,0.14)] backdrop-blur-md sm:p-3">
        <div className="grid overflow-hidden rounded-[18px] border border-[#ECEDF5] bg-white lg:grid-cols-12">
          {/* LEFT APP SIDEBAR */}
          <aside className="flex flex-col justify-between border-b border-[#F1F2F7] bg-[#FCFCFE] p-4 lg:col-span-3 lg:border-r lg:border-b-0 lg:p-5">
            <div>
              {/* macOS Traffic Lights */}
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#FF5F56]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#FFBD2E]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#27C93F]" />
              </div>

              {/* Workspace Owner Identity */}
              <div className="mt-5 flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-[#F43F5E] via-[#6366F1] to-[#10B981] text-xs font-bold text-white shadow-sm">
                  SF
                </div>
                <div className="min-w-0 text-left">
                  <p className="truncate text-xs font-bold text-[#14142B]">SmartFix Care</p>
                  <p className="truncate text-[11px] text-[#64748B]">Owner · Pune Branch</p>
                </div>
              </div>

              {/* Menu List */}
              <div className="mt-6 text-left">
                <p className="px-2 text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Menu
                </p>
                <div className="mt-2 space-y-1">
                  {menuItems.map((item, idx) => {
                    const Icon = item.icon;
                    const active =
                      (idx === 0 && activeCard === "repair") ||
                      (idx === 2 && activeCard === "pos") ||
                      (idx === 3 && activeCard === "ai");
                    return (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => setActiveCard(item.key)}
                        className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium transition ${
                          active
                            ? "bg-[#EEF2FF] font-semibold text-[#4F46E5]"
                            : "text-[#64748B] hover:bg-[#F3F4FA] hover:text-[#14142B]"
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="h-3.5 w-3.5" />
                          <span>{item.label}</span>
                        </span>
                        {item.badge && (
                          <span className="flex h-4 min-w-[18px] items-center justify-center rounded-full bg-[#F43F5E] px-1 text-[10px] font-bold text-white">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                  <Link
                    href="/command-centre"
                    className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-[#64748B] transition hover:bg-[#F3F4FA] hover:text-[#14142B]"
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                    <span>6 Industry Suites</span>
                  </Link>
                  <Link
                    href="/settings"
                    className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-[#64748B] transition hover:bg-[#F3F4FA] hover:text-[#14142B]"
                  >
                    <Settings className="h-3.5 w-3.5" />
                    <span>RLS &amp; Settings</span>
                  </Link>
                </div>
              </div>
            </div>

            <div className="mt-5 hidden rounded-xl border border-[#ECEEF6] bg-white p-2.5 text-left text-[11px] lg:block">
              <p className="font-semibold text-[#1B4332]">PostgreSQL RLS Active</p>
              <p className="mt-0.5 text-[10px] text-[#64748B]">79 Tables · 274 Policies</p>
            </div>
          </aside>

          {/* CENTER MAIN WORKSPACE */}
          <div className="border-b border-[#F1F2F7] p-4 text-left sm:p-5 lg:col-span-6 lg:border-r lg:border-b-0">
            {/* Greeting + SLA Completion Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#14142B] sm:text-lg">
                Welcome back, SmartFix!
              </h2>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-medium text-[#64748B]">
                  78% jobs on schedule
                </span>
                <div className="h-1.5 w-16 overflow-hidden rounded-full bg-[#F1F2F7]">
                  <div className="h-full w-[78%] rounded-full bg-gradient-to-r from-[#F43F5E] to-[#4F46E5]" />
                </div>
              </div>
            </div>

            {/* Dual Bold Vibrant Gradient Feature Cards */}
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setActiveCard("repair")}
                className={`group cursor-pointer rounded-2xl bg-gradient-to-br from-[#F43F5E] via-[#EC4899] to-[#FB7185] p-4 text-left text-white shadow-[0_12px_28px_rgba(244,63,94,0.26)] transition hover:-translate-y-0.5 ${
                  activeCard === "repair" ? "ring-2 ring-[#F43F5E]/40 ring-offset-2" : ""
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/20 backdrop-blur-xs">
                    <Wrench className="h-3.5 w-3.5 text-white" />
                  </span>
                  <span className="text-xs font-semibold text-white/85">•••</span>
                </div>
                <p className="mt-4 text-sm font-bold leading-snug">
                  Repair &amp; IMEI Desk
                  <span className="block text-xs font-medium text-white/90">
                    WO-1042 · Ready Pickup
                  </span>
                </p>
                <div className="mt-3 flex items-center gap-1.5">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full border border-white/60 bg-[#9F1239] text-[9px] font-bold">
                    RV
                  </span>
                  <span className="flex h-5 w-5 -ml-2 items-center justify-center rounded-full border border-white/60 bg-[#BE123C] text-[9px] font-bold">
                    AD
                  </span>
                  <span className="flex h-5 w-5 -ml-2 items-center justify-center rounded-full border border-white/60 bg-white text-[9px] font-bold text-[#E11D48]">
                    +3
                  </span>
                  <span className="ml-1 text-[10px] font-medium text-white/90">Bench Team</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveCard("pos")}
                className={`group relative cursor-pointer overflow-hidden rounded-2xl bg-gradient-to-br from-[#4F46E5] via-[#6366F1] to-[#8B5CF6] p-4 text-left text-white shadow-[0_12px_28px_rgba(79,70,229,0.28)] transition hover:-translate-y-0.5 ${
                  activeCard === "pos" ? "ring-2 ring-[#4F46E5]/40 ring-offset-2" : ""
                }`}
              >
                {/* Decorative 3D-like translucent emblem on card edge */}
                <span
                  aria-hidden
                  className="pointer-events-none absolute -right-3 -bottom-3 flex h-16 w-16 items-center justify-center rounded-full bg-white/15 text-xl font-extrabold text-white/40"
                >
                  ₹
                </span>
                <div className="flex items-center justify-between">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/20 backdrop-blur-xs">
                    <ShieldCheck className="h-3.5 w-3.5 text-white" />
                  </span>
                  <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold">
                    0 Leaks
                  </span>
                </div>
                <p className="mt-4 text-sm font-bold leading-snug">
                  MoneyGuard Ledger
                  <span className="block text-xs font-medium text-white/90">
                    ₹48,500 · 18% GST Ready
                  </span>
                </p>
                <div className="mt-3 flex items-center gap-1.5">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full border border-white/60 bg-[#312E81] text-[9px] font-bold">
                    SK
                  </span>
                  <span className="flex h-5 w-5 -ml-2 items-center justify-center rounded-full border border-white/60 bg-[#4338CA] text-[9px] font-bold">
                    NP
                  </span>
                  <span className="ml-1 text-[10px] font-medium text-white/90">
                    Counter Settled
                  </span>
                </div>
              </button>
            </div>

            {/* Lower Operations Header + Mode Switcher Pills */}
            <div className="mt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#14142B]">Live Counter Operations</p>
                <div className="flex items-center gap-1.5">
                  <Link
                    href="/work-orders"
                    className="rounded-full border border-[#E5E7F0] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#64748B] hover:border-[#4F46E5] hover:text-[#14142B]"
                  >
                    Ledger
                  </Link>
                  <Link
                    href="/register"
                    className="rounded-full bg-[#4F46E5] px-2.5 py-0.5 text-[11px] font-semibold text-white hover:bg-[#4338CA]"
                  >
                    + New
                  </Link>
                </div>
              </div>

              {/* Interactive Filter Strip (keeps exact button labels for QA & UX clarity) */}
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F2F7] pb-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setActiveCard("repair")}
                    className={`cursor-pointer border-b-2 px-2 py-1 text-[11px] font-semibold transition ${
                      activeCard === "repair"
                        ? "border-[#4F46E5] text-[#4F46E5]"
                        : "border-transparent text-[#64748B] hover:text-[#14142B]"
                    }`}
                  >
                    IMEI &amp; Repair
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveCard("pos")}
                    className={`cursor-pointer border-b-2 px-2 py-1 text-[11px] font-semibold transition ${
                      activeCard === "pos"
                        ? "border-[#4F46E5] text-[#4F46E5]"
                        : "border-transparent text-[#64748B] hover:text-[#14142B]"
                    }`}
                  >
                    GST Billing
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveCard("ai")}
                    className={`cursor-pointer border-b-2 px-2 py-1 text-[11px] font-semibold transition ${
                      activeCard === "ai"
                        ? "border-[#10B981] text-[#059669]"
                        : "border-transparent text-[#64748B] hover:text-[#14142B]"
                    }`}
                  >
                    AI WhatsApp
                  </button>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] text-[#94A3B8]">
                  <Search className="h-3 w-3" />
                  <span>Search</span>
                </span>
              </div>

              {/* Dynamic Preview Body */}
              <div
                key={activeCard}
                className="animate-bf-fade-slide mt-3 rounded-xl border border-[#EEF0F7] bg-[#FAFAFD] p-3 text-xs"
              >
                {activeCard === "repair" && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2 shadow-2xs">
                      <div>
                        <p className="font-semibold text-[#14142B]">
                          iPhone 15 Pro OLED · IMEI 35987610...
                        </p>
                        <p className="text-[11px] text-[#64748B]">
                          Ticket WO-1042 · Tech: Rohan Verma
                        </p>
                      </div>
                      <span className="rounded-full bg-[#DCFCE7] px-2 py-0.5 font-mono text-[10px] font-bold text-[#15803D]">
                        ₹6,800 Paid
                      </span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2 shadow-2xs">
                      <div>
                        <p className="font-semibold text-[#14142B]">
                          MacBook Pro M2 Charging IC Swap
                        </p>
                        <p className="text-[11px] text-[#64748B]">
                          30-day warranty active · Evidence uploaded
                        </p>
                      </div>
                      <span className="rounded-full bg-[#FEF3C7] px-2 py-0.5 font-mono text-[10px] font-bold text-[#B45309]">
                        2 IC Left
                      </span>
                    </div>
                  </div>
                )}

                {activeCard === "pos" && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2 shadow-2xs">
                      <div>
                        <p className="font-semibold text-[#14142B]">
                          POS-1089 · Samsung S24 Display Kit (HSN 8517)
                        </p>
                        <p className="text-[11px] text-[#64748B]">
                          CGST (9%) + SGST (9%) · Stock auto-deducted
                        </p>
                      </div>
                      <span className="rounded-full bg-[#EEF2FF] px-2 py-0.5 font-mono text-[10px] font-bold text-[#4F46E5]">
                        ₹16,284 UPI
                      </span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2 shadow-2xs">
                      <span className="font-medium text-[#312E81]">
                        12-Month Serialized Product Warranty Generated
                      </span>
                      <span className="font-mono text-[10px] font-bold text-[#15803D]">
                        PDF Ready
                      </span>
                    </div>
                  </div>
                )}

                {activeCard === "ai" && (
                  <div className="space-y-2">
                    <div className="rounded-lg bg-white px-3 py-2 shadow-2xs">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#14142B]">
                          Marathi / Hindi / English Intake
                        </span>
                        <span className="rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-bold text-[#15803D]">
                          Human Review Gate
                        </span>
                      </div>
                      <p className="mt-1 truncate text-[11px] italic text-[#475569]">
                        &ldquo;नाव: प्रिया कुलकर्णी (9823012345). MacBook Air M1 स्क्रीन तुटली आहे. ₹6500.&rdquo;
                      </p>
                    </div>
                    <div className="flex items-center justify-between rounded-lg bg-[#E8F0EC] px-3 py-1.5 text-[11px] font-semibold text-[#1B4332]">
                      <span>Priya Kulkarni · MacBook Air M1</span>
                      <span>1-Click Approve → WO</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT SCHEDULE & METRICS PANEL */}
          <div className="flex flex-col justify-between bg-[#FCFCFE] p-4 text-left sm:p-5 lg:col-span-3">
            <div>
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-[#14142B]">Today&apos;s Dispatch</p>
                <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#E8EAF4] bg-white text-[#64748B]">
                  <Calendar className="h-3.5 w-3.5" />
                </span>
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#64748B]">On-Site RO Visit</span>
                  <span className="font-semibold text-[#4F46E5]">+ Assign</span>
                </div>
                <p className="mt-0.5 text-xs font-bold text-[#14142B]">
                  TDS &amp; Membrane Calibration
                </p>

                {/* Bright Emerald Live Dispatch Bar (inspired by green pill bar in reference UI) */}
                <div className="mt-3 flex items-center justify-between rounded-xl bg-[#10B981] px-3 py-2.5 text-white shadow-[0_8px_20px_rgba(16,185,129,0.28)]">
                  <div className="flex items-center">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#10B981] bg-[#047857] text-[9px] font-bold">
                      IS
                    </span>
                    <span className="-ml-1.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#10B981] bg-[#065F46] text-[9px] font-bold">
                      RK
                    </span>
                    <span className="-ml-1.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#10B981] bg-white text-[9px] font-bold text-[#059669]">
                      +2
                    </span>
                  </div>
                  <span className="font-mono text-xs font-bold">14:30</span>
                  <PhoneCall className="h-3.5 w-3.5 text-white/95" />
                </div>
              </div>
            </div>

            {/* Bottom Summary Numerals (matches reference bottom-right layout) */}
            <div className="mt-6 border-t border-[#F1F2F7] pt-4">
              <p className="text-xs font-bold text-[#14142B]">6-Suite Growth</p>
              <p className="text-[11px] text-[#64748B]">Live Sync Active</p>

              <div className="mt-3 grid grid-cols-3 gap-2">
                <div>
                  <p className="flex items-center gap-1 text-[10px] text-[#64748B]">
                    <span>Completed</span>
                    <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                  </p>
                  <p className="mt-0.5 text-lg font-extrabold tabular-nums text-[#14142B]">114</p>
                </div>
                <div>
                  <p className="flex items-center gap-1 text-[10px] text-[#64748B]">
                    <span>Active</span>
                    <span className="h-1.5 w-1.5 rounded-full bg-[#F43F5E]" />
                  </p>
                  <p className="mt-0.5 text-lg font-extrabold tabular-nums text-[#14142B]">24</p>
                </div>
                <div>
                  <p className="text-[10px] text-[#64748B]">Seats</p>
                  <div className="mt-1.5 flex items-center">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#EEF2FF] text-[9px] font-bold text-[#4F46E5]">
                      A
                    </span>
                    <span className="-ml-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#DCFCE7] text-[9px] font-bold text-[#15803D]">
                      R
                    </span>
                    <span className="-ml-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#F43F5E] text-[9px] font-bold text-white">
                      5
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Subtle Bottom Verification Pills Under Mockup */}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-3 text-xs text-[#475569]">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E8F5] bg-white/90 px-3.5 py-1.5 font-medium shadow-2xs">
          <FileSpreadsheet className="h-3.5 w-3.5 text-[#4F46E5]" />
          <span>GST Invoice &amp; IMEI Sent</span>
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BBF7D0] bg-white/90 px-3.5 py-1.5 font-medium shadow-2xs">
          <MessageSquare className="h-3.5 w-3.5 text-[#16A34A]" />
          <span>WhatsApp AI Intake · 3 Languages</span>
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E8F5] bg-white/90 px-3.5 py-1.5 font-medium shadow-2xs">
          <IndianRupee className="h-3.5 w-3.5 text-[#D97706]" />
          <span>MoneyGuard · ₹0 Leakage</span>
        </span>
      </div>
    </div>
  );
}

// ============================================================================
// 2. ZOHO ONE STYLE: "THE OPERATING SYSTEM FOR 6 BUSINESS CATEGORIES"
//    Interactive 6-Category Suite Switcher + 3-Layer OS Architecture
// ============================================================================

interface VerticalSuiteSpec {
  id: string;
  label: string;
  tagline: string;
  accentBg: string;
  accentText: string;
  badge: string;
  route: string;
  solutionRoute: string;
  kpis: Array<{ label: string; value: string; delta: string }>;
  modules: string[];
  workflowSteps: string[];
  highlightTitle: string;
  highlightDetail: string;
}

const SIX_SUITES: VerticalSuiteSpec[] = [
  {
    id: "REPAIR",
    label: "1. Mobile & Laptop Repair",
    tagline: "IMEI tracking, board diagnostics, spare parts stock & warranty claims.",
    accentBg: "bg-[#E8F0EC]",
    accentText: "text-[#1B4332]",
    badge: "Repair Suite · /verticals/repair",
    route: "/verticals/repair",
    solutionRoute: "/solutions/repair-centers",
    kpis: [
      { label: "Devices Received Today", value: "24", delta: "+6 vs yesterday" },
      { label: "Spare Parts Stock Value", value: "₹1,84,200", delta: "3 low-stock alerts" },
      { label: "Ready · Unpaid Balance", value: "₹14,500", delta: "Protected by MoneyGuard" },
      { label: "Active 30/90d Warranties", value: "142", delta: "Auto-stamped on bill" },
    ],
    modules: [
      "IMEI / Serial & Passcode Lock Registration",
      "Technician Bench Diagnostics & Quote Approval",
      "Spare Parts SKU Catalog & Automatic Stock Deduction",
      "Before / After Private Photo Evidence Vault",
      "30/90-Day Warranty Certificate & Claim History",
    ],
    workflowSteps: ["Counter Check-In", "Board Diagnosis", "Customer Approval", "Part Consumed", "QC & Delivery"],
    highlightTitle: "Zero Unbilled Spare Parts or Missing IMEIs",
    highlightDetail:
      "Consuming an OLED screen or battery on a repair ticket automatically deducts warehouse stock and records an integer-paise JobCost so net ticket profit is always real.",
  },
  {
    id: "HOME_SERVICES",
    label: "2. RO, AC & Home Services",
    tagline: "Field visit dispatch, TDS/PSI technical checklists & recurring AMC contracts.",
    accentBg: "bg-[#EFF6FF]",
    accentText: "text-[#1D4ED8]",
    badge: "Field Suite · /verticals/home-services",
    route: "/verticals/home-services",
    solutionRoute: "/solutions/home-services",
    kpis: [
      { label: "Scheduled Site Visits", value: "19", delta: "5 technicians on route" },
      { label: "Active AMC Contracts", value: "310", delta: "18 renewals due" },
      { label: "Field Cash Collected", value: "₹22,400", delta: "Awaiting evening handover" },
      { label: "Checklist Pass Rate", value: "98.4%", delta: "TDS & PSI verified" },
    ],
    modules: [
      "Doorstep Slot Booking & Technician Dispatch Calendar",
      "RO Input/Output TDS & AC Manifold PSI Checklists",
      "Annual Maintenance Contracts (AMC) with Auto-Scheduled Visits",
      "On-Site Before/After Photo Proof & Customer Sign-Off",
      "Field Technician Cash Drawer & Evening Settlement Batch",
    ],
    workflowSteps: ["Request Booked", "Tech Dispatched", "Site Checklist", "AMC Logged", "Cash Settled"],
    highlightTitle: "Never Miss an AMC Preventive Visit Again",
    highlightDetail:
      "Creating a 12-month AMC contract automatically generates quarterly or 4-month MaintenanceSchedule rows and alerts your reception desk before filters expire.",
  },
  {
    id: "SALON",
    label: "3. Salons & Beauty Studios",
    tagline: "Chair appointments, service menu, prepaid packages & automatic stylist commissions.",
    accentBg: "bg-[#FDF2F8]",
    accentText: "text-[#BE185D]",
    badge: "Salon Suite · /verticals/salon",
    route: "/verticals/salon",
    solutionRoute: "/solutions/salons",
    kpis: [
      { label: "Today's Appointments", value: "36", delta: "8 walk-ins served" },
      { label: "POS Billing Today", value: "₹64,800", delta: "UPI + Card + Cash" },
      { label: "Stylist Commissions", value: "₹9,720", delta: "Auto-computed in paise" },
      { label: "Active Bridal/Glow Packs", value: "48", delta: "Session redemption ledger" },
    ],
    modules: [
      "Service Menu with Duration, GST & Default Commission Basis Points",
      "Stylist Chair Profiles (Percentage or Flat Commission Mode)",
      "Walk-In & Scheduled Appointment POS Checkout",
      "Automatic Stylist Commission Accrual on Completed Bills",
      "Multi-Session Prepaid Packages & Redemption Tracking",
    ],
    workflowSteps: ["Slot Booked", "Chair Assigned", "Service Completed", "POS Checkout", "Commission Earned"],
    highlightTitle: "Instant Stylist Commission Math without Spreadsheets",
    highlightDetail:
      "When an appointment is marked Completed & Paid at the POS counter, BizFlow immediately computes the stylist's exact integer-paise commission in the ledger.",
  },
  {
    id: "COACHING",
    label: "4. Coaching & Training",
    tagline: "Courses, batches, student admissions, fee installments, attendance & certificates.",
    accentBg: "bg-[#FEF3C7]",
    accentText: "text-[#B45309]",
    badge: "Academy Suite · /verticals/coaching",
    route: "/verticals/coaching",
    solutionRoute: "/solutions/coaching",
    kpis: [
      { label: "Enrolled Students", value: "420", delta: "14 active cohorts" },
      { label: "Batch Attendance Rate", value: "91%", delta: "Daily session logs" },
      { label: "Fees Collected (Month)", value: "₹8,45,000", delta: "Zero-drift installments" },
      { label: "Certificates Issued", value: "86", delta: "Fee-balance gated" },
    ],
    modules: [
      "Course Catalog & Faculty Batch Capacity Management",
      "Student Admission with Zero-Drift N-Tranche Fee Installment Schedule",
      "Daily Batch Session Topic & Student Attendance Marking",
      "Installment Fee Receipt Collection & Overdue Dues Alerts",
      "Examination Grading (A+ to F) & Fee-Gated Certificate Issuance",
    ],
    workflowSteps: ["Student Admitted", "Installments Created", "Attendance & Exams", "Fees Cleared", "Certificate Issued"],
    highlightTitle: "Fee-Gated Certificates & Zero-Drift Installments",
    highlightDetail:
      "Scholarships and net fees split into exact integer-paise tranches. BizFlow automatically blocks certificate issuance if a student has any unpaid fee balance.",
  },
  {
    id: "RETAIL",
    label: "5. Retail & Wholesale POS",
    tagline: "Barcode SKUs, HSN/GST POS billing, purchase orders, GRNs & serialized warranties.",
    accentBg: "bg-[#EEF2FF]",
    accentText: "text-[#4338CA]",
    badge: "Retail POS Suite · /verticals/retail",
    route: "/verticals/retail",
    solutionRoute: "/solutions/retail",
    kpis: [
      { label: "Today's POS Sales", value: "₹1,12,400", delta: "49 GST invoices" },
      { label: "Active Product SKUs", value: "680", delta: "Negative-stock protected" },
      { label: "Gross Profit (Ex-GST)", value: "₹28,900", delta: "Live COGS deduction" },
      { label: "Purchase Orders / GRNs", value: "16", delta: "Verified supplier stock" },
    ],
    modules: [
      "Barcode & HSN Product Catalog with Retail / Wholesale Pricing Tiers",
      "Immutable Stock Movement Ledger (Opening, PO Receipt, Sale, Return, Adjust)",
      "Supplier Purchase Orders & Goods Receipt Notes (GRN)",
      "Fast GST POS Billing with Serial Number & Warranty Registration",
      "Sales Returns with Automatic Inventory Restock & Refund Audit",
    ],
    workflowSteps: ["SKU & PO Receipt", "Barcode Scan", "GST POS Invoice", "Serial Warranty", "COGS & Profit"],
    highlightTitle: "Strict Negative-Stock Protection & Live COGS Profit",
    highlightDetail:
      "Every POS sale verifies on-hand stock inside an atomic transaction, deducts inventory, registers serial warranties, and computes net profit after GST and COGS.",
  },
  {
    id: "AGENCY",
    label: "6. Agencies & Studios",
    tagline: "Lead pipeline, client CRM, milestone projects, billable timesheets & profitability.",
    accentBg: "bg-[#F0FDF4]",
    accentText: "text-[#15803D]",
    badge: "Agency Suite · /verticals/agency",
    route: "/verticals/agency",
    solutionRoute: "/solutions/agencies",
    kpis: [
      { label: "Active Client Projects", value: "18", delta: "Fixed, Milestone & Retainer" },
      { label: "Billable Hours Logged", value: "342 hrs", delta: "Live labor cost burn" },
      { label: "Deliverables Approved", value: "29", delta: "Client sign-off trail" },
      { label: "Net Project Margin", value: "68.4%", delta: "Invoiced vs Labor + Cost" },
    ],
    modules: [
      "B2B Lead Pipeline (New → Qualified → Proposal → Won)",
      "Client CRM, Monthly Retainers & Milestone Project Budgets",
      "Task Board & Staff Billable / Non-Billable Time Entry Logs",
      "Deliverable Submission & Client Approval / Revision Audit Trail",
      "GST Client Invoicing & Real-Time Project Profitability Engine",
    ],
    workflowSteps: ["Lead Won", "Project & Milestones", "Tasks & Time Logs", "Client Approval", "GST Invoice & Margin"],
    highlightTitle: "Real-Time Project Budget Burn & Labor Margin",
    highlightDetail:
      "Every logged timesheet calculates both internal staff cost and billable value in integer paise so studio owners see exact project profitability before invoicing.",
  },
];

export function ZohoOneUnifiedOsSection() {
  const [activeSuiteId, setActiveSuiteId] = useState<string>("REPAIR");
  const suite = SIX_SUITES.find((s) => s.id === activeSuiteId) ?? SIX_SUITES[0]!;

  return (
    <section className="border-b border-[#E6E4DD] bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        {/* Zoho One Style Eyebrow & Headline */}
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E6E4DD] bg-[#FAF8F5] px-3.5 py-1 text-xs font-semibold text-[#1B4332]">
            <Layers className="h-3.5 w-3.5" />
            <span>The Operating System for 6 Business Verticals</span>
          </span>
          <h2 className="mt-3 text-2xl font-bold tracking-tight text-[#141413] sm:text-4xl">
            Not one generic CRM with six names. Six dedicated industry applications on one database.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#6E6C65] sm:text-base">
            Inspired by unified enterprise suites like Zoho One and vertical billing leaders like CRMForce — switch between all 6 business categories below to inspect their live KPIs, domain modules, and workflows.
          </p>
        </div>

        {/* Interactive 6-Business Tab Switcher */}
        <div
          className="mt-8 flex flex-wrap items-center justify-center gap-2"
          role="tablist"
          aria-label="Six Business Operating System Suites"
        >
          {SIX_SUITES.map((item) => {
            const active = item.id === suite.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveSuiteId(item.id)}
                className={`bf-pressable cursor-pointer rounded-full px-4 py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-[#1B4332] text-white shadow-md"
                    : "border border-[#E6E4DD] bg-[#FAF8F5] text-[#3D3C38] hover:border-[#1B4332]/40 hover:bg-white"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Active Suite Showcase Card */}
        <div
          key={suite.id}
          className="animate-bf-fade-slide mt-8 overflow-hidden rounded-2xl border border-[#E6E4DD] bg-[#FAF8F5] shadow-[0_12px_36px_rgba(20,20,19,0.06)]"
        >
          {/* Top Suite Bar */}
          <div className="flex flex-col justify-between gap-3 border-b border-[#E6E4DD] bg-white px-6 py-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${suite.accentBg} ${suite.accentText}`}>
                  {suite.badge}
                </span>
                <span className="text-xs font-medium text-[#6E6C65]">
                  79 PostgreSQL Tables · 274 Row-Level Security Policies
                </span>
              </div>
              <h3 className="mt-1 text-lg font-bold text-[#141413]">{suite.label}</h3>
              <p className="text-xs text-[#6E6C65]">{suite.tagline}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={suite.solutionRoute}
                className="bf-pressable rounded-lg border border-[#E6E4DD] bg-[#FAF8F5] px-3.5 py-2 text-xs font-semibold text-[#141413] hover:bg-[#F3F1EC]"
              >
                Read Blueprint
              </Link>
              <Link
                href="/register"
                className="bf-pressable inline-flex items-center gap-1.5 rounded-lg bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#143325]"
              >
                <span>Launch This Suite</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="p-6">
            {/* 4 KPI Strip for Selected Business Category */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {suite.kpis.map((kpi) => (
                <div
                  key={kpi.label}
                  className="bf-interactive-card rounded-xl border border-[#E6E4DD] bg-white p-4"
                >
                  <p className="text-xs font-medium text-[#6E6C65]">{kpi.label}</p>
                  <p className="mt-1 text-xl font-bold tabular-nums text-[#141413]">{kpi.value}</p>
                  <p className="mt-1 text-[11px] font-semibold text-[#1B4332]">{kpi.delta}</p>
                </div>
              ))}
            </div>

            {/* Workflow Pipeline + Dedicated Domain Modules */}
            <div className="mt-6 grid gap-6 lg:grid-cols-12">
              <div className="rounded-xl border border-[#E6E4DD] bg-white p-5 lg:col-span-7">
                <p className="text-xs font-bold uppercase tracking-wider text-[#1B4332]">
                  Dedicated Domain Modules &amp; Database Entities
                </p>
                <ul className="mt-3.5 space-y-2.5">
                  {suite.modules.map((mod) => (
                    <li key={mod} className="flex items-start gap-2.5 text-xs text-[#3D3C38]">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
                      <span className="font-medium text-[#141413]">{mod}</span>
                    </li>
                  ))}
                </ul>

                {/* Stage Flow Pills */}
                <div className="mt-5 border-t border-[#E6E4DD] pt-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6E6C65]">
                    End-to-End Operational Flow
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    {suite.workflowSteps.map((st, i) => (
                      <div key={st} className="flex items-center gap-1.5">
                        <span className="rounded-md border border-[#E6E4DD] bg-[#FAF8F5] px-2.5 py-1 text-xs font-semibold text-[#141413]">
                          {i + 1}. {st}
                        </span>
                        {i < suite.workflowSteps.length - 1 && (
                          <span className="text-xs text-[#6E6C65]">→</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-xl border border-[#1B4332]/20 bg-gradient-to-br from-[#1B4332] to-[#0F291E] p-5 text-white lg:col-span-5">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#6EE7B7]">
                    <Sparkles className="h-3 w-3" />
                    Architectural Advantage
                  </span>
                  <h4 className="mt-3 text-base font-bold leading-snug text-white">
                    {suite.highlightTitle}
                  </h4>
                  <p className="mt-2 text-xs leading-relaxed text-[#D8E6DF]">
                    {suite.highlightDetail}
                  </p>
                </div>

                <div className="mt-6 rounded-lg border border-white/15 bg-white/10 p-3.5 text-xs">
                  <p className="font-semibold text-white">
                    Non-Destructive Category Switcher Included
                  </p>
                  <p className="mt-1 text-[11px] text-[#D8E6DF]">
                    Multi-vertical businesses (e.g., Mobile Sales + Repair Desk, or Salon + Retail Counter) can enable multiple module sets in one workspace.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Zoho One 3-Layer Operating System Architecture Strip */}
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          <div className="bf-interactive-card rounded-xl border border-[#E6E4DD] bg-[#FAF8F5] p-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E8F0EC] text-[#1B4332]">
                <Layers className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#1B4332]">
                  Layer 1 · Application Layer
                </p>
                <h3 className="text-sm font-bold text-[#141413]">6 Industry Operation Suites</h3>
              </div>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-[#6E6C65]">
              Purpose-built screens, KPI cards, and forms for Repair, Home Services, Salon, Coaching, Retail POS, and Agencies — all accessible from a single browser tab.
            </p>
          </div>

          <div className="bf-interactive-card rounded-xl border border-[#E6E4DD] bg-[#FAF8F5] p-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EEF2FF] text-[#4F46E5]">
                <Cpu className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#4F46E5]">
                  Layer 2 · Intelligent Services Layer
                </p>
                <h3 className="text-sm font-bold text-[#141413]">
                  Multilingual AI Intake &amp; MoneyGuard
                </h3>
              </div>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-[#6E6C65]">
              Gemini multimodal extraction (Marathi, Hindi, English, voice notes &amp; device photos), Meta WhatsApp Cloud webhook, integer-paise billing, and anomaly alerts.
            </p>
          </div>

          <div className="bf-interactive-card rounded-xl border border-[#E6E4DD] bg-[#FAF8F5] p-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#DCFCE7] text-[#15803D]">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#15803D]">
                  Layer 3 · Secure Platform Layer
                </p>
                <h3 className="text-sm font-bold text-[#141413]">
                  79-Table PostgreSQL RLS &amp; 5-Role RBAC
                </h3>
              </div>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-[#6E6C65]">
              Multi-branch workspace isolation, 274 PostgreSQL Row-Level Security policies, append-only financial triggers, and private diagnostic media vaults.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// 3. CRMFORCE STYLE: 6-CARD CLICKABLE DEVICE & PRINT OUTPUT SVG GALLERY +
//    BEFORE / AFTER PAPER-TO-DIGITAL TRANSFORMATION BANNER
// ============================================================================

type OutputDeviceKey =
  | "desktop_pos"
  | "tablet_bench"
  | "mobile_field"
  | "gst_invoice"
  | "thermal_receipt"
  | "ai_whatsapp";

const DEVICE_GALLERY: Array<{
  key: OutputDeviceKey;
  title: string;
  subtitle: string;
  badge: string;
  icon: typeof Laptop;
}> = [
  {
    key: "desktop_pos",
    title: "Desktop & Counter POS",
    subtitle: "Full keyboard-friendly billing, IMEI lookup & multi-branch control",
    badge: "Windows / Mac / Web",
    icon: Laptop,
  },
  {
    key: "tablet_bench",
    title: "Tablet Service Bench",
    subtitle: "Technician stage updates, board diagnostic photos & parts consumption",
    badge: "iPad & Android Tablet",
    icon: Tablet,
  },
  {
    key: "mobile_field",
    title: "Mobile Field Service App",
    subtitle: "On-site RO/AC checklists, TDS/PSI readings & doorstep UPI collection",
    badge: "Responsive Mobile PWA",
    icon: Smartphone,
  },
  {
    key: "gst_invoice",
    title: "A4 GST Tax Invoice PDF",
    subtitle: "HSN codes, CGST/SGST split, IMEI/Serial numbers & warranty terms",
    badge: "Print & WhatsApp PDF",
    icon: FileSpreadsheet,
  },
  {
    key: "thermal_receipt",
    title: "Thermal Counter Receipt",
    subtitle: "Fast 80mm / 58mm job check-in token & POS payment receipt",
    badge: "1-Click Print",
    icon: Printer,
  },
  {
    key: "ai_whatsapp",
    title: "AI WhatsApp Intake Desk",
    subtitle: "Marathi, Hindi & English voice/photo parsing with human review gate",
    badge: "Gemini + WhatsApp API",
    icon: MessageSquare,
  },
];

export function DeviceAndInvoiceGallerySection() {
  const [selectedKey, setSelectedKey] = useState<OutputDeviceKey>("gst_invoice");

  return (
    <section className="border-b border-[#E6E4DD] bg-[#FAF8F5] py-16 sm:py-20">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
            Multi-Device &amp; Print-Ready Outputs
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#141413] sm:text-3xl">
            Works on your shop counter, technician tablet, field phone, and receipt printer.
          </h2>
          <p className="mt-2 text-sm text-[#6E6C65]">
            Click any screen or invoice format below to preview the live visual mockup.
          </p>
        </div>

        {/* 6 Clickable Device / Output Cards */}
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {DEVICE_GALLERY.map((item) => {
            const Icon = item.icon;
            const active = item.key === selectedKey;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setSelectedKey(item.key)}
                className={`bf-interactive-card cursor-pointer rounded-xl border p-3.5 text-left transition ${
                  active
                    ? "border-[#1B4332] bg-white shadow-md ring-2 ring-[#1B4332]/15"
                    : "border-[#E6E4DD] bg-white/80 hover:border-[#1B4332]/40 hover:bg-white"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                      active ? "bg-[#1B4332] text-white" : "bg-[#E8F0EC] text-[#1B4332]"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="rounded bg-[#FAF8F5] px-1.5 py-0.5 text-[10px] font-semibold text-[#6E6C65]">
                    {item.badge}
                  </span>
                </div>
                <p className="mt-2.5 text-xs font-bold text-[#141413]">{item.title}</p>
                <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-[#6E6C65]">
                  {item.subtitle}
                </p>
              </button>
            );
          })}
        </div>

        {/* Live Visual Mockup Stage */}
        <div
          key={selectedKey}
          className="animate-bf-fade-slide mt-6 rounded-2xl border border-[#E6E4DD] bg-white p-6 shadow-xs"
        >
          {selectedKey === "gst_invoice" && (
            <div className="grid items-center gap-6 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <span className="rounded-full bg-[#EEF2FF] px-3 py-1 text-xs font-bold text-[#4F46E5]">
                  GST Tax Invoice &amp; Warranty Certificate
                </span>
                <h3 className="mt-3 text-xl font-bold text-[#141413]">
                  Professional GST invoices with IMEI, HSN, and warranty terms built in.
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#6E6C65]">
                  Whether you run a mobile repair shop, electronics showroom, or service agency, BizFlow prints clean A4 invoices and job receipts with exact integer-paise tax breakdowns.
                </p>
                <ul className="mt-4 space-y-2 text-xs text-[#3D3C38]">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                    <span>IMEI / Serial number &amp; warranty expiry stamped automatically</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                    <span>HSN code + CGST / SGST basis-point calculation</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                    <span>Paid, Partial &amp; Balance Due ledger verification</span>
                  </li>
                </ul>
              </div>

              {/* Stylized SVG / HTML GST Invoice Mockup */}
              <div className="rounded-xl border border-[#E6E4DD] bg-[#FAF8F5] p-5 shadow-inner lg:col-span-7">
                <div className="rounded-lg border border-[#E6E4DD] bg-white p-5 text-xs">
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#E6E4DD] pb-3">
                    <div>
                      <p className="text-sm font-bold text-[#1B4332]">
                        SMARTFIX MOBILE &amp; ELECTRONICS CARE
                      </p>
                      <p className="text-[11px] text-[#6E6C65]">
                        FC Road, Pune · GSTIN: 27AABCS1429B1Z1
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="rounded bg-[#E8F0EC] px-2 py-0.5 font-mono text-[11px] font-bold text-[#1B4332]">
                        TAX INVOICE #POS-1089
                      </span>
                      <p className="mt-1 text-[10px] text-[#6E6C65]">Date: 26 Nov 2026</p>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 rounded bg-[#FAF8F5] p-2.5 text-[11px]">
                    <div>
                      <span className="text-[#6E6C65]">Customer:</span>{" "}
                      <strong className="text-[#141413]">Aarav Sharma (+91 98765 43210)</strong>
                    </div>
                    <div>
                      <span className="text-[#6E6C65]">Device IMEI:</span>{" "}
                      <strong className="font-mono text-[#141413]">359876109922110</strong>
                    </div>
                  </div>

                  <table className="mt-3 w-full text-left text-[11px]">
                    <thead>
                      <tr className="border-b border-[#E6E4DD] text-[#6E6C65]">
                        <th className="py-1.5">Description</th>
                        <th className="py-1.5">HSN</th>
                        <th className="py-1.5 text-right">Qty</th>
                        <th className="py-1.5 text-right">Taxable</th>
                        <th className="py-1.5 text-right">GST (18%)</th>
                        <th className="py-1.5 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6E4DD]">
                      <tr>
                        <td className="py-2 font-medium text-[#141413]">
                          iPhone 14 Pro Original OLED Display + Calibration
                        </td>
                        <td className="py-2 font-mono">8517</td>
                        <td className="py-2 text-right">1</td>
                        <td className="py-2 text-right font-mono">₹5,500.00</td>
                        <td className="py-2 text-right font-mono">₹990.00</td>
                        <td className="py-2 text-right font-mono font-semibold">₹6,490.00</td>
                      </tr>
                      <tr>
                        <td className="py-2 font-medium text-[#141413]">
                          Tempered Glass &amp; Frame Seal Kit
                        </td>
                        <td className="py-2 font-mono">7007</td>
                        <td className="py-2 text-right">1</td>
                        <td className="py-2 text-right font-mono">₹300.00</td>
                        <td className="py-2 text-right font-mono">₹54.00</td>
                        <td className="py-2 text-right font-mono font-semibold">₹354.00</td>
                      </tr>
                    </tbody>
                  </table>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E6E4DD] pt-3">
                    <span className="rounded bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-bold text-[#15803D]">
                      ✓ 90-Day Display Warranty Valid Until 24 Feb 2027
                    </span>
                    <div className="text-right">
                      <span className="text-xs text-[#6E6C65]">Total Paid (UPI): </span>
                      <span className="font-mono text-sm font-bold text-[#1B4332]">₹6,844.00</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {selectedKey === "desktop_pos" && (
            <div className="grid items-center gap-6 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <span className="rounded-full bg-[#E8F0EC] px-3 py-1 text-xs font-bold text-[#1B4332]">
                  Desktop &amp; Counter Command Center
                </span>
                <h3 className="mt-3 text-xl font-bold text-[#141413]">
                  High-speed counter reception, barcode POS &amp; MoneyGuard ledger.
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#6E6C65]">
                  Receptionists and shop owners get a clutter-free widescreen command center with instant search by phone number, ticket code, or IMEI.
                </p>
              </div>
              <div className="rounded-xl border border-[#E6E4DD] bg-[#141413] p-4 text-white lg:col-span-7">
                <div className="flex items-center justify-between border-b border-white/10 pb-2.5 text-xs">
                  <span className="font-bold text-[#6EE7B7]">BizFlow Desktop · Counter POS</span>
                  <span className="font-mono text-[11px] text-white/60">Shortcut: /work-orders/new</span>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2.5 text-xs">
                  <div className="rounded-lg bg-white/5 p-3">
                    <p className="text-[10px] text-white/60">CASH DRAWER TODAY</p>
                    <p className="mt-1 font-mono text-base font-bold text-white">₹18,450.00</p>
                  </div>
                  <div className="rounded-lg bg-white/5 p-3">
                    <p className="text-[10px] text-white/60">UPI VERIFIED</p>
                    <p className="mt-1 font-mono text-base font-bold text-[#6EE7B7]">₹42,900.00</p>
                  </div>
                  <div className="rounded-lg bg-white/5 p-3">
                    <p className="text-[10px] text-white/60">UNSETTLED TECH CASH</p>
                    <p className="mt-1 font-mono text-base font-bold text-[#FBBF24]">₹4,200.00</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {selectedKey === "tablet_bench" && (
            <div className="grid items-center gap-6 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <span className="rounded-full bg-[#E8F0EC] px-3 py-1 text-xs font-bold text-[#1B4332]">
                  Technician Bench View
                </span>
                <h3 className="mt-3 text-xl font-bold text-[#141413]">
                  Focused repair queue with camera upload &amp; 1-tap spare parts consumption.
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#6E6C65]">
                  Technicians only see their assigned bench tickets—keeping owner profit margins private while ensuring every diagnostic photo and spare part is logged.
                </p>
              </div>
              <div className="rounded-xl border border-[#E6E4DD] bg-[#FAF8F5] p-4 lg:col-span-7">
                <div className="rounded-lg border border-[#E6E4DD] bg-white p-4 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-[#1B4332]">
                      BENCH QUEUE · ROHAN VERMA (TECHNICIAN)
                    </span>
                    <span className="rounded bg-[#E8F0EC] px-2 py-0.5 text-[10px] font-bold text-[#1B4332]">
                      3 Active Tickets
                    </span>
                  </div>
                  <div className="mt-3 space-y-2">
                    <div className="flex items-center justify-between rounded border border-[#E6E4DD] p-2.5">
                      <div>
                        <p className="font-semibold text-[#141413]">
                          WO-1042 · MacBook Pro 14 M2 Liquid Damage
                        </p>
                        <p className="text-[11px] text-[#6E6C65]">
                          Consumed: USB-C Controller IC (SKU: IC-CD3217) × 1
                        </p>
                      </div>
                      <span className="rounded bg-[#DCFCE7] px-2 py-1 text-[10px] font-bold text-[#15803D]">
                        2 Photos Uploaded
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {selectedKey === "mobile_field" && (
            <div className="grid items-center gap-6 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <span className="rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-bold text-[#1D4ED8]">
                  Doorstep Field Service View
                </span>
                <h3 className="mt-3 text-xl font-bold text-[#141413]">
                  Mobile-responsive checklists, TDS/PSI readings &amp; field cash tracking.
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#6E6C65]">
                  Field engineers complete RO water purifier or AC service checklists on their phone and log cash/UPI collections that flow straight into MoneyGuard.
                </p>
              </div>
              <div className="mx-auto w-full max-w-sm rounded-2xl border-2 border-[#141413] bg-white p-4 shadow-md lg:col-span-7">
                <div className="flex items-center justify-between border-b border-[#E6E4DD] pb-2 text-xs">
                  <span className="font-bold text-[#141413]">Site Visit · WO-2088</span>
                  <span className="rounded bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-bold text-[#15803D]">
                    ON SITE
                  </span>
                </div>
                <div className="mt-2.5 space-y-1.5 text-xs">
                  <div className="flex justify-between rounded bg-[#FAF8F5] px-2.5 py-1.5">
                    <span>Input Water TDS</span>
                    <strong className="font-mono">620 ppm</strong>
                  </div>
                  <div className="flex justify-between rounded bg-[#FAF8F5] px-2.5 py-1.5">
                    <span>Post-Membrane Output TDS</span>
                    <strong className="font-mono text-[#15803D]">58 ppm (PASS)</strong>
                  </div>
                  <div className="flex justify-between rounded bg-[#E8F0EC] px-2.5 py-1.5 font-semibold text-[#1B4332]">
                    <span>Cash Collected by Tech</span>
                    <span className="font-mono">₹2,450.00</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {selectedKey === "thermal_receipt" && (
            <div className="grid items-center gap-6 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <span className="rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-bold text-[#B45309]">
                  80mm Thermal Check-In &amp; Bill Receipt
                </span>
                <h3 className="mt-3 text-xl font-bold text-[#141413]">
                  Instant job token &amp; payment receipt printing from `/work-orders/[id]/receipt`.
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#6E6C65]">
                  Hand the customer a clean printed job sheet at check-in with their ticket number, reported issue, and advance paid.
                </p>
              </div>
              <div className="mx-auto w-full max-w-xs rounded-lg border border-dashed border-[#6E6C65] bg-[#FFFDF9] p-4 font-mono text-xs shadow-sm lg:col-span-7">
                <p className="text-center font-bold text-[#141413]">SMARTFIX REPAIR DESK</p>
                <p className="text-center text-[10px] text-[#6E6C65]">JOB RECEIPT · WO-1042</p>
                <div className="my-2 border-t border-dashed border-[#CBD5E1]" />
                <div className="space-y-1 text-[11px]">
                  <div className="flex justify-between">
                    <span>Customer:</span>
                    <span>Aarav Sharma</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Device:</span>
                    <span>MacBook Pro 14</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Quoted:</span>
                    <span>INR 8,500.00</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Advance (UPI):</span>
                    <span>INR 2,000.00</span>
                  </div>
                  <div className="flex justify-between font-bold">
                    <span>Balance Due:</span>
                    <span>INR 6,500.00</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {selectedKey === "ai_whatsapp" && (
            <div className="grid items-center gap-6 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <span className="rounded-full bg-[#DCFCE7] px-3 py-1 text-xs font-bold text-[#15803D]">
                  Multilingual AI Intake Queue
                </span>
                <h3 className="mt-3 text-xl font-bold text-[#141413]">
                  Turn Marathi, Hindi &amp; English WhatsApp messages into structured drafts.
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#6E6C65]">
                  Powered by server-side Gemini multimodal extraction with provenance badges (`EXTRACTED` vs `AI_SUGGESTED`) and a mandatory human review gate.
                </p>
              </div>
              <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4 text-xs lg:col-span-7">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#14532D]">
                    WhatsApp Cloud Webhook · Verified HMAC-SHA256
                  </span>
                  <span className="rounded bg-white px-2 py-0.5 font-mono text-[10px] font-bold text-[#15803D]">
                    DRAFT → REVIEW
                  </span>
                </div>
                <p className="mt-2 rounded bg-white p-2.5 text-[#141413]">
                  &ldquo;नमस्कार, माझ्या घरी Aquaguard RO पाणी फिल्टर काम करत नाही, आज दुपारी तंत्रज्ञ पाठवा. नाव: रमेश सावंत (9876501234).&rdquo;
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <span className="rounded bg-white px-2.5 py-1 font-semibold text-[#15803D]">
                    Customer: Ramesh Sawant (EXTRACTED)
                  </span>
                  <span className="rounded bg-white px-2.5 py-1 font-semibold text-[#15803D]">
                    Template: RO_SERVICE (EXTRACTED)
                  </span>
                  <span className="rounded bg-white px-2.5 py-1 font-semibold text-[#1B4332]">
                    Mode: ON_SITE (AI_SUGGESTED)
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* CRMForce Style Paper-to-Digital Before/After Transformation Banner */}
        <div className="mt-10 grid gap-4 rounded-2xl border border-[#E6E4DD] bg-white p-6 shadow-xs md:grid-cols-2">
          <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2]/60 p-5">
            <span className="rounded bg-[#FEE2E2] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#B91C1C]">
              Before BizFlow · Manual Registers &amp; Chat Chaos
            </span>
            <h3 className="mt-2.5 text-base font-bold text-[#141413]">
              Where 8% to 15% of monthly service revenue quietly disappears
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-[#3D3C38]">
              <li>✕ Paper job slips with illegible phone numbers and missing IMEI/serials</li>
              <li>✕ Spare parts consumed from shelves without adding cost to the customer bill</li>
              <li>✕ Devices delivered at busy hours before checking pending balance due</li>
              <li>✕ Field technician cash collections forgotten by evening closing time</li>
            </ul>
          </div>

          <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5]/60 p-5">
            <span className="rounded bg-[#D1FAE5] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#047857]">
              With BizFlow OS · Automated Operational Discipline
            </span>
            <h3 className="mt-2.5 text-base font-bold text-[#141413]">
              Every job, part, installment, and rupee tracked in one ledger
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-[#3D3C38]">
              <li>✓ Permanent ticket codes (`WO-1001`), barcode SKUs, and IMEI/serial history</li>
              <li>✓ Automatic stock deduction and integer-paise job margin calculation</li>
              <li>✓ Instant `DELIVERED_UNPAID` and `READY_UNPAID` MoneyGuard leakage alerts</li>
              <li>✓ Append-only payment ledger with verified technician cash settlement batches</li>
            </ul>
          </div>
        </div>

        {/* Quick Icon Pill Row for 6 Business Categories */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3 text-xs text-[#3D3C38]">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E6E4DD] bg-white px-3 py-1.5 font-medium">
            <Wrench className="h-3.5 w-3.5 text-[#1B4332]" /> Mobile &amp; Laptop Repair
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E6E4DD] bg-white px-3 py-1.5 font-medium">
            <ClipboardCheck className="h-3.5 w-3.5 text-[#1D4ED8]" /> RO, AC &amp; Home Services
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E6E4DD] bg-white px-3 py-1.5 font-medium">
            <Scissors className="h-3.5 w-3.5 text-[#BE185D]" /> Salons &amp; Beauty Studios
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E6E4DD] bg-white px-3 py-1.5 font-medium">
            <GraduationCap className="h-3.5 w-3.5 text-[#B45309]" /> Coaching &amp; Training
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E6E4DD] bg-white px-3 py-1.5 font-medium">
            <ShoppingBag className="h-3.5 w-3.5 text-[#4338CA]" /> Retail &amp; Wholesale POS
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E6E4DD] bg-white px-3 py-1.5 font-medium">
            <Briefcase className="h-3.5 w-3.5 text-[#15803D]" /> Agencies &amp; Studios
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E6E4DD] bg-white px-3 py-1.5 font-medium">
            <Barcode className="h-3.5 w-3.5 text-[#141413]" /> Barcode &amp; GST Ready
          </span>
        </div>
      </div>
    </section>
  );
}
