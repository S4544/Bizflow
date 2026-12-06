"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArrowRight, Eye, EyeOff, Lock, Mail, Sparkles, User } from "lucide-react";
import { registerAction } from "@/server/actions/auth";
import { authRegisterSchema } from "@/server/validation/schemas";
import { Button } from "@/components/ui/button";
import { Field, FormMessage, Input } from "@/components/ui/form";

const PREVIEW_CATEGORIES = [
  { key: "REPAIR", label: "🔧 Mobile & Laptop Repair" },
  { key: "HOME_SERVICES", label: "❄️ RO, AC & Home Services" },
  { key: "SALON", label: "✂️ Salon & Beauty Studio" },
  { key: "COACHING", label: "🎓 Coaching & Training" },
  { key: "RETAIL", label: "🛒 Retail & Wholesale POS" },
  { key: "AGENCY", label: "🚀 Agency & Studio" },
] as const;

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [selectedIndustry, setSelectedIndustry] = useState<
    (typeof PREVIEW_CATEGORIES)[number]["key"]
  >("REPAIR");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      setError(null);
      setNotice(null);
      const parsed = authRegisterSchema.safeParse({
        fullName,
        email,
        password,
        preferredCategory: selectedIndustry,
      });
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message ?? "Please check your details.");
        return;
      }
      const res = await registerAction(parsed.data);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (res.data?.needsEmailVerification) {
        setNotice("Account created! Check your email for the verification link before signing in.");
        return;
      }
      router.push(`/onboarding?category=${encodeURIComponent(selectedIndustry)}`);
      router.refresh();
    });
  };

  return (
    <div className="animate-bf-fade-slide">
      <div className="mb-5">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F0EC] px-3 py-1 text-xs font-semibold text-[#1B4332]">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Instant Setup · All 6 Business Suites Included</span>
        </div>
        <h2 className="mt-3 text-2xl font-bold tracking-tight text-[#141413]">
          Create your BizFlow account
        </h2>
        <p className="mt-1 text-sm text-[#6E6C65]">
          Register in 30 seconds to launch your organization workspace.
        </p>
      </div>

      {/* Emoji-Tagged Business Category Selector Preview (CRMForce Register style) */}
      <div className="mb-4">
        <p className="mb-1.5 text-xs font-semibold text-[#3D3C38]">
          Primary business suite you plan to use (configurable at onboarding):
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {PREVIEW_CATEGORIES.map((cat) => {
            const active = selectedIndustry === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => setSelectedIndustry(cat.key)}
                className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-left text-[11px] font-semibold transition ${
                  active
                    ? "border-[#1B4332] bg-[#E8F0EC] text-[#1B4332]"
                    : "border-[#E6E4DD] bg-[#FAF8F5] text-[#3D3C38] hover:border-[#1B4332]/40 hover:bg-white"
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      <form onSubmit={onSubmit} className="space-y-3.5" noValidate>
        <Field label="Your full name" htmlFor="reg-name">
          <div className="relative">
            <User className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#6E6C65]" />
            <Input
              id="reg-name"
              type="text"
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Rajesh Sharma"
              className="pl-9"
            />
          </div>
        </Field>

        <Field label="Work email address" htmlFor="reg-email">
          <div className="relative">
            <Mail className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#6E6C65]" />
            <Input
              id="reg-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@smartfix.in"
              className="pl-9"
            />
          </div>
        </Field>

        <Field label="Password (min 8 characters)" htmlFor="reg-password">
          <div className="relative">
            <Lock className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#6E6C65]" />
            <Input
              id="reg-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="pr-10 pl-9"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute top-2 right-2.5 rounded p-1 text-[#6E6C65] hover:bg-[#F3F1EC] hover:text-[#141413]"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </Field>

        <FormMessage error={error} />

        {notice && (
          <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
            {notice}
          </p>
        )}

        <Button type="submit" className="w-full py-2.5" disabled={pending}>
          <span>{pending ? "Creating account..." : "Create Free Account"}</span>
          {!pending && <ArrowRight className="ml-1.5 inline h-4 w-4" />}
        </Button>
      </form>

      <p className="mt-5 text-center text-xs text-[#6E6C65]">
        Already have an account?{" "}
        <Link href="/login" className="font-bold text-[#1B4332] hover:underline">
          Sign in to your workspace →
        </Link>
      </p>
    </div>
  );
}
