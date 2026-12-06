import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";

const SOLUTIONS = [
  {
    slug: "repair-centers",
    title: "Mobile, Laptop & Electronics Repair Centers",
    supportTier: "Native Workflow Template (REPAIR)",
    isNative: true,
    warranty: "30-day automatic repair warranty",
    stages: [
      "Checked In",
      "Diagnosing",
      "Awaiting Customer Approval",
      "Repair in Progress",
      "Quality Check",
      "Ready for Pickup",
      "Delivered",
    ],
    summary:
      "Track IMEI/serial numbers, capture board-level diagnostic photos, log spare part costs, and prevent device handovers with unpaid balances.",
  },
  {
    slug: "home-services",
    title: "RO Purifier, AC & Appliance Field Service",
    supportTier: "3 Native Templates (RO_SERVICE · AC_SERVICE · INSTALLATION)",
    isNative: true,
    warranty: "15 to 90-day service warranty by template",
    stages: [
      "Booked / Scheduled",
      "Technician Assigned",
      "Site Visit & Inspection",
      "Service / Gas / Filter Work",
      "Verification & Testing",
      "Completed",
    ],
    summary:
      "Dispatch technicians for doorstep service, log TDS or refrigerant pressure readings, and track technician cash collections until settled at the office.",
  },
  {
    slug: "salons",
    title: "Salons, Spas & Beauty Studios",
    supportTier: "Native Vertical Suite (/verticals/salon)",
    isNative: true,
    warranty: "Configurable session follow-up window",
    stages: [
      "Booked",
      "Consultation",
      "Treatment in Progress",
      "Final Styling & Review",
      "Completed",
    ],
    summary:
      "Manage chair appointments, service catalogs, stylist percentage/flat commissions, multi-session packages, and front-desk POS billing.",
  },
  {
    slug: "coaching",
    title: "Coaching Centers & Training Institutes",
    supportTier: "Native Vertical Suite (/verticals/coaching)",
    isNative: true,
    warranty: "Batch completion & fee-gated certificate",
    stages: [
      "Enquiry Logged",
      "Batch Assigned",
      "Active Enrollment",
      "Assessment Review",
      "Completed",
    ],
    summary:
      "Track courses, batches, student admissions, zero-drift fee installment schedules, daily attendance, exam grading, and fee-gated certificates.",
  },
  {
    slug: "retail",
    title: "Retail & Wholesale POS & Warranty Desks",
    supportTier: "Native Vertical Suite (/verticals/retail)",
    isNative: true,
    warranty: "Serialized product warranty registration",
    stages: [
      "Order Received",
      "Parts Staged",
      "Assembly / Service",
      "Quality Check",
      "Ready for Handover",
      "Delivered",
    ],
    summary:
      "Run barcode SKU inventory, supplier purchase orders & GRNs, GST POS billing, serialized warranty registration, and sales returns.",
  },
  {
    slug: "agencies",
    title: "Technical Studios, IT Support & Agencies",
    supportTier: "Native Vertical Suite (/verticals/agency)",
    isNative: true,
    warranty: "Post-delivery support window",
    stages: [
      "Scoped",
      "Assigned",
      "In Execution",
      "Client Review",
      "Approved & Delivered",
    ],
    summary:
      "Run B2B lead pipelines, client CRM, milestone projects, tasks, billable timesheets, deliverable approvals, and live project profitability.",
  },
];

export default function SolutionsOverviewPage() {
  return (
    <div>
      <section className="border-b border-[#E6E4DD] bg-[#FAF8F5] py-14 sm:py-18">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
              Industry Solutions
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#141413] sm:text-4xl">
              Workflow templates built around real service businesses.
            </h1>
            <p className="mt-3 text-base leading-relaxed text-[#6E6C65]">
              BizFlow ships with 6 dedicated industry operations suites and 4 configurable stage workflow templates so repair shops, home services, salons, coaching institutes, retail stores, and agencies run on integer-paise ledgers.
            </p>
          </div>
        </div>
      </section>

      <section className="border-b border-[#E6E4DD] bg-white py-16">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="grid gap-6 md:grid-cols-2">
            {SOLUTIONS.map((sol) => (
              <div
                key={sol.slug}
                className="flex flex-col justify-between rounded-lg border border-[#E6E4DD] bg-[#FAF8F5] p-6"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`rounded px-2.5 py-0.5 text-xs font-semibold ${
                        sol.isNative
                          ? "bg-[#E8F0EC] text-[#1B4332]"
                          : "border border-[#E6E4DD] bg-white text-[#6E6C65]"
                      }`}
                    >
                      {sol.supportTier}
                    </span>
                    <span className="text-xs text-[#6E6C65]">{sol.warranty}</span>
                  </div>

                  <h2 className="mt-3 text-xl font-bold text-[#141413]">{sol.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#6E6C65]">{sol.summary}</p>

                  <div className="mt-4 rounded-md border border-[#E6E4DD] bg-white p-3.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6E6C65]">
                      Typical Stage Progression
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {sol.stages.map((stage, i) => (
                        <span
                          key={stage}
                          className="rounded border border-[#E6E4DD] bg-[#FAF8F5] px-2 py-0.5 text-xs text-[#3D3C38]"
                        >
                          {i + 1}. {stage}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[#E6E4DD] pt-4">
                  <Link
                    href={`/solutions/${sol.slug}`}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B4332] hover:underline"
                  >
                    <span>Explore {sol.title.split(",")[0]} Blueprint</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#FAF8F5] py-14">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-6 rounded-lg border border-[#E6E4DD] bg-white p-6 sm:flex-row sm:items-center sm:p-8">
            <div>
              <h2 className="text-xl font-bold text-[#141413]">
                Switch templates at any time from inside your workspace
              </h2>
              <p className="mt-1 text-sm text-[#6E6C65]">
                Owners and Managers can enable all 6 industry suites and switch core workflow templates in one click.
              </p>
            </div>
            <Link
              href="/register"
              className="inline-flex shrink-0 items-center gap-2 rounded-md bg-[#1B4332] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#143325]"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Start Free Workspace</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
