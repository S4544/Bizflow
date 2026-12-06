"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, FileText, MessageSquare, Sparkles, X } from "lucide-react";

export function ScrollProgressAndBanner() {
  const [scrollPct, setScrollPct] = useState(0);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  useEffect(() => {
    let rafId = 0;
    const updateScroll = () => {
      rafId = 0;
      const doc = document.documentElement;
      const total = doc.scrollHeight - doc.clientHeight;
      if (total <= 0) {
        setScrollPct(0);
        return;
      }
      setScrollPct(Math.min(100, Math.max(0, (window.scrollY / total) * 100)));
    };
    const onScroll = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(updateScroll);
      }
    };
    updateScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <>
      {/* Top Scroll Progress Bar */}
      <div className="fixed top-0 left-0 right-0 z-50 h-0.5 bg-transparent pointer-events-none">
        <div
          className="h-full bg-gradient-to-r from-[#4F46E5] via-[#3B82F6] to-[#10B981] transition-all duration-150"
          style={{ width: `${scrollPct}%` }}
        />
      </div>

      {/* Dismissible Light Luminous Announcement Bar */}
      {!bannerDismissed && (
        <div className="relative z-40 border-b border-[#E8EAF4] bg-gradient-to-r from-[#F5F4FF] via-[#FFFFFF] to-[#EEF9F3] px-4 py-1.5 text-xs text-[#1E1B4B]">
          <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#4F46E5] to-[#6366F1] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-xs">
                <Sparkles className="h-3 w-3" />
                14-Day Free Trial
              </span>
              <span className="font-medium text-[#312E81]">
                BizFlow — Work. Trust. Achieve. All 6 Business Suites + MoneyGuard Ledger — start free, no credit card.
              </span>
              <Link
                href="/register"
                className="inline-flex items-center gap-1 font-semibold text-[#4F46E5] underline decoration-[#4F46E5]/30 underline-offset-2 hover:text-[#3730A3]"
              >
                <span>Get Started</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              aria-label="Dismiss announcement"
              className="cursor-pointer rounded p-1 text-[#6E6C65] transition hover:bg-[#ECEEF8] hover:text-[#141413]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function FloatingQuickActions() {
  return (
    <div className="fixed bottom-5 right-5 z-40 hidden flex-col items-end gap-2.5 sm:flex no-print">
      <Link
        href="/register"
        className="bf-pressable group flex items-center gap-2 rounded-full border border-[#E6E4DD] bg-white px-4 py-2.5 text-xs font-semibold text-[#141413] shadow-[0_8px_24px_rgba(20,20,19,0.12)] transition hover:border-[#1B4332] hover:bg-[#FAF8F5]"
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#E8F0EC] text-[#1B4332]">
          <FileText className="h-3.5 w-3.5" />
        </span>
        <span>Create Free Job / Bill</span>
      </Link>

      <Link
        href="/contact"
        className="bf-pressable flex items-center gap-2 rounded-full bg-[#16A34A] px-4 py-2.5 text-xs font-semibold text-white shadow-[0_8px_24px_rgba(22,163,74,0.32)] transition hover:bg-[#15803D]"
      >
        <span className="relative flex h-2.5 w-2.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-white" />
        </span>
        <MessageSquare className="h-3.5 w-3.5" />
        <span>WhatsApp &amp; Desk Support</span>
      </Link>
    </div>
  );
}
