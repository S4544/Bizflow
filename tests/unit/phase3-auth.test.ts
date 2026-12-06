import { describe, it, expect } from "vitest";
import { isSupabaseConfigured, sanitizeNextPath } from "@/lib/supabase/config";
import {
  authForgotPasswordSchema,
  authLoginSchema,
  authRegisterSchema,
  authResetPasswordSchema,
} from "@/server/validation/schemas";

describe("Phase 3 M1 — Auth Validation & Callback Sanitization", () => {
  it("prevents open redirects in auth callback next parameter", () => {
    expect(sanitizeNextPath(null)).toBe("/dashboard");
    expect(sanitizeNextPath("")).toBe("/dashboard");
    expect(sanitizeNextPath("https://evil.example/phish")).toBe("/dashboard");
    expect(sanitizeNextPath("//evil.example/phish")).toBe("/dashboard");
    expect(sanitizeNextPath("/\\evil.example")).toBe("/dashboard");
    expect(sanitizeNextPath("/work-orders")).toBe("/work-orders");
    expect(sanitizeNextPath("/reset-password")).toBe("/reset-password");
  });

  it("validates auth login, register, forgot-password, and reset-password schemas", () => {
    expect(authLoginSchema.safeParse({ email: "owner@bizflow.in", password: "password123" }).success).toBe(true);
    expect(authLoginSchema.safeParse({ email: "not-an-email", password: "password123" }).success).toBe(false);
    expect(authLoginSchema.safeParse({ email: "owner@bizflow.in", password: "short" }).success).toBe(false);

    expect(
      authRegisterSchema.safeParse({ fullName: "Rajesh", email: "rajesh@bizflow.in", password: "password123" }).success,
    ).toBe(true);
    expect(
      authRegisterSchema.safeParse({ fullName: "R", email: "rajesh@bizflow.in", password: "password123" }).success,
    ).toBe(false);

    expect(authForgotPasswordSchema.safeParse({ email: "owner@bizflow.in" }).success).toBe(true);
    expect(authResetPasswordSchema.safeParse({ password: "newpassword123" }).success).toBe(true);
    expect(authResetPasswordSchema.safeParse({ password: "123" }).success).toBe(false);
  });

  it("reports Supabase unconfigured when env keys are absent", () => {
    const prevUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const prevKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    expect(isSupabaseConfigured()).toBe(false);
    if (prevUrl !== undefined) process.env.NEXT_PUBLIC_SUPABASE_URL = prevUrl;
    if (prevKey !== undefined) process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = prevKey;
  });
});
