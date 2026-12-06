import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Database,
  FileCheck2,
  IndianRupee,
  Lock,
  ShieldCheck,
  Users,
  Wrench,
} from "lucide-react";
import { PublicShell } from "@/components/marketing/public-shell";
import { InteractiveTemplatePreview } from "@/components/marketing/interactive-template-preview";
import { InteractiveFaqList, ScrollReveal } from "@/components/marketing/scroll-reveal";
import {
  DeviceAndInvoiceGallerySection,
  HeroVisualShowcase,
  ZohoOneUnifiedOsSection,
} from "@/components/marketing/zoho-crmforce-showcase";

const PROBLEMS = [
  {
    problem: "Paper registers and scattered WhatsApp threads lose device history",
    solution:
      "Every customer, asset serial/IMEI, check-in note, and warranty window is indexed under a permanent work order code (WO-1001).",
  },
  {
    problem: "Devices get handed back before final balance is collected",
    solution:
      "MoneyGuard tracks integer-paise balances on every job and triggers an immediate DELIVERED_UNPAID or READY_UNPAID leakage alert.",
  },
  {
    problem: "Field technicians collect cash that never reconciles at day end",
    solution:
      "Cash payments collected by technicians stay tagged as Unsettled Technician Cash until the owner or manager records a verified settlement batch.",
  },
  {
    problem: "Staff accidentally overwrite or delete payment records",
    solution:
      "Payments, work order events, and audit logs are strictly append-only. Corrections require an authorized void with a mandatory written reason.",
  },
];

const CORE_CAPABILITIES = [
  {
    icon: ClipboardList,
    title: "Template-Driven Work Orders",
    description:
      "Switch between Mobile/Laptop Repair, RO Service, AC Maintenance, and Installation workflows with stage checklists and automatic warranty calculation.",
  },
  {
    icon: IndianRupee,
    title: "MoneyGuard Ledger & Cash Settlement",
    description:
      "Record Cash, UPI, Card, and Bank payments in exact integer paise. Track parts costs, job margins, and technician cash handovers without spreadsheet drift.",
  },
  {
    icon: FileCheck2,
    title: "Private Evidence Vault",
    description:
      "Attach before/after diagnostic photos, serial stickers, and meter readings to any work order inside a tenant-isolated private storage vault.",
  },
  {
    icon: AlertTriangle,
    title: "Automated Leakage & SLA Alerts",
    description:
      "Rule-based anomaly scanner flags ready-but-unpaid jobs, delivered-unpaid handovers, overdue tickets, and high unsettled technician cash balances.",
  },
  {
    icon: Users,
    title: "5-Role Operational Access Control",
    description:
      "Assign Owner, Manager, Receptionist, Technician, or Staff roles. Technicians see their assigned queue while financial reversal controls stay protected.",
  },
  {
    icon: Database,
    title: "Append-Only Audit Trail",
    description:
      "Every status transition, quote update, payment, void, cost entry, and cash settlement writes a permanent, timestamped event to the organization audit log.",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Intake & Asset Registration",
    detail:
      "Reception logs the customer, device/appliance model, serial number, reported issue, and quoted price in under 45 seconds—or uses the Multilingual AI Intake desk.",
  },
  {
    step: "02",
    title: "Assignment & Diagnostic Evidence",
    detail:
      "Assign a technician and due date. The technician acknowledges the ticket, uploads diagnostic photos, and advances the job through template stages.",
  },
  {
    step: "03",
    title: "Parts Costing & Quality Check",
    detail:
      "Log spare parts, vendor expenses, or travel costs directly against the ticket so net job profit is calculated automatically.",
  },
  {
    step: "04",
    title: "Collection, Handover & Cash Settlement",
    detail:
      "Collect balance via UPI or Cash, mark the device Delivered with an automatic warranty expiry date, and reconcile field cash at closing time.",
  },
];

const INDUSTRY_SOLUTIONS = [
  {
    slug: "repair-centers",
    title: "Mobile, Laptop & Electronics Repair Centers",
    badge: "Native Suite · /verticals/repair",
    badgeTone: "forest" as const,
    description:
      "Built for counter check-in, IMEI/serial tracking, board-level diagnostic photos, spare parts margin tracking, and 30/90-day repair warranties.",
  },
  {
    slug: "home-services",
    title: "RO Purifier, AC & Appliance Field Service",
    badge: "Native Suite · /verticals/home-services",
    badgeTone: "forest" as const,
    description:
      "Dispatch field technicians, capture on-site TDS or pressure gauge photos, manage AMC contracts, and settle daily technician cash drawers.",
  },
  {
    slug: "salons",
    title: "Salons, Spas & Beauty Studios",
    badge: "Native Suite · /verticals/salon",
    badgeTone: "forest" as const,
    description:
      "Manage chair appointments, service catalogs, stylist percentage/flat commissions, prepaid packages, and front-desk POS billing.",
  },
  {
    slug: "coaching",
    title: "Coaching Centers & Training Institutes",
    badge: "Native Suite · /verticals/coaching",
    badgeTone: "forest" as const,
    description:
      "Manage courses, batches, student admissions, zero-drift fee installment schedules, daily attendance, exam grades, and fee-gated certificates.",
  },
  {
    slug: "retail",
    title: "Retail & Wholesale POS & Inventory",
    badge: "Native Suite · /verticals/retail",
    badgeTone: "forest" as const,
    description:
      "Run barcode SKU inventory, supplier purchase orders & GRNs, GST POS billing, serialized warranty registration, and sales returns.",
  },
  {
    slug: "agencies",
    title: "Technical Studios, IT Support & Agencies",
    badge: "Native Suite · /verticals/agency",
    badgeTone: "forest" as const,
    description:
      "Manage B2B leads, client CRM, milestone projects, tasks, billable timesheets, deliverable approvals, and real-time project profitability.",
  },
];

const FAQS = [
  {
    q: "How does BizFlow pricing and the 14-day Free Trial work?",
    a: "Every new workspace starts on a full-featured 14-day Free Trial with no credit card required. Afterward, you can choose Starter, Growth, Business, or Enterprise plans with transparent INR pricing on /pricing—and your organization retains permanent read and JSON export access even if a trial ends.",
  },
  {
    q: "How does BizFlow prevent payment tampering or accidental deletions?",
    a: "BizFlow enforces append-only database triggers on payments, work order events, and audit logs. Staff cannot delete a payment row; authorized Owners and Managers can only void a payment by recording a mandatory audit reason.",
  },
  {
    q: "Can technicians see my shop’s total profit or void payments?",
    a: "No. Role-based access control restricts technicians to operational queues, stage updates, and evidence uploads. Profit reports, expense entry, and payment voids are restricted to authorized management roles.",
  },
  {
    q: "What happens when a field technician collects cash from a customer?",
    a: "When a payment is recorded with mode CASH and Collector set to Technician, BizFlow adds that amount to Unsettled Technician Cash until a Manager or Owner records a Cash Settlement handover.",
  },
  {
    q: "Can one account manage multiple branches or business lines?",
    a: "Yes. You can create or join multiple isolated workspaces under a single login and switch between them at any time from the Workspaces switcher.",
  },
  {
    q: "How does the Multilingual AI Intake work?",
    a: "Staff can paste Marathi, Hindi, English, or mixed messages—or attach voice notes and device photos—to extract structured customer and device fields. Every extraction is held as a draft until a human reviews and approves it.",
  },
];

export default function HomePage() {
  return (
    <PublicShell>
      {/* SECTION 2: LUMINOUS CENTERED HERO WITH GLOWING HALO & MACOS DASHBOARD WINDOW */}
      <section className="relative overflow-hidden border-b border-[#E9ECF4] bg-white pt-10 pb-16 sm:pt-14 sm:pb-20">
        {/* Soft Centered Pastel Halo Aura Backdrop (Inspired by Reference SaaS UI) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-4 left-1/2 h-[640px] w-[760px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle_at_center,rgba(99,102,241,0.16)_0%,rgba(59,130,246,0.11)_36%,rgba(16,185,129,0.06)_62%,rgba(255,255,255,0)_76%)] blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-14 left-1/2 h-[540px] w-[540px] -translate-x-1/2 rounded-full border border-[#6366F1]/10 bg-white/30"
        />

        <div className="relative mx-auto max-w-[1200px] px-4 sm:px-6">
          {/* Centered Top Announcement Pill ([New] · Work. Trust. Achieve. →) */}
          <div className="animate-bf-fade-slide mx-auto max-w-3xl text-center">
            <a
              href="#live-preview"
              className="bf-pressable inline-flex items-center gap-2 rounded-full border border-[#E4E7F2] bg-white/95 p-1 pr-3.5 text-xs font-medium text-[#312E81] shadow-[0_6px_24px_rgba(79,70,229,0.10)] backdrop-blur-xs transition hover:border-[#4F46E5]/50"
            >
              <span className="rounded-full bg-gradient-to-r from-[#4F46E5] to-[#6366F1] px-2.5 py-0.5 text-[11px] font-bold text-white">
                New
              </span>
              <span>6 Business Suites · Work. Trust. Achieve.</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#4F46E5]" />
            </a>

            {/* Bold 2-Line Centered Hero Display Title */}
            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-[#14142B] sm:text-5xl lg:text-[3.4rem] lg:leading-[1.1]">
              Boost Your{" "}
              <span className="bg-gradient-to-r from-[#4F46E5] via-[#3B82F6] to-[#10B981] bg-clip-text text-transparent">
                Business Control,
              </span>
              <br className="hidden sm:inline" /> Simplify Every Workflow
            </h1>

            {/* Centered 2-Line Concise Subtitle */}
            <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-[#64748B] sm:text-base">
              Run service work orders, GST billing, inventory, MoneyGuard cash settlements, and 6 specialized industry suites from one unified, tenant-isolated platform built to end spreadsheet chaos.
            </p>

            {/* Centered Dual Action Pill Buttons */}
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                href="/register"
                className="bf-pressable inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#4F46E5] to-[#6366F1] px-7 py-3 text-sm font-semibold text-white shadow-[0_12px_30px_rgba(79,70,229,0.32)] transition hover:brightness-105"
              >
                <span>Get Started Free</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#live-preview"
                className="bf-pressable inline-flex items-center gap-2 rounded-full border border-[#DCE0EE] bg-white px-7 py-3 text-sm font-semibold text-[#4F46E5] shadow-xs transition hover:border-[#4F46E5] hover:bg-[#F8F9FE]"
              >
                <span>Preview Platform</span>
              </a>
            </div>

            {/* Subtle Centered Trust Signal Line */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-xs font-medium text-[#475569]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" />
                14-day free trial (no credit card)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-[#4F46E5]" />
                79 PostgreSQL Tables · 274 RLS Policies
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" />
                Desktop, Tablet &amp; Mobile
              </span>
            </div>
          </div>

          {/* Centered Floating Interactive Dashboard Window (Peek Above the Fold) */}
          <div className="mt-10 sm:mt-12">
            <HeroVisualShowcase />
          </div>

          {/* Genuine Interactive Product Preview (Preserved Below Hero Window) */}
          <ScrollReveal delayMs={100} className="mt-14">
            <InteractiveTemplatePreview />
          </ScrollReveal>
        </div>
      </section>

      {/* SECTION 2B: ZOHO ONE STYLE 6-BUSINESS OPERATING SYSTEM SWITCHER */}
      <ScrollReveal>
        <ZohoOneUnifiedOsSection />
      </ScrollReveal>

      {/* SECTION 2C: CRMFORCE STYLE 6-DEVICE & PRINT OUTPUT GALLERY */}
      <ScrollReveal>
        <DeviceAndInvoiceGallerySection />
      </ScrollReveal>

      {/* SECTION 3: BUSINESS PROBLEMS & HOW BIZFLOW SOLVES THEM */}
      <section className="border-b border-[#E6E4DD] bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <ScrollReveal className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
              Why Spreadsheets &amp; Chat Groups Fail
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#141413] sm:text-3xl">
              Stop losing revenue between the service bench and the cash counter.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#6E6C65]">
              Most small service businesses don’t suffer from lack of demand—they lose margin to uncollected balances, untracked spare parts, and missing technician handovers.
            </p>
          </ScrollReveal>

          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {PROBLEMS.map((item, idx) => (
              <ScrollReveal key={item.problem} delayMs={idx * 70}>
                <div className="bf-interactive-card h-full rounded-lg border border-[#E6E4DD] bg-[#FAF8F5] p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#B45309]">
                    Operational Leak
                  </p>
                  <h3 className="mt-1 text-base font-semibold text-[#141413]">{item.problem}</h3>
                  <div className="mt-3 border-t border-[#E6E4DD] pt-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
                      How BizFlow Solves It
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-[#3D3C38]">{item.solution}</p>
                  </div>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 4: PRODUCT FEATURE OVERVIEW */}
      <section className="border-b border-[#E6E4DD] bg-[#FAF8F5] py-16 sm:py-20">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <ScrollReveal className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
                Core Platform Architecture
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#141413] sm:text-3xl">
                Every tool required to run a high-trust service operation.
              </h2>
            </div>
            <Link
              href="/features"
              className="bf-pressable inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B4332] hover:underline"
            >
              <span>Explore full feature breakdown</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </ScrollReveal>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {CORE_CAPABILITIES.map((cap, idx) => {
              const Icon = cap.icon;
              return (
                <ScrollReveal key={cap.title} delayMs={idx * 65}>
                  <div className="bf-interactive-card flex h-full flex-col justify-between rounded-lg border border-[#E6E4DD] bg-white p-5">
                    <div>
                      <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#E8F0EC] text-[#1B4332]">
                        <Icon className="h-4 w-4" />
                      </div>
                      <h3 className="mt-4 text-base font-semibold text-[#141413]">{cap.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#6E6C65]">
                        {cap.description}
                      </p>
                    </div>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 5: ROLE-SPECIFIC WORKSPACE VIEWS */}
      <section className="border-b border-[#E6E4DD] bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <ScrollReveal className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
              Role-Aligned Interfaces
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#141413] sm:text-3xl">
              One workspace, tailored to every seat on your team.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#6E6C65]">
              Navigation items and sensitive financial actions automatically adapt to each team member’s assigned role.
            </p>
          </ScrollReveal>

          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            <ScrollReveal delayMs={0}>
              <div className="bf-interactive-card h-full rounded-lg border border-[#E6E4DD] bg-[#FAF8F5] p-5">
                <span className="rounded bg-[#E8F0EC] px-2 py-0.5 text-xs font-semibold text-[#1B4332]">
                  OWNER
                </span>
                <h3 className="mt-3 text-base font-semibold text-[#141413]">
                  Executive &amp; Ledger Control
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#6E6C65]">
                  Full visibility into revenue, parts costs, net margins, leakage alerts, payment voids, cash settlements, and workflow template configuration.
                </p>
              </div>
            </ScrollReveal>

            <ScrollReveal delayMs={70}>
              <div className="bf-interactive-card h-full rounded-lg border border-[#E6E4DD] bg-[#FAF8F5] p-5">
                <span className="rounded bg-[#E8F0EC] px-2 py-0.5 text-xs font-semibold text-[#1B4332]">
                  MANAGER
                </span>
                <h3 className="mt-3 text-base font-semibold text-[#141413]">
                  Daily Floor &amp; Cash Supervision
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#6E6C65]">
                  Assigns technicians, monitors SLA overdue jobs, settles technician cash drawers, logs parts costs, and resolves operational alerts.
                </p>
              </div>
            </ScrollReveal>

            <ScrollReveal delayMs={140}>
              <div className="bf-interactive-card h-full rounded-lg border border-[#E6E4DD] bg-[#FAF8F5] p-5">
                <span className="rounded border border-[#E6E4DD] bg-white px-2 py-0.5 text-xs font-semibold text-[#3D3C38]">
                  RECEPTIONIST
                </span>
                <h3 className="mt-3 text-base font-semibold text-[#141413]">
                  Fast Intake &amp; Billing Counter
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#6E6C65]">
                  Creates customers and work orders, captures counter payments, and checks warranty status—without access to void payments or alter templates.
                </p>
              </div>
            </ScrollReveal>

            <ScrollReveal delayMs={210}>
              <div className="bf-interactive-card h-full rounded-lg border border-[#E6E4DD] bg-[#FAF8F5] p-5">
                <span className="rounded border border-[#E6E4DD] bg-white px-2 py-0.5 text-xs font-semibold text-[#3D3C38]">
                  TECHNICIAN
                </span>
                <h3 className="mt-3 text-base font-semibold text-[#141413]">
                  Focused Bench &amp; Field Queue
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#6E6C65]">
                  Acknowledges assigned tickets, updates repair stages, uploads diagnostic photos, and logs field collections without seeing owner profit margins.
                </p>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* SECTION 6: HOW BIZFLOW WORKS */}
      <section id="how-it-works" className="scroll-mt-16 border-b border-[#E6E4DD] bg-[#FAF8F5] py-16 sm:py-20">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <ScrollReveal className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
              End-to-End Service Lifecycle
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#141413] sm:text-3xl">
              How a job moves through BizFlow from check-in to settled cash.
            </h2>
          </ScrollReveal>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW_STEPS.map((item, idx) => (
              <ScrollReveal key={item.step} delayMs={idx * 75}>
                <div className="bf-interactive-card h-full rounded-lg border border-[#E6E4DD] bg-white p-5">
                  <span className="font-mono text-xs font-bold text-[#1B4332]">
                    STEP {item.step}
                  </span>
                  <h3 className="mt-2 text-base font-semibold text-[#141413]">{item.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#6E6C65]">{item.detail}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 7: INDUSTRY SOLUTIONS */}
      <section className="border-b border-[#E6E4DD] bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <ScrollReveal className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
                Industry Solutions
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#141413] sm:text-3xl">
                Purpose-built for repair &amp; home services. Extensible across service verticals.
              </h2>
            </div>
            <Link
              href="/solutions"
              className="bf-pressable inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B4332] hover:underline"
            >
              <span>Compare all industry workflows</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </ScrollReveal>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {INDUSTRY_SOLUTIONS.map((ind, idx) => (
              <ScrollReveal key={ind.slug} delayMs={idx * 65}>
                <Link
                  href={`/solutions/${ind.slug}`}
                  className="bf-interactive-card group flex h-full flex-col justify-between rounded-lg border border-[#E6E4DD] bg-[#FAF8F5] p-5 hover:border-[#1B4332] hover:bg-white"
                >
                  <div>
                    <span
                      className={`inline-block rounded px-2 py-0.5 text-[11px] font-semibold ${
                        ind.badgeTone === "forest"
                          ? "bg-[#E8F0EC] text-[#1B4332]"
                          : "border border-[#E6E4DD] bg-white text-[#6E6C65]"
                      }`}
                    >
                      {ind.badge}
                    </span>
                    <h3 className="mt-3 text-base font-semibold text-[#141413] group-hover:text-[#1B4332]">
                      {ind.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#6E6C65]">
                      {ind.description}
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#1B4332]">
                    <span>View workflow blueprint</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                  </span>
                </Link>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 8: TRIAL & TRANSPARENT PLANS */}
      <section className="border-b border-[#E6E4DD] bg-[#FAF8F5] py-16 sm:py-20">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <ScrollReveal>
            <div className="grid items-center gap-8 rounded-lg border border-[#E6E4DD] bg-white p-6 shadow-xs sm:p-10 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <span className="rounded bg-[#E8F0EC] px-2.5 py-1 text-xs font-semibold text-[#1B4332]">
                  Work. Trust. Achieve. · Transparent SaaS Pricing
                </span>
                <h2 className="mt-3 text-2xl font-bold tracking-tight text-[#141413] sm:text-3xl">
                  Start with a 14-day Free Trial. Scale cleanly from ₹999/month.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#6E6C65]">
                  Every new organization receives a 14-day trial with zero credit card required. Upgrade anytime to Starter, Growth, Business, or Enterprise—while keeping permanent read and data export ownership.
                </p>
                <div className="mt-6 grid gap-2.5 text-xs text-[#3D3C38] sm:grid-cols-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#1B4332]" />
                    <span>All 6 Native Industry Operations Suites</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#1B4332]" />
                    <span>Owner Command Centre &amp; Partner Ledgers</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#1B4332]" />
                    <span>MoneyGuard Ledger &amp; Cash Settlements</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#1B4332]" />
                    <span>Private Evidence Vault (up to 2 MB per file)</span>
                  </div>
                </div>
              </div>

              <div className="bf-interactive-card rounded-lg border border-[#E6E4DD] bg-[#FAF8F5] p-6 text-center lg:col-span-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6E6C65]">
                  14-Day Free Trial · Paid Plans from
                </p>
                <p className="mt-2 text-4xl font-bold tabular-nums text-[#141413]">
                  ₹999 <span className="text-base font-normal text-[#6E6C65]">/ month</span>
                </p>
                <p className="mt-1 text-xs text-[#6E6C65]">
                  Start at ₹0 for 14 days · Cancel anytime
                </p>
                <Link
                  href="/register"
                  className="bf-pressable mt-5 inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#1B4332] px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-[#143325]"
                >
                  <span>Start 14-Day Free Trial</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/pricing"
                  className="mt-3 inline-block text-xs font-medium text-[#1B4332] hover:underline"
                >
                  Compare all 5 plans &amp; quotas →
                </Link>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* SECTION 9: SECURITY & TRUST */}
      <section className="border-b border-[#E6E4DD] bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <ScrollReveal className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
              Security &amp; Data Integrity
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#141413] sm:text-3xl">
              Engineered like financial infrastructure, not a toy to-do list.
            </h2>
          </ScrollReveal>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            <ScrollReveal delayMs={0}>
              <div className="bf-interactive-card h-full rounded-lg border border-[#E6E4DD] bg-[#FAF8F5] p-5">
                <ShieldCheck className="h-5 w-5 text-[#1B4332]" />
                <h3 className="mt-3 text-base font-semibold text-[#141413]">
                  PostgreSQL Row-Level Security
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#6E6C65]">
                  Every table is scoped to your organization ID and protected by server-side tenant resolution and PostgreSQL RLS policies.
                </p>
              </div>
            </ScrollReveal>

            <ScrollReveal delayMs={80}>
              <div className="bf-interactive-card h-full rounded-lg border border-[#E6E4DD] bg-[#FAF8F5] p-5">
                <Lock className="h-5 w-5 text-[#1B4332]" />
                <h3 className="mt-3 text-base font-semibold text-[#141413]">
                  Private Evidence Storage
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#6E6C65]">
                  Customer device photos and diagnostic files are never stored in public buckets. Every download streams through an authenticated tenant-ownership check.
                </p>
              </div>
            </ScrollReveal>

            <ScrollReveal delayMs={160}>
              <div className="bf-interactive-card h-full rounded-lg border border-[#E6E4DD] bg-[#FAF8F5] p-5">
                <Wrench className="h-5 w-5 text-[#1B4332]" />
                <h3 className="mt-3 text-base font-semibold text-[#141413]">
                  Integer-Paise Financial Precision
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#6E6C65]">
                  All quotes, payments, costs, and technician settlements are stored and computed in integer paise (1 INR = 100 paise) to eliminate floating-point errors.
                </p>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* SECTION 10: INTERACTIVE FAQ ACCORDION */}
      <section id="faq" className="scroll-mt-16 border-b border-[#E6E4DD] bg-[#FAF8F5] py-16 sm:py-20">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <ScrollReveal className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
              Frequently Asked Questions
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#141413] sm:text-3xl">
              Clear answers before you onboard your shop.
            </h2>
            <p className="mt-2 text-xs text-[#6E6C65]">
              Click any question below to expand the detailed answer.
            </p>
          </ScrollReveal>

          <ScrollReveal delayMs={80}>
            <InteractiveFaqList items={FAQS} />
          </ScrollReveal>
        </div>
      </section>

      {/* SECTION 11: FINAL CTA */}
      <section className="bg-[#1B4332] py-16 text-white">
        <ScrollReveal className="mx-auto max-w-[1200px] px-4 text-center sm:px-6">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Bring order to your service floor and cash drawer today.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#D8E6DF]">
            Set up your organization workspace in two minutes, pick your industry workflow template, and log your first work order.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/register"
              className="bf-pressable rounded-md bg-white px-5 py-2.5 text-sm font-semibold text-[#1B4332] shadow-sm hover:bg-[#F3F1EC]"
            >
              Create Free Workspace
            </Link>
            <Link
              href="/features"
              className="bf-pressable rounded-md border border-[#3A6B54] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#143325]"
            >
              Review Platform Features
            </Link>
          </div>
        </ScrollReveal>
      </section>
    </PublicShell>
  );
}
