import { describe, expect, it } from "vitest";
import {
  authForgotPasswordSchema,
  authLoginSchema,
  authRegisterSchema,
  authResetPasswordSchema,
  contactInquirySchema,
} from "@/server/validation/schemas";
import { sanitizeNextPath } from "@/lib/format";

describe("Marketing, Contact & Authentication QA Suite", () => {
  describe("1. Login Redirect Path Sanitization (Open-Redirect Protection)", () => {
    it("allows safe internal relative paths", () => {
      expect(sanitizeNextPath("/dashboard")).toBe("/dashboard");
      expect(sanitizeNextPath("/verticals/repair")).toBe("/verticals/repair");
      expect(sanitizeNextPath("/work-orders?status=OPEN")).toBe("/work-orders?status=OPEN");
    });

    it("blocks protocol-relative, external, or malformed URLs", () => {
      expect(sanitizeNextPath(null)).toBe("/dashboard");
      expect(sanitizeNextPath("")).toBe("/dashboard");
      expect(sanitizeNextPath("https://evil.example.com")).toBe("/dashboard");
      expect(sanitizeNextPath("//evil.example.com")).toBe("/dashboard");
      expect(sanitizeNextPath("/\\evil.example.com")).toBe("/dashboard");
    });
  });

  describe("2. Contact & Onboarding Inquiry Zod Validation", () => {
    it("accepts a valid inquiry with optional Indian phone number", () => {
      const valid = contactInquirySchema.safeParse({
        fullName: "Swapnil Kulkarni",
        businessName: "SmartFix Mobile & Laptop Care",
        phone: "+91 98765 43210",
        email: "owner@smartfix.in",
        category: "Mobile & Laptop Repair Suite",
        message: "We have 2 branches in Pune and need IMEI + GST billing setup.",
      });
      expect(valid.success).toBe(true);
    });

    it("rejects empty name, invalid email, invalid phone, or too-short message", () => {
      expect(
        contactInquirySchema.safeParse({
          fullName: "A",
          email: "owner@smartfix.in",
          category: "Mobile & Laptop Repair Suite",
          message: "Need onboarding help for our repair shop.",
        }).success,
      ).toBe(false);

      expect(
        contactInquirySchema.safeParse({
          fullName: "Swapnil Kulkarni",
          phone: "123", // Invalid phone
          email: "owner@smartfix.in",
          category: "Mobile & Laptop Repair Suite",
          message: "Need onboarding help for our repair shop.",
        }).success,
      ).toBe(false);

      expect(
        contactInquirySchema.safeParse({
          fullName: "Swapnil Kulkarni",
          email: "not-an-email",
          category: "Mobile & Laptop Repair Suite",
          message: "Need onboarding help for our repair shop.",
        }).success,
      ).toBe(false);

      expect(
        contactInquirySchema.safeParse({
          fullName: "Swapnil Kulkarni",
          email: "owner@smartfix.in",
          category: "Mobile & Laptop Repair Suite",
          message: "Too short",
        }).success,
      ).toBe(false);
    });
  });

  describe("3. Authentication & 6-Category Registration Validation", () => {
    it("validates login, register (with preferredCategory), forgot-password, and reset-password schemas", () => {
      expect(
        authLoginSchema.safeParse({
          email: "owner@smartfix.in",
          password: "Password123!",
        }).success,
      ).toBe(true);

      const reg = authRegisterSchema.safeParse({
        fullName: "Rajesh Sharma",
        email: "rajesh@smartfix.in",
        password: "Password123!",
        preferredCategory: "SALON",
      });
      expect(reg.success).toBe(true);

      expect(
        authRegisterSchema.safeParse({
          fullName: "Rajesh Sharma",
          email: "rajesh@smartfix.in",
          password: "Password123!",
          preferredCategory: "INVALID_CATEGORY",
        }).success,
      ).toBe(false);

      expect(authForgotPasswordSchema.safeParse({ email: "owner@smartfix.in" }).success).toBe(true);
      expect(authResetPasswordSchema.safeParse({ password: "NewSecurePassword99" }).success).toBe(true);
    });
  });
});
