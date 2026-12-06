import Link from "next/link";
import { CheckCircle2, HelpCircle } from "lucide-react";

const GUIDES = [
  {
    category: "01 · Getting Started & Workspaces",
    title: "Creating your organization and choosing a workflow template",
    steps: [
      "Register your account at /register or sign in at /login.",
      "On the Onboarding screen, enter your business name, select your primary business category (Repair, Home Services, Salon, Coaching, Retail POS, or Agency) and workflow template, and enter your default city.",
      "Owners and Managers can switch the active template at any time from the top bar or Settings page. You can also create additional branch workspaces from /workspaces.",
    ],
  },
  {
    category: "02 · Work Orders & Quick-Intake",
    title: "Logging customer devices and using the Quick-Intake parser",
    steps: [
      "Open Work Orders → Create Work Order, or paste a raw note into the Quick-Intake box (e.g., 'Rahul 9876543210 iPhone 13 screen replacement 4500').",
      "Click Parse & Autofill to automatically populate customer name, 10-digit Indian phone number, asset label, and quoted rupee price.",
      "Assign a technician and due date. The ticket receives a sequential code (WO-1001, WO-1002…) and enters the first stage of your active template.",
    ],
  },
  {
    category: "03 · MoneyGuard Payments & Void Rules",
    title: "Recording payments, tracking balances, and voiding erroneous entries",
    steps: [
      "On any Work Order detail page, use the Record Payment form to log Cash, UPI, Card, Bank, or Other receipts in rupees.",
      "Specify whether the payment was collected at the Counter (COUNTER) or in the field by the Technician (TECHNICIAN).",
      "Payments are append-only and cannot be deleted. If a mistake occurs, an Owner or Manager can click Void Payment and provide a mandatory written audit reason.",
    ],
  },
  {
    category: "04 · Technician Cash Settlements",
    title: "Reconciling field cash collected by technicians",
    steps: [
      "Whenever a payment is logged with Mode = CASH and Collector = TECHNICIAN, that amount is added to Unsettled Technician Cash.",
      "At the end of the shift, open Cash Settlements (/money-guard/settlements) to inspect each technician’s unsettled cash balance.",
      "Record a Cash Settlement handover with the technician’s name, rupee amount, and handover note to reduce the unsettled balance and log an audit event.",
    ],
  },
  {
    category: "05 · Private Evidence Vault",
    title: "Uploading diagnostic photos and PDFs securely",
    steps: [
      "Open any Work Order and scroll to the Evidence Vault panel.",
      "Select a JPEG, PNG, WebP, or PDF file (up to 2 MB) and include an optional diagnostic note.",
      "Files are stored inside a private tenant-isolated bucket and can only be viewed by authenticated members of your organization.",
    ],
  },
  {
    category: "06 · Role Permissions & Team Access",
    title: "Understanding Owner, Manager, Receptionist, Technician, and Staff roles",
    steps: [
      "OWNER & MANAGER: Full access to work orders, payments, payment voids, cost entry, technician cash settlements, leakage alerts, reports, and settings.",
      "RECEPTIONIST: Can create/edit customers and work orders and record counter payments, but cannot void payments, add costs, or change organization settings.",
      "TECHNICIAN: Focused queue access to acknowledge jobs, update repair stages, upload evidence photos, and log collections—without access to owner profit reports or settings.",
    ],
  },
];

export default function HelpCenterPage() {
  return (
    <div>
      <section className="border-b border-[#E6E4DD] bg-[#FAF8F5] py-14 sm:py-18">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
              Help Center &amp; Operations Manual
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#141413] sm:text-4xl">
              Practical guides for running your shop on BizFlow.
            </h1>
            <p className="mt-3 text-base leading-relaxed text-[#6E6C65]">
              Everything your counter staff, technicians, and managers need to know about work orders, MoneyGuard ledgers, and cash settlements.
            </p>
          </div>
        </div>
      </section>

      <section className="border-b border-[#E6E4DD] bg-white py-16">
        <div className="mx-auto max-w-[1200px] space-y-6 px-4 sm:px-6">
          {GUIDES.map((g) => (
            <div
              key={g.title}
              className="rounded-lg border border-[#E6E4DD] bg-[#FAF8F5] p-6"
            >
              <span className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
                {g.category}
              </span>
              <h2 className="mt-1 text-lg font-bold text-[#141413]">{g.title}</h2>
              <ul className="mt-4 space-y-2.5">
                {g.steps.map((step) => (
                  <li key={step} className="flex items-start gap-2.5 text-sm text-[#3D3C38]">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1B4332]" />
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-[#FAF8F5] py-12">
        <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-2.5 text-sm text-[#3D3C38]">
            <HelpCircle className="h-4 w-4 text-[#1B4332]" />
            <span>Need help with a specific workflow or branch setup?</span>
          </div>
          <Link
            href="/contact"
            className="text-sm font-semibold text-[#1B4332] hover:underline"
          >
            Contact Support →
          </Link>
        </div>
      </section>
    </div>
  );
}
