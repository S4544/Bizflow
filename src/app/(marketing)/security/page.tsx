import Link from "next/link";
import { Lock, Server, ShieldCheck, FileCheck2 } from "lucide-react";

const SECURITY_PILLARS = [
  {
    icon: ShieldCheck,
    title: "100% PostgreSQL Row-Level Security (79 Tables, 274 Policies)",
    description:
      "Every business entity in BizFlow carries a mandatory organizationId foreign key and is protected by PostgreSQL Row-Level Security (RLS) policies enforcing organization membership at the database engine layer.",
  },
  {
    icon: Lock,
    title: "5-Role, 23-Permission Defense-in-Depth RBAC",
    description:
      "Every Server Action, API route, and domain service method independently verifies the caller's server-resolved role (OWNER, MANAGER, STAFF, RECEPTIONIST, TECHNICIAN). Organization IDs are never trusted from browser payloads.",
  },
  {
    icon: FileCheck2,
    title: "Append-Only Financial & Audit Triggers",
    description:
      "Payment records, work order timeline events, and audit logs are protected by PostgreSQL BEFORE DELETE/UPDATE triggers (trg_immutable_payment, trg_immutable_audit_log, trg_immutable_work_order_event) to prevent silent tampering.",
  },
  {
    icon: Server,
    title: "Private Evidence Vault & Binary Magic-Byte Validation",
    description:
      "Uploaded diagnostic photos and service PDFs are verified against binary file signatures (JPEG, PNG, WebP, PDF) and stored under random UUID keys in a private storage bucket with sandboxed Content-Security-Policy headers.",
  },
];

export default function SecurityPage() {
  return (
    <div>
      <section className="border-b border-[#E6E4DD] bg-[#FAF8F5] py-14 sm:py-18">
        <div className="mx-auto max-w-[1000px] px-4 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
            Security &amp; Tenant Isolation Architecture
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#141413] sm:text-4xl">
            Engineered to protect your customer records and daily cash ledger.
          </h1>
          <p className="mt-3 text-base text-[#6E6C65]">
            BizFlow enforces tenant isolation, least-privilege database access (
            <code className="rounded bg-[#E8F0EC] px-1.5 py-0.5 font-mono text-xs text-[#1B4332]">
              bizflow_app
            </code>
            ), and append-only financial accountability across every layer of the stack.
          </p>
        </div>
      </section>

      <section className="bg-white py-16">
        <div className="mx-auto max-w-[1000px] px-4 sm:px-6">
          <div className="grid gap-6 sm:grid-cols-2">
            {SECURITY_PILLARS.map((p) => {
              const Icon = p.icon;
              return (
                <div
                  key={p.title}
                  className="rounded-xl border border-[#E6E4DD] bg-[#FAF8F5] p-6"
                >
                  <Icon className="h-6 w-6 text-[#1B4332]" />
                  <h2 className="mt-3 text-base font-bold text-[#141413]">{p.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#3D3C38]">
                    {p.description}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-10 rounded-xl border border-[#E6E4DD] bg-[#FAF8F5] p-6 text-sm text-[#3D3C38]">
            <h2 className="text-base font-bold text-[#141413]">
              Responsible Disclosure &amp; Security Contact
            </h2>
            <p className="mt-2 leading-relaxed">
              We welcome security researchers and enterprise customers to review our security controls. To report a potential vulnerability or request security documentation, contact{" "}
              <a
                href="mailto:security@bizflow.app"
                className="font-semibold text-[#1B4332] hover:underline"
              >
                security@bizflow.app
              </a>{" "}
              or submit a ticket via our{" "}
              <Link href="/support" className="font-semibold text-[#1B4332] hover:underline">
                Support Desk
              </Link>
              .
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
