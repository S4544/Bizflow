import Link from "next/link";
import { CheckCircle2, Layers, Lock, ShieldCheck, Sparkles } from "lucide-react";

const AUTH_SUITES = [
  "🔧 Mobile & Laptop Repair (IMEI + Parts)",
  "❄️ RO, AC & Home Services (Checklists + AMC)",
  "✂️ Salons & Beauty Studios (POS + Commissions)",
  "🎓 Coaching & Training (Batches + Installments)",
  "🛒 Retail & Wholesale POS (Barcode + GST)",
  "🚀 Agencies & Studios (Projects + Timesheets)",
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#FAF8F5]">
      {/* Top Bar */}
      <header className="border-b border-[#E6E4DD] bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1B4332] text-xs font-bold tracking-wider text-white shadow-xs"
              aria-hidden
            >
              BF
            </div>
            <div>
              <p className="text-base font-bold leading-tight text-[#141413]">BizFlow OS</p>
              <p className="text-[11px] text-[#6E6C65]">
                Work. Trust. Achieve.
              </p>
            </div>
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/contact"
              className="hidden rounded-full border border-[#E6E4DD] bg-[#FAF8F5] px-3 py-1.5 text-xs font-medium text-[#3D3C38] hover:border-[#1B4332] hover:text-[#141413] sm:inline-block"
            >
              Need onboarding help?
            </Link>
            <Link
              href="/"
              className="text-xs font-semibold text-[#1B4332] hover:underline"
            >
              ← Back to Home
            </Link>
          </div>
        </div>
      </header>

      {/* Main Split-Screen Auth Stage */}
      <main className="mx-auto my-8 w-full max-w-[1140px] px-4 sm:px-6">
        <div className="grid overflow-hidden rounded-2xl border border-[#E6E4DD] bg-white shadow-[0_24px_60px_rgba(20,20,19,0.08)] lg:grid-cols-12">
          {/* Left Animated Product Showcase Panel (Zoho One + CRMForce Auth style) */}
          <div className="bf-auth-mesh relative flex flex-col justify-between overflow-hidden p-7 text-white lg:col-span-6 lg:p-10">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-[#6EE7B7]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Unified 6-Vertical Business Operating System</span>
              </span>

              <h1 className="mt-4 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Run your counter, service bench, inventory, and cash ledger in one place.
              </h1>
              <p className="mt-2.5 text-xs leading-relaxed text-[#D8E6DF] sm:text-sm">
                Sign in or create your workspace to run your business with accurate payment tracking, private data protection, and team access controls.
              </p>

              {/* Animated Floating Workspace Preview Graphic */}
              <div className="relative mt-6 rounded-xl border border-white/15 bg-white/10 p-4 backdrop-blur-xs">
                <div className="flex items-center justify-between border-b border-white/10 pb-2.5 text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#EF4444]" />
                    <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />
                    <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                    <span className="ml-1 font-semibold text-white">
                      MoneyGuard &amp; Multi-Suite Guardrails
                    </span>
                  </div>
                  <span className="rounded bg-[#10B981]/20 px-2 py-0.5 font-mono text-[10px] font-bold text-[#6EE7B7]">
                    PRIVATE WORKSPACE
                  </span>
                </div>

                {/* Custom Vector Security & Ledger Illustration */}
                <svg
                  viewBox="0 0 380 110"
                  className="mt-3 h-24 w-full"
                  role="img"
                  aria-label="Visual diagram of 6 business suites connected to MoneyGuard payment tracking and private workspace protection"
                >
                  <rect x="4" y="8" width="110" height="42" rx="8" fill="#133124" stroke="#34D399" strokeWidth="1" />
                  <text x="16" y="26" fill="#6EE7B7" fontSize="9" fontWeight="bold">
                    WORK ORDERS &amp; POS
                  </text>
                  <text x="16" y="40" fill="#FFFFFF" fontSize="11" fontWeight="bold">
                    WO-1042 · ₹6,800
                  </text>

                  <rect x="4" y="58" width="110" height="42" rx="8" fill="#133124" stroke="#818CF8" strokeWidth="1" />
                  <text x="16" y="76" fill="#A5B4FC" fontSize="9" fontWeight="bold">
                    AI WHATSAPP INTAKE
                  </text>
                  <text x="16" y="90" fill="#FFFFFF" fontSize="11" fontWeight="bold">
                    Marathi · Hindi · EN
                  </text>

                  {/* Animated Connector Lines */}
                  <path d="M114 29 L152 54" stroke="#34D399" strokeWidth="1.8" strokeDasharray="3 3" />
                  <path d="M114 79 L152 54" stroke="#818CF8" strokeWidth="1.8" strokeDasharray="3 3" />

                  {/* Central Hub */}
                  <rect x="152" y="24" width="106" height="60" rx="12" fill="#FFFFFF" />
                  <text x="166" y="47" fill="#1B4332" fontSize="10" fontWeight="bold">
                    BIZFLOW CORE OS
                  </text>
                  <text x="166" y="62" fill="#141413" fontSize="9">
                    Accurate Payment Tracking
                  </text>
                  <text x="166" y="74" fill="#15803D" fontSize="8" fontWeight="bold">
                    ● Private &amp; Verified
                  </text>

                  <path d="M258 54 L286 54" stroke="#34D399" strokeWidth="2" />

                  {/* Right Output Box */}
                  <rect x="286" y="20" width="90" height="68" rx="10" fill="#0F172A" stroke="#34D399" strokeWidth="1.2" />
                  <text x="296" y="40" fill="#6EE7B7" fontSize="9" fontWeight="bold">
                    NET PROFIT
                  </text>
                  <text x="296" y="58" fill="#FFFFFF" fontSize="13" fontWeight="bold">
                    ₹1,84,500
                  </text>
                  <text x="296" y="74" fill="#94A3B8" fontSize="8">
                    0 Unsettled Leaks
                  </text>
                </svg>

                {/* 6 Business Badges Grid */}
                <div className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {AUTH_SUITES.map((item) => (
                    <div
                      key={item}
                      className="rounded-lg border border-white/10 bg-black/20 px-2.5 py-1.5 text-[11px] font-medium text-white/90"
                    >
                      {item}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Bottom Security Footer inside Left Panel */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-4 text-xs text-[#D8E6DF]">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[#6EE7B7]" />
                <span>Your business information stays private</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-[#6EE7B7]" />
                <span>Secure login with team access controls</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-[#6EE7B7]" />
                <span>Important business activities are recorded</span>
              </span>
            </div>
          </div>

          {/* Right Form Container */}
          <div className="flex flex-col justify-center bg-white p-6 sm:p-10 lg:col-span-6">
            <div className="mx-auto w-full max-w-md">{children}</div>

            <div className="mx-auto mt-6 flex w-full max-w-md flex-wrap items-center justify-between gap-2 border-t border-[#E6E4DD] pt-4 text-[11px] text-[#6E6C65]">
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" />
                14-Day Free Trial · Work. Trust. Achieve.
              </span>
              <span>No credit card required</span>
            </div>
          </div>
        </div>
      </main>

      {/* Bottom Legal Bar */}
      <footer className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-2 border-t border-[#E6E4DD] px-4 py-5 text-xs text-[#6E6C65] sm:px-6">
        <span>BizFlow Multi-Business Operations &amp; Financial Accountability Platform</span>
        <div className="flex gap-4">
          <Link href="/privacy" className="hover:underline">
            Privacy
          </Link>
          <Link href="/terms" className="hover:underline">
            Terms
          </Link>
          <Link href="/help" className="hover:underline">
            Help Center
          </Link>
          <Link href="/contact" className="hover:underline">
            Contact
          </Link>
        </div>
      </footer>
    </div>
  );
}
