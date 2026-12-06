import Link from "next/link";
import { ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";

const PRINCIPLES = [
  {
    title: "Exact Integer-Paise Financial Accounting",
    detail:
      "Every quote, customer payment, spare-part cost, and technician cash handover is stored and computed in integer paise (1 INR = 100 paise) inside pure domain services—never rounded inline inside UI templates.",
  },
  {
    title: "Append-Only Operational & Financial History",
    detail:
      "Service shops lose trust when payment records or status notes disappear. In BizFlow, payments, work order events, and audit logs cannot be deleted; payment corrections require an explicit void with a permanent audit reason.",
  },
  {
    title: "Template-Driven Workflow Discipline",
    detail:
      "Whether a technician is replacing a MacBook motherboard or calibrating an RO purifier’s TDS level, stage checklists and automatic warranty windows live in explicit workflow templates.",
  },
  {
    title: "Strict Tenant & Role Isolation",
    detail:
      "Workspace scope is always resolved server-side from authenticated session context and enforced by PostgreSQL Row-Level Security (RLS), with role-specific guards across Owner, Manager, Receptionist, Technician, and Staff seats.",
  },
];

export default function AboutPage() {
  return (
    <div>
      <section className="border-b border-[#E6E4DD] bg-[#FAF8F5] py-14 sm:py-18">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
              About BizFlow
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#141413] sm:text-4xl">
              Software built for the real operating floor of service businesses.
            </h1>
            <p className="mt-3 text-base leading-relaxed text-[#6E6C65]">
              BizFlow was created to replace fragile paper registers, disconnected spreadsheet tabs, and unverified WhatsApp cash threads with a single, auditable operating system.
            </p>
          </div>
        </div>
      </section>

      <section className="border-b border-[#E6E4DD] bg-white py-16">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <h2 className="text-2xl font-bold tracking-tight text-[#141413]">
            Our Engineering &amp; Product Principles
          </h2>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {PRINCIPLES.map((p) => (
              <div key={p.title} className="rounded-lg border border-[#E6E4DD] bg-[#FAF8F5] p-6">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#1B4332]">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Architectural Standard</span>
                </div>
                <h3 className="mt-2 text-base font-bold text-[#141413]">{p.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#6E6C65]">{p.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#FAF8F5] py-14">
        <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-1 h-5 w-5 shrink-0 text-[#1B4332]" />
            <div>
              <h2 className="text-lg font-bold text-[#141413]">
                Experience BizFlow with your own service team
              </h2>
              <p className="mt-1 text-sm text-[#6E6C65]">
                Create an isolated organization workspace and start tracking jobs in minutes.
              </p>
            </div>
          </div>
          <Link
            href="/register"
            className="inline-flex items-center gap-2 rounded-md bg-[#1B4332] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#143325]"
          >
            <span>Start Free Workspace</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
