import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Database,
  FileCheck2,
  IndianRupee,
  ShieldCheck,
  Users,
} from "lucide-react";

const FEATURE_PILLARS = [
  {
    id: "work-orders",
    badge: "Pillar 01 · Work Orders & Templates",
    title: "Template-Driven Service Execution",
    icon: ClipboardList,
    summary:
      "Every service job follows an explicit stage pipeline defined by your active workflow template—eliminating skipped quality checks and forgotten warranty periods.",
    capabilities: [
      "4 native workflow templates out of the box: Mobile/Laptop Repair (REPAIR), RO Purifier Service (RO_SERVICE), AC Maintenance (AC_SERVICE), and On-Site Installation (INSTALLATION).",
      "Automatic sequential work order codes (WO-1001, WO-1002…) scoped to your organization.",
      "Quick-Intake smart text parser extracts customer name, 10-digit Indian phone number, asset model, and quoted rupee price from a single pasted note.",
      "Technician acknowledgment tracking and automatic warranty expiry date stamping when a job reaches Delivered/Completed.",
    ],
  },
  {
    id: "moneyguard",
    badge: "Pillar 02 · MoneyGuard Ledger",
    title: "Integer-Paise Payments, Costs & Cash Settlements",
    icon: IndianRupee,
    summary:
      "Built for Indian service businesses handling mixed UPI, Cash, Card, and Bank transfers—with strict accountability for cash collected in the field.",
    capabilities: [
      "All quotes, payments, parts costs, and settlements are stored and calculated in integer paise (1 INR = 100 paise) in pure domain calculation services.",
      "Tracks Collector Type (COUNTER vs. TECHNICIAN) on every payment so you always know how much physical cash sits with field technicians.",
      "Dedicated Technician Cash Settlement ledger reconciles technician collections into verified counter handovers.",
      "Per-ticket cost tracking across Parts, Labor, Vendor, Travel, and Misc categories to surface real net profit per work order.",
    ],
  },
  {
    id: "evidence-vault",
    badge: "Pillar 03 · Private Evidence Vault",
    title: "Tenant-Isolated Diagnostic & Proof Photos",
    icon: FileCheck2,
    summary:
      "Protect your shop against pre-existing damage disputes and prove parts replacement with timestamped photo and PDF attachments.",
    capabilities: [
      "Upload JPEG, PNG, WebP, or PDF diagnostic artifacts (up to 2 MB per file; 5 MB for AI Intake media) directly onto any work order.",
      "Files are stored inside a private storage bucket and served exclusively through an authenticated tenant-ownership check (/api/evidence/[id]).",
      "Strict magic-byte validation and content-disposition headers prevent unauthorized cross-tenant access or public link leakage.",
      "Every upload records the uploading team member, note, and timestamp in the append-only work order timeline.",
    ],
  },
  {
    id: "alerts",
    badge: "Pillar 04 · Leakage & Anomaly Alerts",
    title: "Automated Operational & Financial Guardrails",
    icon: AlertTriangle,
    summary:
      "BizFlow continuously scans active and completed work orders to surface revenue leakage and SLA bottlenecks before they become write-offs.",
    capabilities: [
      "DELIVERED_UNPAID (High Severity): Triggers immediately if a device is marked Delivered while a positive balance remains uncollected.",
      "READY_UNPAID (Medium Severity): Flags completed jobs waiting for pickup that still have an unpaid balance.",
      "OVERDUE_WORK_ORDER (Medium Severity): Highlights active tickets that have crossed their promised due date.",
      "UNSETTLED_TECH_CASH (High Severity): Alerts managers when unsettled technician cash exceeds the ₹2,000 threshold.",
    ],
  },
  {
    id: "team-rbac",
    badge: "Pillar 05 · Role-Based Access & Multi-Workspace",
    title: "5-Role Operational Hierarchy",
    icon: Users,
    summary:
      "Give every staff member the exact tools they need without exposing owner profit summaries or sensitive payment reversal controls.",
    capabilities: [
      "5 built-in roles: OWNER, MANAGER, RECEPTIONIST, TECHNICIAN, and STAFF.",
      "Server-enforced RBAC checks on every server action and API route—mirrored by role-aware sidebar navigation and action buttons.",
      "Multi-workspace switcher allows a single user account to own or participate in multiple branch locations or business lines.",
      "Workload visibility shows active job counts and unsettled cash balances per technician on the Team & Cash page.",
    ],
  },
  {
    id: "audit-security",
    badge: "Pillar 06 · Auditability & Data Integrity",
    title: "Append-Only Ledgers & PostgreSQL RLS",
    icon: Database,
    summary:
      "Financial and operational records cannot be silently deleted or overwritten.",
    capabilities: [
      "Database-level immutability triggers block DELETE on payments, work order events, and audit logs.",
      "Payments can only be reversed via an authorized Void action that requires a written reason and logs the voiding user and timestamp.",
      "Idempotency keys prevent duplicate payment recording on slow or retried mobile connections.",
      "Row-Level Security (RLS) policies on all 79 PostgreSQL tables (274 policies) enforce strict tenant isolation across all 6 business categories.",
    ],
  },
];

export default function FeaturesPage() {
  return (
    <div>
      {/* Hero */}
      <section className="border-b border-[#E6E4DD] bg-[#FAF8F5] py-14 sm:py-18">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
              Platform Capabilities
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#141413] sm:text-4xl">
              Every feature built for service floor discipline and cash accuracy.
            </h1>
            <p className="mt-3 text-base leading-relaxed text-[#6E6C65]">
              Explore how BizFlow combines stage-gated work orders, the MoneyGuard integer-paise ledger, private evidence storage, and role-based permissions in one unified workspace.
            </p>
          </div>
        </div>
      </section>

      {/* Feature Pillars */}
      <section className="border-b border-[#E6E4DD] bg-white py-16">
        <div className="mx-auto max-w-[1200px] space-y-8 px-4 sm:px-6">
          {FEATURE_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.id}
                id={pillar.id}
                className="rounded-lg border border-[#E6E4DD] bg-[#FAF8F5] p-6 sm:p-8"
              >
                <div className="grid gap-6 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <div className="inline-flex items-center gap-2 rounded bg-[#E8F0EC] px-2.5 py-1 text-xs font-semibold text-[#1B4332]">
                      <Icon className="h-3.5 w-3.5" />
                      <span>{pillar.badge}</span>
                    </div>
                    <h2 className="mt-3 text-xl font-bold tracking-tight text-[#141413] sm:text-2xl">
                      {pillar.title}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-[#6E6C65]">{pillar.summary}</p>
                  </div>

                  <div className="lg:col-span-7">
                    <div className="rounded-md border border-[#E6E4DD] bg-white p-5">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#6E6C65]">
                        Verified Production Capabilities
                      </p>
                      <ul className="mt-3 space-y-3">
                        {pillar.capabilities.map((item) => (
                          <li key={item} className="flex items-start gap-2.5 text-sm text-[#3D3C38]">
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1B4332]" />
                            <span className="leading-relaxed">{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Honest Integration Boundary Notice */}
      <section className="border-b border-[#E6E4DD] bg-[#FAF8F5] py-14">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="rounded-lg border border-[#E6E4DD] bg-white p-6 sm:p-8">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
              <ShieldCheck className="h-4 w-4" />
              <span>Transparent Integration Status</span>
            </div>
            <h2 className="mt-2 text-xl font-bold text-[#141413]">
              What runs natively today vs. upcoming external connectors
            </h2>
            <p className="mt-2 text-sm text-[#6E6C65]">
              We never disguise demo mocks as live third-party integrations. Here is the exact operational status of every module in BizFlow:
            </p>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <div className="rounded-md border border-[#E6E4DD] bg-[#FAF8F5] p-4">
                <span className="rounded bg-[#E8F0EC] px-2 py-0.5 text-xs font-semibold text-[#1B4332]">
                  Live in Production Now
                </span>
                <ul className="mt-3 space-y-2 text-xs text-[#3D3C38]">
                  <li>• 6 Dedicated Industry Operation Suites (Repair, Home Services, Salon, Coaching, Retail POS, Agency)</li>
                  <li>• Server-Side Gemini Multimodal AI Intake (Marathi, Hindi, English, Voice Notes &amp; Device Photos) with Safe Demo Fallback</li>
                  <li>• Official Meta WhatsApp Cloud API Webhook Endpoint (/api/webhooks/whatsapp) with HMAC-SHA256 Verification</li>
                  <li>• Integer-Paise MoneyGuard Ledger, Void Controls &amp; Technician Cash Settlements</li>
                  <li>• Private Diagnostic Evidence Vault (Supabase Storage + Local Fallback)</li>
                  <li>• Rule-Based Leakage &amp; Overdue Anomaly Scanner</li>
                </ul>
              </div>
              <div className="rounded-md border border-[#E6E4DD] bg-[#FAF8F5] p-4">
                <span className="rounded border border-[#E6E4DD] bg-white px-2 py-0.5 text-xs font-semibold text-[#6E6C65]">
                  Requires External API Credentials / Roadmap
                </span>
                <ul className="mt-3 space-y-2 text-xs text-[#6E6C65]">
                  <li>• Live Meta WhatsApp Cloud API delivery requires your WABA Phone Number ID, App Secret &amp; Verify Token in Settings</li>
                  <li>• Live Gemini Multimodal extraction requires GEMINI_API_KEY in server .env (falls back to deterministic parser when unset)</li>
                  <li>• Server-side Razorpay subscription billing &amp; HMAC-SHA256 webhook verification (/api/webhooks/razorpay) activate once RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET &amp; RAZORPAY_WEBHOOK_SECRET are configured</li>
                  <li>• Public unauthenticated customer self-tracking portal</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="bg-white py-14">
        <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6">
          <div>
            <h2 className="text-xl font-bold text-[#141413]">Ready to test these features in a live workspace?</h2>
            <p className="mt-1 text-sm text-[#6E6C65]">
              Create a free organization workspace in under two minutes.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-md bg-[#1B4332] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#143325]"
            >
              <span>Start Free Workspace</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/solutions"
              className="inline-flex items-center gap-2 rounded-md border border-[#E6E4DD] bg-[#FAF8F5] px-4 py-2.5 text-sm font-medium text-[#141413] hover:bg-[#F3F1EC]"
            >
              <span>Browse Industry Solutions</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
