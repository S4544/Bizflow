import Link from "next/link";
import { ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";
import { DEFAULT_SAAS_PLANS } from "@/domain/calculations/subscription";
import { formatINR } from "@/domain/calculations/money";

export default function PricingPage() {
  const plans = Object.values(DEFAULT_SAAS_PLANS);

  return (
    <div>
      <section className="border-b border-[#E6E4DD] bg-[#FAF8F5] py-14 sm:py-18">
        <div className="mx-auto max-w-[1200px] px-4 text-center sm:px-6">
          <span className="rounded bg-[#E8F0EC] px-2.5 py-1 text-xs font-semibold text-[#1B4332]">
            Transparent India-First SaaS Pricing · Work. Trust. Achieve.
          </span>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#141413] sm:text-4xl">
            Start with a 14-day Free Trial. Scale as your branches and team grow.
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-base leading-relaxed text-[#6E6C65]">
            Every plan includes your tailored business workspace, private data protection, MoneyGuard accurate payment tracking, BizFlow AI Assistant, and full ownership of your business records.
          </p>
        </div>
      </section>

      <section className="border-b border-[#E6E4DD] bg-white py-16">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-5">
            {plans.map((p) => {
              const isPopular = p.code === "GROWTH";
              return (
                <div
                  key={p.code}
                  className={`flex flex-col justify-between rounded-xl border p-5 ${
                    isPopular
                      ? "border-2 border-[#1B4332] bg-[#FAF8F5] shadow-sm"
                      : "border-[#E6E4DD] bg-white"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#1B4332]">
                        {p.name}
                      </span>
                      {isPopular && (
                        <span className="rounded-full bg-[#1B4332] px-2 py-0.5 text-[10px] font-bold text-white">
                          MOST POPULAR
                        </span>
                      )}
                    </div>
                    <p className="mt-3 text-3xl font-bold tabular-nums text-[#141413]">
                      {formatINR(p.monthlyPricePaise)}
                      <span className="text-xs font-normal text-[#6E6C65]">/month</span>
                    </p>
                    <p className="mt-1 text-[11px] text-[#6E6C65]">
                      {p.annualPricePaise > 0
                        ? `Or ${formatINR(p.annualPricePaise)}/year (2 months free)`
                        : "14 days · No credit card required"}
                    </p>
                    <p className="mt-3 text-xs leading-relaxed text-[#3D3C38]">{p.tagline}</p>

                    <div className="mt-4 border-t border-[#E6E4DD] pt-3 text-xs text-[#3D3C38]">
                      <p className="font-semibold text-[#141413]">Quotas &amp; Limits:</p>
                      <ul className="mt-2 space-y-1.5">
                        <li>• Up to <strong>{p.limits.maxBranches}</strong> branch(es)</li>
                        <li>• Up to <strong>{p.limits.maxStaffMembers}</strong> staff members</li>
                        <li>• Up to <strong>{p.limits.maxMonthlyOrders.toLocaleString("en-IN")}</strong> monthly orders</li>
                      </ul>
                    </div>

                    <ul className="mt-4 space-y-2 border-t border-[#E6E4DD] pt-3 text-xs text-[#3D3C38]">
                      {p.highlights.map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1B4332]" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6 pt-3">
                    <Link
                      href="/register"
                      className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-4 py-2.5 text-xs font-semibold transition ${
                        isPopular
                          ? "bg-[#1B4332] text-white hover:bg-[#143325]"
                          : "border border-[#1B4332] bg-white text-[#1B4332] hover:bg-[#FAF8F5]"
                      }`}
                    >
                      <span>Start 14-Day Free Trial</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-4 rounded-xl border border-[#E6E4DD] bg-[#FAF8F5] p-5 sm:flex-row">
            <div className="flex items-center gap-3 text-xs text-[#3D3C38]">
              <ShieldCheck className="h-5 w-5 shrink-0 text-[#1B4332]" />
              <span>
                <strong>Customer Data Ownership Guarantee:</strong> Cancel anytime in 1 click. Even if a trial or subscription expires, full read access and JSON data export remain permanently available.
              </span>
            </div>
            <div className="flex shrink-0 gap-3 text-xs font-semibold">
              <Link href="/refund-policy" className="text-[#1B4332] hover:underline">
                Refund &amp; Cancellation Policy →
              </Link>
              <Link href="/faq" className="text-[#1B4332] hover:underline">
                Billing FAQ →
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
