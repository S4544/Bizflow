"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

export function ScrollReveal({
  children,
  delayMs = 0,
  className = "",
}: {
  children: ReactNode;
  delayMs?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(
    () => typeof window !== "undefined" && typeof IntersectionObserver === "undefined",
  );

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        }
      },
      {
        threshold: 0.12,
        rootMargin: "0px 0px -36px 0px",
      },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={delayMs > 0 ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={`bf-reveal ${visible ? "bf-reveal-visible" : ""} ${className}`.trim()}
    >
      {children}
    </div>
  );
}

export interface FaqItem {
  q: string;
  a: string;
}

export function InteractiveFaqList({ items }: { items: FaqItem[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="mt-8 grid gap-3.5 md:grid-cols-2">
      {items.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div
            key={item.q}
            className={`bf-interactive-card rounded-lg border bg-white transition-colors ${
              isOpen ? "border-[#1B4332]" : "border-[#E6E4DD]"
            }`}
          >
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              className="flex w-full items-center justify-between gap-3 p-5 text-left"
            >
              <span className="text-sm font-semibold text-[#141413]">{item.q}</span>
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-transform duration-300 ${
                  isOpen
                    ? "rotate-180 border-[#1B4332] bg-[#E8F0EC] text-[#1B4332]"
                    : "border-[#E6E4DD] bg-[#FAF8F5] text-[#6E6C65]"
                }`}
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </span>
            </button>

            <div
              className={`grid transition-all duration-300 ease-out ${
                isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
              }`}
            >
              <div className="overflow-hidden">
                <p className="border-t border-[#E6E4DD] px-5 pb-5 pt-3 text-xs leading-relaxed text-[#6E6C65]">
                  {item.a}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
