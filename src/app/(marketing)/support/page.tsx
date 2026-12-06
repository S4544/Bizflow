"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { BookOpen, CheckCircle2, LifeBuoy, Send, ShieldCheck } from "lucide-react";
import { submitContactInquiryAction } from "@/server/actions/contact";
import { FormMessage } from "@/components/ui/form";

const SUPPORT_TOPICS = [
  "Onboarding & Workspace Setup",
  "Mobile & Laptop Repair Suite",
  "RO, AC & Home Services Suite",
  "Salon & Beauty Studio Suite",
  "Coaching & Training Institute Suite",
  "Retail & Wholesale POS Suite",
  "Agency & Consulting Studio Suite",
  "Subscription, Billing & Razorpay Setup",
  "Bug Report / Technical Issue",
];

export default function SupportPage() {
  const [pending, start] = useTransition();
  const [fullName, setFullName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [category, setCategory] = useState(SUPPORT_TOPICS[0]!);
  const [message, setMessage] = useState("");
  const [websiteHoneypot, setWebsiteHoneypot] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ticket, setTicket] = useState<{ ticketId: string; receivedAt: string } | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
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
      <section className="border-b border-[#E6E4DD] bg-[#FAF8F5] py-14 sm:py-18">
        <div className="mx-auto max-w-[1100px] px-4 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
            Customer Support &amp; Technical Desk
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#141413] sm:text-4xl">
            How can we help your business today?
          </h1>
          <p className="mt-3 max-w-2xl text-base text-[#6E6C65]">
            Submit an onboarding request, bug report, or workflow question with server-side validation, or browse our self-service operational documentation.
          </p>
        </div>
      </section>

      <section className="bg-white py-16">
        <div className="mx-auto max-w-[1100px] px-4 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              <div className="rounded-xl border border-[#E6E4DD] bg-[#FAF8F5] p-5">
                <BookOpen className="h-5 w-5 text-[#1B4332]" />
                <h2 className="mt-2 text-base font-bold text-[#141413]">
                  Operations Manual &amp; Guides
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#6E6C65]">
                  Step-by-step walkthroughs for work orders, MoneyGuard payments, cash settlements, and private evidence uploads.
                </p>
                <Link
                  href="/help"
                  className="mt-3 inline-block text-xs font-semibold text-[#1B4332] hover:underline"
                >
                  Open Help Center →
                </Link>
              </div>

              <div className="rounded-xl border border-[#E6E4DD] bg-[#FAF8F5] p-5">
                <LifeBuoy className="h-5 w-5 text-[#1B4332]" />
                <h2 className="mt-2 text-base font-bold text-[#141413]">
                  Frequently Asked Questions
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#6E6C65]">
                  Answers on multi-branch workspaces, integer-paise financial accuracy, free trials, and data export rights.
                </p>
                <Link
                  href="/faq"
                  className="mt-3 inline-block text-xs font-semibold text-[#1B4332] hover:underline"
                >
                  Browse FAQs →
                </Link>
              </div>

              <div className="rounded-xl border border-[#E6E4DD] bg-[#FAF8F5] p-5">
                <ShieldCheck className="h-5 w-5 text-[#1B4332]" />
                <h2 className="mt-2 text-base font-bold text-[#141413]">
                  Security &amp; Privacy Desk
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#6E6C65]">
                  Review our 79-table PostgreSQL RLS architecture and append-only audit protections.
                </p>
                <Link
                  href="/security"
                  className="mt-3 inline-block text-xs font-semibold text-[#1B4332] hover:underline"
                >
                  View Security Overview →
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-[#E6E4DD] bg-[#FAF8F5] p-6 sm:p-8">
                <h2 className="text-xl font-bold text-[#141413]">
                  Submit a Support or Feedback Ticket
                </h2>
                <p className="mt-1 text-xs text-[#6E6C65]">
                  Validated server-side with spam protection and rate limiting.
                </p>

                <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
                  {/* Hidden honeypot input for spam bots */}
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
                      <label htmlFor="sup-name" className="mb-1 block text-xs font-semibold text-[#3D3C38]">
                        Full Name *
                      </label>
                      <input
                        id="sup-name"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Rajesh Sharma"
                        className="w-full rounded-lg border border-[#E6E4DD] bg-white px-3.5 py-2 text-sm text-[#141413]"
                      />
                    </div>
                    <div>
                      <label htmlFor="sup-biz" className="mb-1 block text-xs font-semibold text-[#3D3C38]">
                        Business Name
                      </label>
                      <input
                        id="sup-biz"
                        type="text"
                        value={businessName}
                        onChange={(e) => setBusinessName(e.target.value)}
                        placeholder="SmartFix Mobile Care"
                        className="w-full rounded-lg border border-[#E6E4DD] bg-white px-3.5 py-2 text-sm text-[#141413]"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="sup-email" className="mb-1 block text-xs font-semibold text-[#3D3C38]">
                        Work Email *
                      </label>
                      <input
                        id="sup-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="owner@business.in"
                        className="w-full rounded-lg border border-[#E6E4DD] bg-white px-3.5 py-2 text-sm text-[#141413]"
                      />
                    </div>
                    <div>
                      <label htmlFor="sup-phone" className="mb-1 block text-xs font-semibold text-[#3D3C38]">
                        Phone Number
                      </label>
                      <input
                        id="sup-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="9822012345"
                        className="w-full rounded-lg border border-[#E6E4DD] bg-white px-3.5 py-2 text-sm text-[#141413]"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="sup-cat" className="mb-1 block text-xs font-semibold text-[#3D3C38]">
                      Topic / Module
                    </label>
                    <select
                      id="sup-cat"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full rounded-lg border border-[#E6E4DD] bg-white px-3.5 py-2 text-sm text-[#141413]"
                    >
                      {SUPPORT_TOPICS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="sup-msg" className="mb-1 block text-xs font-semibold text-[#3D3C38]">
                      Details *
                    </label>
                    <textarea
                      id="sup-msg"
                      rows={4}
                      required
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Describe your question, workflow requirement, or issue..."
                      className="w-full rounded-lg border border-[#E6E4DD] bg-white p-3.5 text-sm text-[#141413]"
                    />
                  </div>

                  <FormMessage error={error} />

                  {ticket && (
                    <div className="flex items-center gap-2 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-xs font-medium text-[#15803D]">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>
                        Support reference <strong>{ticket.ticketId}</strong> recorded ({ticket.receivedAt.slice(0, 10)}).
                      </span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={pending}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#1B4332] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#143325]"
                  >
                    <Send className="h-4 w-4" />
                    <span>{pending ? "Submitting..." : "Submit Support Ticket"}</span>
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
