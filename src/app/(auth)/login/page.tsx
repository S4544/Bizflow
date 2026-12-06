"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArrowRight, Eye, EyeOff, Lock, Mail, ShieldCheck } from "lucide-react";
import { loginAction } from "@/server/actions/auth";
import { authLoginSchema } from "@/server/validation/schemas";
import { sanitizeNextPath } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Field, FormMessage, Input } from "@/components/ui/form";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      setError(null);
      const parsed = authLoginSchema.safeParse({ email, password });
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message ?? "Invalid credentials.");
        return;
      }
      const res = await loginAction(parsed.data);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      const nextParam =
        typeof window !== "undefined"
          ? new URLSearchParams(window.location.search).get("next")
          : null;
      const target = nextParam ? sanitizeNextPath(nextParam) : (res.data?.redirectTo ?? "/dashboard");
      router.push(target);
      router.refresh();
    });
  };

  return (
    <div className="animate-bf-fade-slide">
      <div className="mb-6">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F0EC] px-3 py-1 text-xs font-semibold text-[#1B4332]">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Secure Workspace Sign In</span>
        </div>
        <h2 className="mt-3 text-2xl font-bold tracking-tight text-[#141413]">
          Sign in to BizFlow
        </h2>
        <p className="mt-1 text-sm text-[#6E6C65]">
          Access your business workspace, 6 industry operation suites, and MoneyGuard ledger.
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label="Email address" htmlFor="login-email">
          <div className="relative">
            <Mail className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#6E6C65]" />
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@smartfix.in"
              className="pl-9"
            />
          </div>
        </Field>

        <Field label="Password" htmlFor="login-password">
          <div className="relative">
            <Lock className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#6E6C65]" />
            <Input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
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

        <div className="flex items-center justify-between text-xs">
          <label className="inline-flex cursor-pointer items-center gap-2 text-[#3D3C38]">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-[#E6E4DD] accent-[#1B4332]"
            />
            <span>Keep session active for 30 days</span>
          </label>
          <Link href="/forgot-password" className="font-semibold text-[#1B4332] hover:underline">
            Forgot password?
          </Link>
        </div>

        <FormMessage error={error} />

        <Button type="submit" className="w-full py-2.5" disabled={pending}>
          <span>{pending ? "Signing in..." : "Sign in to Workspace"}</span>
          {!pending && <ArrowRight className="ml-1.5 inline h-4 w-4" />}
        </Button>
      </form>

      <div className="mt-6 rounded-xl border border-[#E6E4DD] bg-[#FAF8F5] p-3.5 text-center text-xs text-[#3D3C38]">
        New to BizFlow?{" "}
        <Link href="/register" className="font-bold text-[#1B4332] hover:underline">
          Create your free business account →
        </Link>
      </div>
    </div>
  );
}
