import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";

interface SolutionBlueprint {
  slug: string;
  title: string;
  headline: string;
  supportTierLabel: string;
  isNativeTemplate: boolean;
  recommendedTemplateCode: string;
  warrantyDays: string;
  overview: string;
  stages: string[];
  painPointsSolved: Array<{ title: string; detail: string }>;
  moneyGuardUseCases: string[];
  evidenceVaultExamples: string[];
  roleBreakdown: Array<{ role: string; responsibility: string }>;
}

const BLUEPRINTS: Record<string, SolutionBlueprint> = {
  "repair-centers": {
    slug: "repair-centers",
    title: "Mobile, Laptop & Electronics Repair Centers",
    headline: "Complete bench-to-counter control for mobile, laptop, and electronics repair shops.",
    supportTierLabel: "Native Template Available · REPAIR",
    isNativeTemplate: true,
    recommendedTemplateCode: "REPAIR",
    warrantyDays: "30 Days (automatically stamped on Delivery)",
    overview:
      "BizFlow’s primary launch workflow is engineered specifically for electronics repair centers handling screen replacements, motherboard micro-soldering, battery swaps, and warranty diagnostics.",
    stages: [
      "Checked In",
      "Diagnosing",
      "Awaiting Customer Approval",
      "Repair in Progress",
      "Quality Check",
      "Ready for Pickup",
      "Delivered",
    ],
    painPointsSolved: [
      {
        title: "Pre-existing condition disputes",
        detail:
          "Attach check-in photos of cracked frames, liquid damage indicators, or serial labels directly into the work order’s private evidence vault.",
      },
      {
        title: "Devices handed over without collecting final balance",
        detail:
          "MoneyGuard computes the exact integer-paise balance on every ticket and raises a high-severity DELIVERED_UNPAID alert if a handover happens with dues pending.",
      },
      {
        title: "Untracked spare part costs eating into repair margin",
        detail:
          "Log display assemblies, charging ICs, and donor board costs under PARTS or VENDOR cost categories to see net job profit.",
      },
    ],
    moneyGuardUseCases: [
      "Record diagnostic advance via UPI at check-in and remaining balance via Cash or Card at pickup.",
      "Track third-party micro-soldering vendor costs directly against the customer’s work order.",
      "Require a mandatory audit reason if an Owner or Manager ever voids an erroneous payment entry.",
    ],
    evidenceVaultExamples: [
      "4-corner device condition photos at reception check-in",
      "Microscope board photos showing corrosion or burned components",
      "Post-repair boot and diagnostic screen test before marking Quality Check passed",
    ],
    roleBreakdown: [
      { role: "OWNER / MANAGER", responsibility: "Monitors net margin, approves quote changes, settles counter and technician cash, and reviews leakage alerts." },
      { role: "RECEPTIONIST", responsibility: "Performs 45-second customer intake, prints/shares work order code, and collects pickup balances." },
      { role: "TECHNICIAN", responsibility: "Acknowledges assigned repair tickets, uploads diagnostic photos, and advances bench stages." },
    ],
  },
  "home-services": {
    slug: "home-services",
    title: "RO Purifier, AC & Appliance Field Service",
    headline: "Dispatch field technicians, verify on-site work, and reconcile every rupee of field cash.",
    supportTierLabel: "3 Native Templates · RO_SERVICE · AC_SERVICE · INSTALLATION",
    isNativeTemplate: true,
    recommendedTemplateCode: "RO_SERVICE / AC_SERVICE / INSTALLATION",
    warrantyDays: "15 Days (RO) · 30 Days (AC) · 90 Days (Installation)",
    overview:
      "Field service businesses lose time and cash when technicians collect payments at customer homes without a central ledger. BizFlow tracks every job from dispatch to evening cash settlement.",
    stages: [
      "Booked / Scheduled",
      "Technician Assigned / Dispatched",
      "Site Visit & Inspection",
      "Filter / Gas / Installation Work",
      "TDS or Cooling Verification",
      "Completed",
    ],
    painPointsSolved: [
      {
        title: "Unsettled cash sitting in technician pockets",
        detail:
          "Payments recorded with Collector = TECHNICIAN and Mode = CASH accumulate in the Technician Unsettled Cash ledger until handed over at the office.",
      },
      {
        title: "Skipped quality verification on site",
        detail:
          "Dedicated verification stages (TDS Verification, Cooling Test Passed) prompt technicians to upload meter readings before closing the ticket.",
      },
      {
        title: "Repeat callbacks within warranty window",
        detail:
          "Every completed job stamps an automatic warranty expiry date (15, 30, or 90 days) visible on the customer’s profile.",
      },
    ],
    moneyGuardUseCases: [
      "Tag doorstep cash collections to the assigned technician and trigger an alert when unsettled cash crosses ₹2,000.",
      "Log spare membrane, capacitor, copper pipe, and travel allowances per service call.",
      "Run end-of-day batch cash settlements on the Team & Cash page with full audit history.",
    ],
    evidenceVaultExamples: [
      "TDS meter reading before and after RO membrane replacement",
      "Manifold pressure gauge and grill temperature reading after AC gas refill",
      "Signed installation handover sheet or serial barcode photo",
    ],
    roleBreakdown: [
      { role: "OWNER / MANAGER", responsibility: "Assigns daily field routes, tracks overdue calls, and settles technician cash collections at day end." },
      { role: "RECEPTIONIST", responsibility: "Logs incoming phone/WhatsApp service bookings via Quick-Intake and schedules due dates." },
      { role: "TECHNICIAN", responsibility: "Views assigned field jobs on mobile, uploads site photos, and logs doorstep payment collection." },
    ],
  },
  salons: {
    slug: "salons",
    title: "Salons, Spas & Beauty Studios",
    headline: "Structured client service tickets, package balance tracking, and counter cash discipline.",
    supportTierLabel: "Native Vertical Suite · /verticals/salon",
    isNativeTemplate: true,
    recommendedTemplateCode: "SALON (/verticals/salon · Appointments, Packages & Commissions)",
    warrantyDays: "Configurable follow-up window",
    overview:
      "For salons and aesthetic studios offering high-ticket bridal, dermatology, or multi-step hair treatments, BizFlow tracks client consultation notes, advance bookings, product costs, and final bill settlement.",
    stages: [
      "Consultation & Booking",
      "Patch Test / Prep",
      "Treatment in Progress",
      "Final Styling & Review",
      "Completed",
    ],
    painPointsSolved: [
      {
        title: "Uncollected balances on multi-session bridal or aesthetic packages",
        detail:
          "Track booking advances and milestone payments in integer paise so reception always sees the exact remaining balance before the final session.",
      },
      {
        title: "High-cost product consumables not deducted from service revenue",
        detail:
          "Log single-use treatment kits or color consumables under ticket costs to measure true service profitability.",
      },
      {
        title: "Client history and patch-test records lost across visits",
        detail:
          "Keep every client’s past service orders, reference photos, and formula notes under one permanent customer profile.",
      },
    ],
    moneyGuardUseCases: [
      "Record booking advance via UPI and final settlement via Card or Cash at checkout.",
      "Prevent unauthorized bill deletion at the reception desk with append-only payment rules.",
      "Track daily counter collections across payment modes.",
    ],
    evidenceVaultExamples: [
      "Before and after styling or treatment reference photos (stored in private tenant vault)",
      "Product batch or patch-test consent form scan",
    ],
    roleBreakdown: [
      { role: "OWNER / MANAGER", responsibility: "Reviews daily studio collections, consumable expenses, and staff workload." },
      { role: "RECEPTIONIST", responsibility: "Books client work orders, records advances, and closes checkout balances." },
      { role: "TECHNICIAN (Senior Stylist)", responsibility: "Reviews client history notes and uploads treatment completion records." },
    ],
  },
  coaching: {
    slug: "coaching",
    title: "Coaching Centers & Training Institutes",
    headline: "Track student enrollments, installment fee collections, and pending dues without spreadsheet errors.",
    supportTierLabel: "Native Vertical Suite · /verticals/coaching",
    isNativeTemplate: true,
    recommendedTemplateCode: "COACHING (/verticals/coaching · Courses, Batches, Fees & Exams)",
    warrantyDays: "Course / Batch Duration Window",
    overview:
      "Small coaching institutes and skill academies often struggle with installment fee tracking and paper receipt books. BizFlow maps each enrollment to a tracked work order with immutable payment history.",
    stages: [
      "Enquiry & Counseling",
      "Batch & Mentor Assigned",
      "Active Enrollment",
      "Assessment & Completion",
      "Certificate Handed Over",
    ],
    painPointsSolved: [
      {
        title: "Forgotten second or third fee installments",
        detail:
          "Every enrollment shows Quoted Fee, Paid Amount, and Balance Due—flagging certificates handed over with unpaid fee balances.",
      },
      {
        title: "Disputes over cash fee payments at the front office",
        detail:
          "Append-only payment logs record the exact timestamp, payment mode, and staff collector for every installment.",
      },
      {
        title: "Study material and exam registration costs untracked",
        detail:
          "Attach printed material or certification costs to each student ticket to track net batch margin.",
      },
    ],
    moneyGuardUseCases: [
      "Log multi-tranche fee payments (registration deposit, mid-term installment, final payment).",
      "Audit any fee reversal or void with a mandatory manager reason.",
      "Reconcile physical cash collected by counseling staff.",
    ],
    evidenceVaultExamples: [
      "Signed admission form or ID document PDF",
      "Practical project assessment sheet or certificate copy",
    ],
    roleBreakdown: [
      { role: "OWNER / MANAGER", responsibility: "Audits total fee collections, pending balances, and void logs." },
      { role: "RECEPTIONIST", responsibility: "Registers student profiles, logs fee installments, and checks balance status." },
      { role: "TECHNICIAN (Faculty / Mentor)", responsibility: "Updates student progress stages and uploads assessment files." },
    ],
  },
  retail: {
    slug: "retail",
    title: "Specialty Retail, Custom Builds & Warranty Desks",
    headline: "Manage custom assembly orders, doorstep installations, and post-sale warranty claims.",
    supportTierLabel: "Native Vertical Suite · /verticals/retail",
    isNativeTemplate: true,
    recommendedTemplateCode: "RETAIL (/verticals/retail · POS, Inventory Ledger & GRNs)",
    warrantyDays: "30 to 90-day post-sale warranty",
    overview:
      "Ideal for computer hardware stores, bicycle shops, solar/inverter dealers, and appliance retailers that bundle custom assembly, doorstep installation, or warranty service with product sales.",
    stages: [
      "Order Received",
      "Components Staged",
      "Assembly / Installation",
      "Burn-In / Quality Check",
      "Ready for Delivery",
      "Handed Over",
    ],
    painPointsSolved: [
      {
        title: "Cash-on-delivery balance not returned from delivery staff",
        detail:
          "Track delivery staff cash collections under Unsettled Technician Cash until settled with the store manager.",
      },
      {
        title: "Component serial numbers not linked to customer warranty records",
        detail:
          "Log asset serial numbers and upload component box barcode photos inside the work order vault.",
      },
      {
        title: "Deliveries leaving the store before balance payment clears",
        detail:
          "READY_UNPAID and DELIVERED_UNPAID alerts immediately notify the store owner of uncollected balances.",
      },
    ],
    moneyGuardUseCases: [
      "Collect booking deposit at the counter and balance payment on delivery.",
      "Record replacement component costs on warranty service tickets.",
      "Settle delivery team cash collections every evening.",
    ],
    evidenceVaultExamples: [
      "Component serial number barcode photos",
      "Stress-test / burn-in screenshot or on-site installation photo",
    ],
    roleBreakdown: [
      { role: "OWNER / MANAGER", responsibility: "Oversees order margins, warranty costs, and delivery cash settlements." },
      { role: "RECEPTIONIST", responsibility: "Creates custom build or warranty tickets and records counter payments." },
      { role: "TECHNICIAN", responsibility: "Completes assembly or doorstep installation and uploads proof photos." },
    ],
  },
  agencies: {
    slug: "agencies",
    title: "Technical Studios, IT Support & Agencies",
    headline: "Run client service engagements with milestone proof artifacts and strict billing guardrails.",
    supportTierLabel: "Native Vertical Suite · /verticals/agency",
    isNativeTemplate: true,
    recommendedTemplateCode: "AGENCY (/verticals/agency · Leads, CRM, Timesheets & Profitability)",
    warrantyDays: "90-day post-handover support window",
    overview:
      "For local IT support providers, CCTV/networking integrators, and boutique technical agencies that execute fixed-quote client jobs and need clean deliverable sign-offs and payment tracking.",
    stages: [
      "Order & Scope Logged",
      "Site / Requirement Survey",
      "Execution in Progress",
      "Quality & Client Sign-Off",
      "Handed Over",
    ],
    painPointsSolved: [
      {
        title: "Projects handed over before final milestone invoice is paid",
        detail:
          "BizFlow highlights any completed engagement that still carries an open balance.",
      },
      {
        title: "Contractor and third-party vendor costs eroding project profit",
        detail:
          "Log subcontractor, hardware, or license costs directly on the work order to track net margin in real time.",
      },
      {
        title: "Scattered sign-off documents and configuration proofs",
        detail:
          "Store signed acceptance PDFs and architecture photos in the work order’s private evidence vault.",
      },
    ],
    moneyGuardUseCases: [
      "Track 50% mobilization advances and 50% handover settlements.",
      "Log vendor and subcontractor expenses per engagement.",
      "Maintain an immutable audit trail of all scope and quote updates.",
    ],
    evidenceVaultExamples: [
      "Signed client handover PDF (up to 2 MB)",
      "Network rack or deliverable verification screenshots",
    ],
    roleBreakdown: [
      { role: "OWNER / MANAGER", responsibility: "Tracks engagement profitability, vendor outlays, and outstanding receivables." },
      { role: "RECEPTIONIST / COORDINATOR", responsibility: "Logs client requests, schedules due dates, and records bank/UPI receipts." },
      { role: "TECHNICIAN / ENGINEER", responsibility: "Executes technical milestones and uploads sign-off artifacts." },
    ],
  },
};

export function generateStaticParams() {
  return Object.keys(BLUEPRINTS).map((slug) => ({ slug }));
}

export default async function SolutionDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const blueprint = BLUEPRINTS[slug];

  if (!blueprint) {
    notFound();
  }

  return (
    <div>
      {/* Hero */}
      <section className="border-b border-[#E6E4DD] bg-[#FAF8F5] py-14 sm:py-18">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <Link
            href="/solutions"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6E6C65] hover:text-[#141413]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to All Industry Solutions</span>
          </Link>

          <div className="mt-4 max-w-3xl">
            <span
              className={`inline-block rounded px-2.5 py-1 text-xs font-semibold ${
                blueprint.isNativeTemplate
                  ? "bg-[#E8F0EC] text-[#1B4332]"
                  : "border border-[#E6E4DD] bg-white text-[#6E6C65]"
              }`}
            >
              {blueprint.supportTierLabel}
            </span>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#141413] sm:text-4xl">
              {blueprint.headline}
            </h1>
            <p className="mt-3 text-base leading-relaxed text-[#6E6C65]">{blueprint.overview}</p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-md bg-[#1B4332] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#143325]"
              >
                <span>Launch Workspace for {blueprint.title.split(",")[0]}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/features"
                className="inline-flex items-center gap-2 rounded-md border border-[#E6E4DD] bg-white px-4 py-2.5 text-sm font-medium text-[#141413] hover:bg-[#F3F1EC]"
              >
                <span>Explore Platform Features</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Stage Pipeline & Configuration */}
      <section className="border-b border-[#E6E4DD] bg-white py-14">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="rounded-lg border border-[#E6E4DD] bg-[#FAF8F5] p-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
                  Stage-Gated Workflow Pipeline
                </p>
                <h2 className="mt-1 text-xl font-bold text-[#141413]">
                  Recommended Template: {blueprint.recommendedTemplateCode}
                </h2>
              </div>
              <span className="rounded border border-[#E6E4DD] bg-white px-3 py-1 text-xs font-medium text-[#3D3C38]">
                Warranty Window: {blueprint.warrantyDays}
              </span>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {blueprint.stages.map((stage, index) => (
                <div
                  key={stage}
                  className="flex items-center gap-2 rounded-md border border-[#E6E4DD] bg-white px-3 py-2 text-xs font-medium text-[#141413]"
                >
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#E8F0EC] font-mono text-[11px] font-bold text-[#1B4332]">
                    {index + 1}
                  </span>
                  <span>{stage}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Pain Points Solved */}
      <section className="border-b border-[#E6E4DD] bg-[#FAF8F5] py-16">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <h2 className="text-2xl font-bold tracking-tight text-[#141413]">
            Operational bottlenecks solved for {blueprint.title}
          </h2>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {blueprint.painPointsSolved.map((item) => (
              <div
                key={item.title}
                className="rounded-lg border border-[#E6E4DD] bg-white p-5"
              >
                <h3 className="text-base font-semibold text-[#141413]">{item.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-[#6E6C65]">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* MoneyGuard + Evidence Vault + Roles */}
      <section className="border-b border-[#E6E4DD] bg-white py-16">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-lg border border-[#E6E4DD] bg-[#FAF8F5] p-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
                MoneyGuard Financial Controls
              </p>
              <h3 className="mt-1 text-lg font-bold text-[#141413]">
                How payments, costs, and cash handovers work
              </h3>
              <ul className="mt-4 space-y-3">
                {blueprint.moneyGuardUseCases.map((uc) => (
                  <li key={uc} className="flex items-start gap-2.5 text-sm text-[#3D3C38]">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1B4332]" />
                    <span>{uc}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg border border-[#E6E4DD] bg-[#FAF8F5] p-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
                Private Evidence Vault
              </p>
              <h3 className="mt-1 text-lg font-bold text-[#141413]">
                What your team attaches to work orders
              </h3>
              <ul className="mt-4 space-y-3">
                {blueprint.evidenceVaultExamples.map((ex) => (
                  <li key={ex} className="flex items-start gap-2.5 text-sm text-[#3D3C38]">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1B4332]" />
                    <span>{ex}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-8 rounded-lg border border-[#E6E4DD] bg-[#FAF8F5] p-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
              Team Role Alignment
            </p>
            <h3 className="mt-1 text-lg font-bold text-[#141413]">
              How your team divides work inside BizFlow
            </h3>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {blueprint.roleBreakdown.map((rb) => (
                <div key={rb.role} className="rounded-md border border-[#E6E4DD] bg-white p-4">
                  <span className="rounded bg-[#E8F0EC] px-2 py-0.5 text-xs font-semibold text-[#1B4332]">
                    {rb.role}
                  </span>
                  <p className="mt-2.5 text-xs leading-relaxed text-[#3D3C38]">
                    {rb.responsibility}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
