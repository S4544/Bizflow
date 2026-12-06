"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ZodError } from "zod";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AppError, type ActionResult } from "@/lib/errors";
import { assertRateLimit, RATE_LIMIT_RULES } from "../security/rate-limit";
import {
  authForgotPasswordSchema,
  authLoginSchema,
  authRegisterSchema,
  authResetPasswordSchema,
} from "../validation/schemas";

function zodFailure<T>(e: ZodError): ActionResult<T> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of e.issues) {
    const key = issue.path.join(".") || "_";
    (fieldErrors[key] ??= []).push(issue.message);
  }
  return { ok: false, error: e.issues[0]?.message ?? "Validation failed.", fieldErrors };
}

async function getOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "127.0.0.1:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("127.0.0.1") || host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

async function getClientIp(): Promise<string> {
  try {
    const h = await headers();
    const fwd = h.get("x-forwarded-for");
    if (fwd) return fwd.split(",")[0]?.trim() || "127.0.0.1";
    return h.get("x-real-ip") ?? "127.0.0.1";
  } catch {
    return "127.0.0.1";
  }
}

export async function loginAction(raw: unknown): Promise<ActionResult<{ redirectTo: string }>> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase Auth is not configured in .env yet." };
  }
  try {
    const input = authLoginSchema.parse(raw);
    const ip = await getClientIp();
    await assertRateLimit(`${ip}:${input.email}`, RATE_LIMIT_RULES.AUTH_LOGIN);
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: input.email,
      password: input.password,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: { redirectTo: "/dashboard" } };
  } catch (e) {
    if (e instanceof ZodError) return zodFailure(e);
    if (e instanceof AppError) return { ok: false, error: e.message };
    return { ok: false, error: "Unable to sign in. Please try again." };
  }
}

export async function registerAction(
  raw: unknown,
): Promise<ActionResult<{ needsEmailVerification: boolean }>> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase Auth is not configured in .env yet." };
  }
  try {
    const input = authRegisterSchema.parse(raw);
    const ip = await getClientIp();
    await assertRateLimit(`${ip}:${input.email}`, RATE_LIMIT_RULES.AUTH_REGISTER);
    const supabase = await createSupabaseServerClient();
    const origin = await getOrigin();
    const { data, error } = await supabase.auth.signUp({
      email: input.email,
      password: input.password,
      options: {
        emailRedirectTo: `${origin}/auth/callback?next=/dashboard`,
        data: {
          full_name: input.fullName,
          ...(input.preferredCategory ? { preferred_category: input.preferredCategory } : {}),
        },
      },
    });
    if (error) return { ok: false, error: error.message };
    return {
      ok: true,
      data: { needsEmailVerification: !data.session },
    };
  } catch (e) {
    if (e instanceof ZodError) return zodFailure(e);
    if (e instanceof AppError) return { ok: false, error: e.message };
    return { ok: false, error: "Unable to create account. Please try again." };
  }
}

export async function forgotPasswordAction(raw: unknown): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase Auth is not configured in .env yet." };
  }
  try {
    const input = authForgotPasswordSchema.parse(raw);
    const ip = await getClientIp();
    await assertRateLimit(`${ip}:${input.email}`, RATE_LIMIT_RULES.AUTH_PASSWORD_RESET);
    const supabase = await createSupabaseServerClient();
    const origin = await getOrigin();
    const { error } = await supabase.auth.resetPasswordForEmail(input.email, {
      redirectTo: `${origin}/auth/callback?next=/reset-password`,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (e) {
    if (e instanceof ZodError) return zodFailure(e);
    if (e instanceof AppError) return { ok: false, error: e.message };
    return { ok: false, error: "Unable to send reset email. Please try again." };
  }
}

export async function resetPasswordAction(raw: unknown): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase Auth is not configured in .env yet." };
  }
  try {
    const input = authResetPasswordSchema.parse(raw);
    const ip = await getClientIp();
    await assertRateLimit(ip, RATE_LIMIT_RULES.AUTH_PASSWORD_RESET);
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return { ok: false, error: "Your reset link has expired. Please request a new one." };
    }
    const { error } = await supabase.auth.updateUser({ password: input.password });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (e) {
    if (e instanceof ZodError) return zodFailure(e);
    if (e instanceof AppError) return { ok: false, error: e.message };
    return { ok: false, error: "Unable to update password. Please try again." };
  }
}

export async function logoutAction(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }
  redirect("/login");
}
