import Link from "next/link";
import { HelpCircle, ShieldCheck } from "lucide-react";

const FAQ_SECTIONS = [
  {
    category: "Platform & Multi-Category Architecture",
    items: [
      {
        q: "Can one BizFlow account manage multiple businesses or branches?",
        a: "Yes. A single authenticated user can create or join multiple organization workspaces across all six supported categories (Repair, Home Services, Salon, Coaching, Retail POS, and Agencies) and switch between them instantaneously. Each organization also supports multiple physical branches with role-scoped branch access.",
      },
      {
        q: "How does BizFlow prevent floating-point rounding errors in financial reports?",
        a: "Every monetary value across all 79 PostgreSQL tables—whether a repair estimate, spare part cost, GST POS tax line, salon stylist commission, coaching fee installment, or agency retainer—is stored and calculated in integer paise (1 INR = 100 paise).",
      },
      {
        q: "Can a receptionist or technician delete a payment or alter financial history?",
        a: "No. Payments, work order timeline events, and audit logs are protected by PostgreSQL append-only triggers (trg_immutable_payment, trg_immutable_audit_log, trg_immutable_work_order_event). Only an authorized Owner or Manager can void an erroneous payment, which preserves the original row and records a mandatory written audit reason.",
      },
    ],
  },
  {
    category: "Subscriptions, Free Trial & Data Ownership",
    items: [
      {
        q: "What happens when a 14-day Free Trial or subscription expires?",
        a: "BizFlow never holds your business records hostage. If a trial or subscription expires, your workspace enters a configurable grace period and then transitions to read-and-export mode—meaning you can always view and export 100% of your customers, invoices, and ledgers while deciding on a plan.",
      },
      {
        q: "How are subscription payments processed in India?",
        a: "BizFlow uses a server-side Razorpay payment gateway architecture with constant-time HMAC-SHA256 payment and webhook signature verification, idempotency protection, and automatic 18% GST invoice generation.",
      },
    ],
  },
  {
    category: "Security, Privacy & AI Integrations",
    items: [
      {
        q: "Are diagnostic device photos and PDF documents publicly accessible?",
        a: "Never. All evidence uploads are validated via binary magic-byte inspection and stored in a private Supabase Storage bucket (evidence-vault). Every file download is authenticated and verified against the caller's active organization membership.",
      },
      {
        q: "Does BizFlow send customer data to external AI models automatically?",
        a: "No. By default, BizFlow uses a deterministic, local multilingual rules parser (English, Hindi, and Marathi) that runs entirely inside your application server. Optional Gemini multimodal extraction and Meta WhatsApp Cloud webhooks only activate if the workspace owner explicitly configures live API credentials.",
      },
    ],
  },
];

export default function FaqPage() {
  return (
    <div>
      <section className="border-b border-[#E6E4DD] bg-[#FAF8F5] py-14 sm:py-18">
        <div className="mx-auto max-w-[1000px] px-4 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
            Frequently Asked Questions
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#141413] sm:text-4xl">
            Clear answers on operations, security, billing, and data ownership.
          </h1>
          <p className="mt-3 text-base text-[#6E6C65]">
            BizFlow — Work. Trust. Achieve. Built for small and growing businesses across India and beyond.
          </p>
        </div>
      </section>

      <section className="bg-white py-16">
        <div className="mx-auto max-w-[1000px] space-y-10 px-4 sm:px-6">
          {FAQ_SECTIONS.map((sec) => (
            <div key={sec.category} className="space-y-4">
              <h2 className="border-b border-[#E6E4DD] pb-2 text-lg font-bold text-[#141413]">
                {sec.category}
              </h2>
              <div className="space-y-4">
                {sec.items.map((item) => (
                  <div
                    key={item.q}
                    className="rounded-xl border border-[#E6E4DD] bg-[#FAF8F5] p-5"
                  >
                    <h3 className="flex items-start gap-2 text-sm font-bold text-[#141413]">
                      <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#1B4332]" />
                      <span>{item.q}</span>
                    </h3>
                    <p className="mt-2 pl-6 text-sm leading-relaxed text-[#3D3C38]">
                      {item.a}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ))}

          <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-[#1B4332]/20 bg-[#E8F0EC] p-6 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-6 w-6 shrink-0 text-[#1B4332]" />
              <div>
                <p className="text-sm font-bold text-[#141413]">
                  Have a technical or enterprise onboarding question?
                </p>
                <p className="text-xs text-[#3D3C38]">
                  Reach our engineering and customer support team directly.
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <Link
                href="/support"
                className="rounded-md bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white hover:bg-[#143325]"
              >
                Open Support Desk
              </Link>
              <Link
                href="/register"
                className="rounded-md border border-[#1B4332] bg-white px-4 py-2 text-xs font-semibold text-[#1B4332] hover:bg-[#FAF8F5]"
              >
                Start Free Trial
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
