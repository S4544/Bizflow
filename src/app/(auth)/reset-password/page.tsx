"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, ShieldCheck } from "lucide-react";
import { resetPasswordAction } from "@/server/actions/auth";
import { authResetPasswordSchema } from "@/server/validation/schemas";
import { Button } from "@/components/ui/button";
import { Field, FormMessage, Input } from "@/components/ui/form";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      setError(null);
      if (password !== confirm) {
        setError("Passwords do not match.");
        return;
      }
      const parsed = authResetPasswordSchema.safeParse({ password });
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message ?? "Invalid password.");
        return;
      }
      const res = await resetPasswordAction(parsed.data);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    });
  };

  return (
    <div className="animate-bf-fade-slide">
      <div className="mb-6">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F0EC] px-3 py-1 text-xs font-semibold text-[#1B4332]">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Update Credentials</span>
        </div>
        <h2 className="mt-3 text-2xl font-bold tracking-tight text-[#141413]">
          Choose a new password
        </h2>
        <p className="mt-1 text-sm text-[#6E6C65]">
          Enter a new password of at least 8 characters to secure your BizFlow workspace.
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label="New password" htmlFor="rp-pass">
          <div className="relative">
            <Lock className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#6E6C65]" />
            <Input
              id="rp-pass"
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
        <Field label="Confirm password" htmlFor="rp-confirm">
          <div className="relative">
            <Lock className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#6E6C65]" />
            <Input
              id="rp-confirm"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="••••••••"
              className="pl-9"
            />
          </div>
        </Field>
        <FormMessage error={error} />
        <Button type="submit" className="w-full py-2.5" disabled={pending}>
          <span>{pending ? "Updating..." : "Update password"}</span>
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
