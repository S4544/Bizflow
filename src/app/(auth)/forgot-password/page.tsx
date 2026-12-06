"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ArrowLeft, ArrowRight, KeyRound, Mail } from "lucide-react";
import { forgotPasswordAction } from "@/server/actions/auth";
import { authForgotPasswordSchema } from "@/server/validation/schemas";
import { Button } from "@/components/ui/button";
import { Field, FormMessage, Input } from "@/components/ui/form";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, start] = useTransition();

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      setError(null);
      const parsed = authForgotPasswordSchema.safeParse({ email });
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message ?? "Please enter a valid email.");
        return;
      }
      const res = await forgotPasswordAction(parsed.data);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setSent(true);
    });
  };

  return (
    <div className="animate-bf-fade-slide">
      <div className="mb-6">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F0EC] px-3 py-1 text-xs font-semibold text-[#1B4332]">
          <KeyRound className="h-3.5 w-3.5" />
          <span>Account Recovery</span>
        </div>
        <h2 className="mt-3 text-2xl font-bold tracking-tight text-[#141413]">
          Reset your password
        </h2>
        <p className="mt-1 text-sm text-[#6E6C65]">
          Enter your registered work email address to receive a secure password reset link.
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label="Email address" htmlFor="fp-email">
          <div className="relative">
            <Mail className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#6E6C65]" />
            <Input
              id="fp-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@smartfix.in"
              className="pl-9"
            />
          </div>
        </Field>
        <FormMessage error={error} />
        {sent && (
          <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
            If an account exists for that email, a reset link has been sent.
          </p>
        )}
        <Button type="submit" className="w-full py-2.5" disabled={pending}>
          <span>{pending ? "Sending..." : "Send reset link"}</span>
          {!pending && <ArrowRight className="ml-1.5 inline h-4 w-4" />}
        </Button>
      </form>

      <div className="mt-6 rounded-xl border border-[#E6E4DD] bg-[#FAF8F5] p-3.5 text-center text-xs text-[#3D3C38]">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 font-bold text-[#1B4332] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to sign in</span>
        </Link>
      </div>
    </div>
  );
}
