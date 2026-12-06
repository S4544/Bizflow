"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import {
  BookOpen,
  Building2,
  CheckCircle2,
  Clock,
  LifeBuoy,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Send,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { submitContactInquiryAction } from "@/server/actions/contact";
import { FormMessage } from "@/components/ui/form";

const SUPPORT_EMAIL =
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || "support@bizflow.app";
const SECURITY_EMAIL =
  process.env.NEXT_PUBLIC_SECURITY_EMAIL?.trim() || "security@bizflow.app";

const INQUIRY_CATEGORIES = [
  "Mobile & Laptop Repair Suite",
  "RO, AC & Home Services Suite",
  "Salon & Beauty Studio Suite",
  "Coaching & Training Institute Suite",
  "Retail & Wholesale POS Suite",
  "Agency & Consulting Studio Suite",
  "WhatsApp Cloud API & Gemini AI Intake Setup",
  "Enterprise Security & RLS Review",
];

export default function ContactPage() {
  const [pending, start] = useTransition();
  const [fullName, setFullName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [category, setCategory] = useState(INQUIRY_CATEGORIES[0]!);
  const [message, setMessage] = useState("");
  const [websiteHoneypot, setWebsiteHoneypot] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ticket, setTicket] = useState<{ ticketId: string; receivedAt: string } | null>(null);

  const handleSubmitInquiry = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      setError(null);
      setTicket(null);
      const res = await submitContactInquiryAction({
        fullName,
        businessName,
        phone,
        email,
        category,
        message,
        websiteHoneypot,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setTicket(res.data ?? null);
      setMessage("");
    });
  };

  return (
    <div>
      <section className="bf-hero-mesh border-b border-[#E6E4DD] py-14 sm:py-18">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E6E4DD] bg-white px-3.5 py-1 text-xs font-semibold text-[#1B4332] shadow-xs">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Direct Product Engineering &amp; Onboarding Desk</span>
              </span>
              <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#141413] sm:text-4xl">
                Get help onboarding your service shop or configuring workflows.
              </h1>
              <p className="mt-3 text-base leading-relaxed text-[#6E6C65]">
                Reach our product and engineering team directly for onboarding assistance, 6-business suite configuration, WhatsApp AI Intake setup, or security inquiries.
              </p>

              <div className="mt-6 flex flex-wrap gap-3 text-xs">
                <a
                  href={`mailto:${SUPPORT_EMAIL}`}
                  className="bf-pressable inline-flex items-center gap-2 rounded-full border border-[#E6E4DD] bg-white px-4 py-2 font-semibold text-[#141413] shadow-xs hover:border-[#1B4332]"
                >
                  <Mail className="h-4 w-4 text-[#1B4332]" />
                  <span>{SUPPORT_EMAIL}</span>
                </a>
                <a
                  href={`mailto:${SECURITY_EMAIL}`}
                  className="bf-pressable inline-flex items-center gap-2 rounded-full border border-[#E6E4DD] bg-white px-4 py-2 font-semibold text-[#141413] shadow-xs hover:border-[#1B4332]"
                >
                  <ShieldAlert className="h-4 w-4 text-[#1B4332]" />
                  <span>{SECURITY_EMAIL}</span>
                </a>
                <Link
                  href="/help"
                  className="bf-pressable inline-flex items-center gap-2 rounded-full bg-[#16A34A] px-4 py-2 font-semibold text-white shadow-xs hover:bg-[#15803D]"
                >
                  <MessageSquare className="h-4 w-4" />
                  <span>Self-Service Documentation</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-[#E6E4DD] bg-white p-5 shadow-md">
                <div className="flex items-center justify-between border-b border-[#E6E4DD] pb-3">
                  <span className="text-xs font-bold text-[#141413]">
                    BizFlow Onboarding &amp; Support Hub
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[10px] font-bold text-[#15803D]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#15803D]" />
                    Active Desk
                  </span>
                </div>

                <svg
                  viewBox="0 0 340 120"
                  className="mt-3 h-28 w-full"
                  role="img"
                  aria-label="Illustration of BizFlow multi-channel support, onboarding, and security desk"
                >
                  <rect x="6" y="8" width="328" height="104" rx="12" fill="#EEF5F0" />
                  <circle cx="58" cy="60" r="28" fill="#1B4332" />
                  <path
                    d="M46 60 L54 68 L72 50"
                    stroke="#6EE7B7"
                    strokeWidth="3.5"
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <rect x="104" y="24" width="212" height="22" rx="6" fill="#FFFFFF" />
                  <text x="116" y="39" fill="#141413" fontSize="10" fontWeight="bold">
                    ✓ 6 Business Verticals Pre-Configured
                  </text>
                  <rect x="104" y="52" width="212" height="22" rx="6" fill="#FFFFFF" />
                  <text x="116" y="67" fill="#1B4332" fontSize="10" fontWeight="bold">
                    ✓ WhatsApp Webhook &amp; Gemini AI Setup Guide
                  </text>
                  <rect x="104" y="80" width="212" height="22" rx="6" fill="#FFFFFF" />
                  <text x="116" y="95" fill="#4F46E5" fontSize="10" fontWeight="bold">
                    ✓ Private Cloud PostgreSQL RLS Isolation
                  </text>
                </svg>

                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-[#FAF8F5] p-2.5">
                    <div className="flex items-center gap-1.5 font-semibold text-[#141413]">
                      <Clock className="h-3.5 w-3.5 text-[#1B4332]" />
                      <span>Support Hours</span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#6E6C65]">Mon–Sat · 9:00 AM – 8:00 PM IST</p>
                  </div>
                  <div className="rounded-lg bg-[#FAF8F5] p-2.5">
                    <div className="flex items-center gap-1.5 font-semibold text-[#141413]">
                      <MapPin className="h-3.5 w-3.5 text-[#1B4332]" />
                      <span>Cloud Region</span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#6E6C65]">Mumbai (ap-south-1) · RLS</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white py-16">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              <div className="bf-interactive-card rounded-xl border border-[#E6E4DD] bg-[#FAF8F5] p-5">
                <Mail className="h-5 w-5 text-[#1B4332]" />
                <h2 className="mt-3 text-base font-bold text-[#141413]">
                  Onboarding &amp; Product Support
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-[#6E6C65]">
                  Questions about setting up your organization, configuring roles, or migrating from spreadsheets.
                </p>
                <a
                  href={`mailto:${SUPPORT_EMAIL}?subject=BizFlow%20Workspace%20Support`}
                  className="mt-4 inline-block text-sm font-semibold text-[#1B4332] hover:underline"
                >
                  {SUPPORT_EMAIL} →
                </a>
              </div>

              <div className="bf-interactive-card rounded-xl border border-[#E6E4DD] bg-[#FAF8F5] p-5">
                <ShieldAlert className="h-5 w-5 text-[#1B4332]" />
                <h2 className="mt-3 text-base font-bold text-[#141413]">
                  Security &amp; Data Privacy
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-[#6E6C65]">
                  Report a security concern, request tenant data export guidance, or review our RLS isolation policies.
                </p>
                <a
                  href={`mailto:${SECURITY_EMAIL}?subject=BizFlow%20Security%20Inquiry`}
                  className="mt-4 inline-block text-sm font-semibold text-[#1B4332] hover:underline"
                >
                  {SECURITY_EMAIL} →
                </a>
              </div>

              <div className="bf-interactive-card rounded-xl border border-[#E6E4DD] bg-[#FAF8F5] p-5">
                <BookOpen className="h-5 w-5 text-[#1B4332]" />
                <h2 className="mt-3 text-base font-bold text-[#141413]">
                  Self-Service Documentation
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-[#6E6C65]">
                  Step-by-step operational guides for work orders, Quick-Intake, MoneyGuard payments, and cash settlements.
                </p>
                <Link
                  href="/help"
                  className="mt-4 inline-block text-sm font-semibold text-[#1B4332] hover:underline"
                >
                  Open Help Center →
                </Link>
              </div>

              <div className="rounded-xl border border-[#E6E4DD] bg-[#FAF8F5] p-5">
                <div className="flex items-start gap-3">
                  <LifeBuoy className="mt-0.5 h-5 w-5 shrink-0 text-[#1B4332]" />
                  <div>
                    <h3 className="text-sm font-bold text-[#141413]">
                      Already signed in to a workspace?
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#6E6C65]">
                      Include your Organization Slug (visible under Settings or Workspaces) and the relevant Work Order Code (e.g., <span className="font-mono">WO-1001</span>) when emailing support so we can assist you faster.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-[#E6E4DD] bg-[#FAF8F5] p-6 shadow-xs sm:p-8">
                <h2 className="text-xl font-bold text-[#141413]">
                  Send an Onboarding or Technical Inquiry
                </h2>
                <p className="mt-1 text-xs text-[#6E6C65]">
                  Fill in your business details below to submit a validated support ticket directly to our desk.
                </p>

                <form onSubmit={handleSubmitInquiry} className="mt-6 space-y-4" noValidate>
                  <input
                    type="text"
                    name="websiteHoneypot"
                    value={websiteHoneypot}
                    onChange={(e) => setWebsiteHoneypot(e.target.value)}
                    tabIndex={-1}
                    autoComplete="off"
                    className="hidden"
                    aria-hidden="true"
                  />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="mb-1 block text-xs font-semibold text-[#3D3C38]"
                      >
                        Your Full Name *
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Swapnil Kulkarni"
                        className="w-full rounded-lg border border-[#E6E4DD] bg-white px-3.5 py-2 text-sm text-[#141413]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="contact-business"
                        className="mb-1 block text-xs font-semibold text-[#3D3C38]"
                      >
                        Business / Shop Name
                      </label>
                      <div className="relative">
                        <Building2 className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#6E6C65]" />
                        <input
                          id="contact-business"
                          type="text"
                          value={businessName}
                          onChange={(e) => setBusinessName(e.target.value)}
                          placeholder="SmartFix Mobile & Care"
                          className="w-full rounded-lg border border-[#E6E4DD] bg-white py-2 pr-3.5 pl-9 text-sm text-[#141413]"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="contact-phone"
                        className="mb-1 block text-xs font-semibold text-[#3D3C38]"
                      >
                        Phone / WhatsApp Number
                      </label>
                      <div className="relative">
                        <Phone className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#6E6C65]" />
                        <input
                          id="contact-phone"
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+91 98765 43210"
                          className="w-full rounded-lg border border-[#E6E4DD] bg-white py-2 pr-3.5 pl-9 text-sm text-[#141413]"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="contact-email"
                        className="mb-1 block text-xs font-semibold text-[#3D3C38]"
                      >
                        Work Email Address *
                      </label>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#6E6C65]" />
                        <input
                          id="contact-email"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="owner@smartfix.in"
                          className="w-full rounded-lg border border-[#E6E4DD] bg-white py-2 pr-3.5 pl-9 text-sm text-[#141413]"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-category"
                      className="mb-1 block text-xs font-semibold text-[#3D3C38]"
                    >
                      Business Suite or Integration Topic
                    </label>
                    <select
                      id="contact-category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full rounded-lg border border-[#E6E4DD] bg-white px-3.5 py-2 text-sm text-[#141413]"
                    >
                      {INQUIRY_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="mb-1 block text-xs font-semibold text-[#3D3C38]"
                    >
                      How can our team help you? *
                    </label>
                    <textarea
                      id="contact-message"
                      rows={4}
                      required
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Tell us about your team size, number of branches, or workflow requirements..."
                      className="w-full rounded-lg border border-[#E6E4DD] bg-white p-3.5 text-sm text-[#141413]"
                    />
                  </div>

                  <FormMessage error={error} />

                  {ticket && (
                    <div className="flex items-center gap-2 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-xs font-medium text-[#15803D]">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>
                        Support inquiry reference <strong>{ticket.ticketId}</strong> recorded ({ticket.receivedAt.slice(0, 10)}). You can also reach{" "}
                        <strong>{SUPPORT_EMAIL}</strong> anytime.
                      </span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <button
                      type="submit"
                      disabled={pending}
                      className="bf-pressable inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#1B4332] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#143325] disabled:opacity-60"
                    >
                      <Send className="h-4 w-4" />
                      <span>{pending ? "Submitting Inquiry..." : "Submit Support Inquiry"}</span>
                    </button>

                    <Link
                      href="/register"
                      className="text-xs font-semibold text-[#1B4332] hover:underline"
                    >
                      Or create your free workspace now →
                    </Link>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
