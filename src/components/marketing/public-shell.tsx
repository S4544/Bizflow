import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { ChevronDown, ShieldCheck } from "lucide-react";
import {
  FloatingQuickActions,
  ScrollProgressAndBanner,
} from "@/components/marketing/marketing-interactive-bar";
import { FloatingAiAssistant } from "@/features/ai/floating-assistant";

const SOLUTION_LINKS = [
  { href: "/solutions/repair-centers", label: "Mobile & Laptop Repair", badge: "Suite" },
  { href: "/solutions/home-services", label: "RO, AC & Home Services", badge: "Suite" },
  { href: "/solutions/salons", label: "Salons & Beauty Studios", badge: "Suite" },
  { href: "/solutions/coaching", label: "Coaching & Training", badge: "Suite" },
  { href: "/solutions/retail", label: "Retail & Wholesale POS", badge: "Suite" },
  { href: "/solutions/agencies", label: "Agencies & Studios", badge: "Suite" },
];

export function PublicNavbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-[#EAEBF2]/90 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6">
        {/* Left: Reference-Inspired Geometric Cluster Logo + Brand Lockup */}
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <svg
            viewBox="0 0 32 32"
            className="h-8 w-8 shrink-0"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="bfNavGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#6366F1" />
                <stop offset="55%" stopColor="#3B82F6" />
                <stop offset="100%" stopColor="#10B981" />
              </linearGradient>
            </defs>
            <rect x="4" y="4" width="10" height="10" rx="3.5" fill="url(#bfNavGrad)" />
            <rect x="17" y="4" width="11" height="10" rx="3.5" fill="#4F46E5" opacity="0.85" />
            <rect x="4" y="17" width="11" height="11" rx="3.5" fill="#10B981" />
            <rect x="18" y="17" width="10" height="11" rx="3.5" fill="#1B4332" />
          </svg>
          <div className="flex flex-col">
            <span className="text-[17px] font-bold tracking-tight text-[#14142B]">BizFlow</span>
            <span className="whitespace-nowrap text-[10px] font-medium text-[#64748B]">
              Work. Trust. Achieve.
            </span>
          </div>
        </Link>

        {/* Center: Clean Airy Centered Navigation */}
        <nav className="hidden items-center gap-6 lg:flex" aria-label="Main navigation">
          <Link
            href="/"
            className="text-sm font-medium text-[#3D3C52] transition hover:text-[#4F46E5]"
          >
            Home
          </Link>
          <Link
            href="/about"
            className="text-sm font-medium text-[#3D3C52] transition hover:text-[#4F46E5]"
          >
            About
          </Link>
          <Link
            href="/features"
            className="inline-flex items-center gap-1 text-sm font-medium text-[#3D3C52] transition hover:text-[#4F46E5]"
          >
            <span>Features</span>
            <ChevronDown className="h-3.5 w-3.5 opacity-60" />
          </Link>
          <Link
            href="/solutions"
            className="inline-flex items-center gap-1 text-sm font-medium text-[#3D3C52] transition hover:text-[#4F46E5]"
          >
            <span>Solutions</span>
            <ChevronDown className="h-3.5 w-3.5 opacity-60" />
          </Link>
          <Link
            href="/pricing"
            className="text-sm font-medium text-[#3D3C52] transition hover:text-[#4F46E5]"
          >
            Pricing
          </Link>
          <Link
            href="/security"
            className="text-sm font-medium text-[#3D3C52] transition hover:text-[#4F46E5]"
          >
            Security
          </Link>
          <Link
            href="/faq"
            className="text-sm font-medium text-[#3D3C52] transition hover:text-[#4F46E5]"
          >
            FAQ
          </Link>
          <Link
            href="/support"
            className="text-sm font-medium text-[#3D3C52] transition hover:text-[#4F46E5]"
          >
            Support
          </Link>
        </nav>

        {/* Right: Clean Text Sign In + Elevated Rounded-Full Gradient CTA */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <Link
            href="/login"
            className="bf-pressable whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold text-[#1E1B4B] transition hover:bg-[#F3F4FA] sm:text-sm"
          >
            Sign In
          </Link>
          <Link
            href="/register"
            className="bf-pressable whitespace-nowrap rounded-full bg-gradient-to-r from-[#4F46E5] to-[#6366F1] px-4 py-2 text-xs font-semibold text-white shadow-[0_8px_20px_rgba(79,70,229,0.28)] transition hover:brightness-105 sm:px-5 sm:text-sm"
          >
            <span className="sm:hidden">Start Free</span>
            <span className="hidden sm:inline">Sign Up Free</span>
          </Link>
        </div>
      </div>

      {/* Tablet & Mobile horizontal navigation bar */}
      <div className="flex items-center gap-4 overflow-x-auto border-t border-[#ECEEF6] bg-white/95 px-4 py-2 text-xs font-medium text-[#3D3C52] lg:hidden">
        <Link href="/features" className="shrink-0 hover:text-[#4F46E5]">
          Features
        </Link>
        <Link href="/solutions" className="shrink-0 hover:text-[#4F46E5]">
          Solutions
        </Link>
        <Link href="/pricing" className="shrink-0 hover:text-[#4F46E5]">
          Pricing
        </Link>
        <Link href="/security" className="shrink-0 hover:text-[#4F46E5]">
          Security
        </Link>
        <Link href="/faq" className="shrink-0 hover:text-[#4F46E5]">
          FAQ
        </Link>
        <Link href="/support" className="shrink-0 hover:text-[#4F46E5]">
          Support
        </Link>
        <Link href="/help" className="shrink-0 hover:text-[#4F46E5]">
          Help Center
        </Link>
        <Link href="/about" className="shrink-0 hover:text-[#4F46E5]">
          About
        </Link>
        <Link href="/contact" className="shrink-0 hover:text-[#4F46E5]">
          Contact
        </Link>
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="border-t border-[#E6E4DD] bg-[#F3F1EC]">
      <div className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#1B4332] text-xs font-bold text-white">
                BF
              </span>
              <span className="text-base font-bold tracking-tight text-[#141413]">BizFlow</span>
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#6E6C65]">
              Business operations, workflow clarity, and accurate payment tracking for repair shops, home service teams, salons, coaching institutes, retail stores, and agencies.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-md border border-[#E6E4DD] bg-white px-3 py-1.5 text-xs text-[#3D3C38]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#1B4332]" />
              <span>Your business information stays private &amp; every activity is recorded</span>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#141413]">Product</p>
            <ul className="mt-3 space-y-2.5 text-sm text-[#6E6C65]">
              <li>
                <Link href="/features" className="hover:text-[#141413]">
                  Platform Features
                </Link>
              </li>
              <li>
                <Link href="/pricing" className="hover:text-[#141413]">
                  Pricing &amp; Plans
                </Link>
              </li>
              <li>
                <Link href="/solutions" className="hover:text-[#141413]">
                  Industry Solutions
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-[#141413]">
                  Workspace Sign In
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-[#141413]">
                  Create Workspace
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#141413]">Solutions</p>
            <ul className="mt-3 space-y-2.5 text-sm text-[#6E6C65]">
              {SOLUTION_LINKS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="hover:text-[#141413]">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#141413]">Company &amp; Legal</p>
            <ul className="mt-3 space-y-2.5 text-sm text-[#6E6C65]">
              <li>
                <Link href="/about" className="hover:text-[#141413]">
                  About BizFlow
                </Link>
              </li>
              <li>
                <Link href="/security" className="hover:text-[#141413]">
                  Security Architecture
                </Link>
              </li>
              <li>
                <Link href="/faq" className="hover:text-[#141413]">
                  Frequently Asked Questions
                </Link>
              </li>
              <li>
                <Link href="/help" className="hover:text-[#141413]">
                  Help Center &amp; Guides
                </Link>
              </li>
              <li>
                <Link href="/support" className="hover:text-[#141413]">
                  Customer Support Desk
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#141413]">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-[#141413]">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-[#141413]">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href="/refund-policy" className="hover:text-[#141413]">
                  Refund &amp; Cancellation Policy
                </Link>
              </li>
              <li>
                <Link href="/cookies" className="hover:text-[#141413]">
                  Cookie Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[#E6E4DD] pt-6 text-xs text-[#6E6C65] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} BizFlow Operations Platform — Work. Trust. Achieve.</p>
          <div className="flex flex-wrap gap-4">
            <Link href="/privacy" className="hover:text-[#141413]">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-[#141413]">
              Terms
            </Link>
            <Link href="/help" className="hover:text-[#141413]">
              Documentation
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-[#FAF8F5] text-[#141413]">
      <ScrollProgressAndBanner />
      <PublicNavbar />
      <main className="flex-1">{children}</main>
      <PublicFooter />
      <FloatingQuickActions />
      <Suspense fallback={null}>
        <FloatingAiAssistant mode="public" />
      </Suspense>
    </div>
  );
}
