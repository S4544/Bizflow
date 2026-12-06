import { describe, it, expect } from "vitest";
import { paiseFromRupees, customerSchema, paymentSchema } from "@/server/validation/schemas";
import { validateUpload, sniffMatches } from "@/lib/uploads";
import { normalizePhone, isValidPhone } from "@/domain/validations/phone";

describe("F. SECURITY AND VALIDATION (Prompt Specification)", () => {
  it("rejects invalid and negative payment amounts", () => {
    const schema = paiseFromRupees();

    expect(() => schema.parse("-500")).toThrow();
    expect(() => schema.parse("abc")).toThrow();
    expect(() => schema.parse("100.999")).toThrow(); // > 2 decimal places
    expect(() => schema.parse(0)).toThrow(); // allowZero is false by default

    // Valid inputs
    expect(schema.parse("500")).toBe(50000);
    expect(schema.parse("1250.50")).toBe(125050);
  });

  it("normalizes and validates Indian phone numbers correctly", () => {
    expect(normalizePhone("+91 98220 12345")).toBe("9822012345");
    expect(normalizePhone("09822012345")).toBe("9822012345");
    expect(normalizePhone("9822012345")).toBe("9822012345");

    expect(isValidPhone("9822012345")).toBe(true);
    expect(isValidPhone("123")).toBe(false);
  });

  it("validates customer schema and rejects invalid entries", () => {
    const res = customerSchema.safeParse({
      fullName: "A", // too short
      phone: "123", // invalid phone
    });
    expect(res.success).toBe(false);
  });

  it("rejects unsupported file uploads and verifies size limits", () => {
    // Exceeds 2MB limit (2 * 1024 * 1024 bytes)
    expect(() =>
      validateUpload({
        name: "test.jpg",
        type: "image/jpeg",
        size: 3 * 1024 * 1024,
      })
    ).toThrow(/too large/);

    // Unsupported MIME / extension
    expect(() =>
      validateUpload({
        name: "script.exe",
        type: "application/x-msdownload",
        size: 1024,
      })
    ).toThrow(/Unsupported file type/);

    // Extension mismatch (e.g. .exe disguised as image/jpeg)
    expect(() =>
      validateUpload({
        name: "malicious.exe",
        type: "image/jpeg",
        size: 1024,
      })
    ).toThrow(/extension does not match/);

    // Valid upload passes
    const valid = validateUpload({
      name: "screen-before.jpg",
      type: "image/jpeg",
      size: 50000,
    });
    expect(valid.ext).toBe(".jpg");
  });

  it("sniffs magic bytes to verify content matches declared MIME type", () => {
    // Valid JPEG starts with 0xFF, 0xD8, 0xFF
    const validJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    expect(sniffMatches("image/jpeg", validJpeg)).toBe(true);

    // Fake JPEG (plain text pretending to be jpeg)
    const fakeJpeg = new Uint8Array([0x48, 0x65, 0x6c, 0x6c, 0x6f]); // "Hello"
    expect(sniffMatches("image/jpeg", fakeJpeg)).toBe(false);
  });
});
