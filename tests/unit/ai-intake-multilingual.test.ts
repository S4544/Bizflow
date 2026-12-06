import { describe, expect, it } from "vitest";
import { DemoRulesParser } from "@/features/voice-desk/intake-parser";
import { GeminiIntakeParser } from "@/server/adapters/gemini-intake.adapter";
import {
  computeWhatsAppSignature,
  extractWhatsAppMessages,
  verifyWhatsAppChallenge,
  verifyWhatsAppSignature,
} from "@/server/adapters/whatsapp-cloud.adapter";
import { validateIntakeMedia } from "@/lib/uploads";

const VALID_PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
const VALID_OGG = new Uint8Array([0x4f, 0x67, 0x67, 0x53, 0x00, 0x02, 0x00, 0x00, 0x00, 0x00]);

describe("Multilingual AI Intake — Unit Tests (Marathi, Hindi, English, Gemini & WhatsApp)", () => {
  const demoParser = new DemoRulesParser();

  it("extracts Marathi (mr), Hindi (hi), English (en), and mixed-language messages accurately", async () => {
    const mr = await demoParser.parse({
      language: "mr",
      transcript:
        "नाव: संदीप पाटील (9822011223). ग्राहकाच्या घरी Kent RO फिल्टर बदलायचा आहे, पाणी कमी येत आहे. उद्या सकाळी १० वाजता फोन करा. ₹1200 रुपये.",
    });
    expect(mr.customerName).toBe("संदीप पाटील");
    expect(mr.customerPhone).toBe("9822011223");
    expect(mr.brand).toBe("Kent");
    expect(mr.deviceType).toBe("RO_PURIFIER");
    expect(mr.businessCategory).toBe("RO_SERVICE");
    expect(mr.workMode).toBe("ON_SITE");
    expect(mr.agreedAmountRupees).toBe("1200");
    expect(mr.fieldProvenance.customerName).toBe("EXTRACTED");
    expect(mr.fieldProvenance.businessCategory).toBe("AI_SUGGESTED");

    const hi = await demoParser.parse({
      language: "hi",
      transcript:
        "ग्राहक: अमित शर्मा (9811122233). ग्राहक का Samsung A54 फोन चार्जिंग नहीं ले रहा, बैटरी जल्दी खत्म होती है। जल्दी आज शाम को चाहिए। लगभग ₹1800 लगेंगे।",
    });
    expect(hi.customerName).toBe("अमित शर्मा");
    expect(hi.customerPhone).toBe("9811122233");
    expect(hi.brand).toBe("Samsung");
    expect(hi.deviceType).toBe("PHONE");
    expect(hi.priority).toBe("URGENT");
    expect(hi.agreedAmountRupees).toBe("1800");

    const en = await demoParser.parse({
      language: "en",
      transcript:
        "Customer: Rahul Verma. iPhone 13 screen is cracked and touch not working. Please keep data backup. Urgent today. Estimated Rs 4500.",
    });
    expect(en.customerName).toBe("Rahul Verma");
    expect(en.customerPhone).toBe("");
    expect(en.missingFields).toContain("customerPhone");
    expect(en.brand).toBe("Apple");
    expect(en.priority).toBe("URGENT");
    expect(en.agreedAmountRupees).toBe("4500");

    const mixed = await demoParser.parse({
      language: "mr",
      transcript:
        "MacBook Pro M2 स्क्रीन तुटली आहे आणि charging होत नाही. उद्या morning पर्यंत urgent हवे.",
    });
    expect(mixed.detectedLanguage).toBe("mixed");
    expect(mixed.brand).toBe("Apple");
    expect(mixed.deviceType).toBe("LAPTOP");
    expect(mixed.priority).toBe("URGENT");
  });

  it("never invents missing information on incomplete messages", async () => {
    const incomplete = await demoParser.parse({
      language: "en",
      transcript: "Something is wrong with my machine, need help.",
    });
    expect(incomplete.customerName).toBe("");
    expect(incomplete.customerPhone).toBe("");
    expect(incomplete.agreedAmountRupees).toBe("");
    expect(incomplete.brand).toBe("");
    expect(incomplete.model).toBe("");
    expect(incomplete.missingFields).toEqual(
      expect.arrayContaining(["customerName", "customerPhone", "agreedAmount", "asset"]),
    );
    expect(incomplete.fieldProvenance.customerName).toBe("MISSING");
    expect(incomplete.fieldProvenance.customerPhone).toBe("MISSING");
    expect(incomplete.fieldProvenance.agreedAmountRupees).toBe("MISSING");
  });

  it("validates audio and image magic bytes and rejects spoofed or unsupported files", () => {
    const imgRes = validateIntakeMedia({
      name: "cracked-screen.png",
      type: "image/png",
      size: VALID_PNG.byteLength,
      bytes: VALID_PNG,
    });
    expect(imgRes.mediaKind).toBe("IMAGE");

    const audioRes = validateIntakeMedia({
      name: "voice-note.ogg",
      type: "audio/ogg; codecs=opus",
      size: VALID_OGG.byteLength,
      bytes: VALID_OGG,
    });
    expect(audioRes.mediaKind).toBe("AUDIO");

    // Spoofed PNG with text bytes must be rejected
    expect(() =>
      validateIntakeMedia({
        name: "fake.png",
        type: "image/png",
        size: 10,
        bytes: new TextEncoder().encode("not-a-png!"),
      }),
    ).toThrow(/binary header does not match/i);

    // Unsupported executable format must be rejected
    expect(() =>
      validateIntakeMedia({
        name: "payload.exe",
        type: "application/x-msdownload",
        size: 10,
        bytes: new Uint8Array(10),
      }),
    ).toThrow(/Unsupported intake media format/i);
  });

  it("sends multimodal base64 inlineData to Gemini API and validates structured response", async () => {
    let capturedUrl = "";
    let capturedHeaders: Record<string, string> = {};
    let capturedBody: Record<string, unknown> = {};

    const mockFetch: typeof fetch = async (input, init) => {
      capturedUrl = String(input);
      capturedHeaders = (init?.headers as Record<string, string>) ?? {};
      capturedBody = JSON.parse(String(init?.body ?? "{}"));

      const candidateJson = {
        title: "Daikin 1.5T AC — Gas leak & no cooling",
        reportedIssue: "Outdoor unit pressure drop, AC not cooling at all.",
        workMode: "ON_SITE",
        priority: "HIGH",
        agreedAmountRupees: "2800",
        assetHint: "Daikin 1.5T Split AC",
        missingFields: ["customerPhone"],
        customerName: "Kiran Deshmukh",
        customerPhone: "",
        businessCategory: "AC_SERVICE",
        deviceType: "AC",
        brand: "Daikin",
        model: "1.5T Split",
        customerInstructions: "Call 30 mins before visiting",
        urgency: "HIGH",
        appointmentDetails: "Tomorrow 11 AM",
        detectedLanguage: "mr",
        overallConfidence: "HIGH",
        confidenceScore: 88,
        fieldProvenance: {
          customerName: "EXTRACTED",
          customerPhone: "MISSING",
          brand: "EXTRACTED",
          businessCategory: "AI_SUGGESTED",
        },
        aiSuggestions: ["Recommended workflow template: AC_SERVICE"],
      };

      return new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [{ text: JSON.stringify(candidateJson) }],
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    };

    const gemini = new GeminiIntakeParser({
      apiKey: "test-server-only-gemini-key",
      model: "gemini-2.5-flash",
      fetchImpl: mockFetch,
    });

    const result = await gemini.parse({
      language: "mr",
      transcript: "किरण देशमुख यांचा Daikin AC थंड करत नाही, उद्या ११ वाजता या.",
      media: {
        fileName: "voice-note.ogg",
        mimeType: "audio/ogg",
        sizeBytes: VALID_OGG.byteLength,
        bytes: VALID_OGG,
      },
    });

    expect(capturedUrl).toContain("generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent");
    expect(capturedHeaders["x-goog-api-key"]).toBe("test-server-only-gemini-key");
    const contents = capturedBody.contents as Array<{ parts: Array<Record<string, unknown>> }>;
    expect(contents[0].parts[0]).toHaveProperty("inlineData");
    expect(result.customerName).toBe("Kiran Deshmukh");
    expect(result.customerPhone).toBe("");
    expect(result.missingFields).toContain("customerPhone");
    expect(result.businessCategory).toBe("AC_SERVICE");
    expect(result.overallConfidence).toBe("HIGH");
  });

  it("handles invalid Gemini model responses and HTTP failures safely", async () => {
    const invalidJsonGemini = new GeminiIntakeParser({
      apiKey: "test-key",
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            candidates: [{ content: { parts: [{ text: "NOT_VALID_JSON_AT_ALL" }] } }],
          }),
          { status: 200 },
        ),
    });
    await expect(
      invalidJsonGemini.parse({ language: "en", transcript: "iPhone 13 screen broken" }),
    ).rejects.toThrow(/not valid JSON/i);

    const schemaViolatingGemini = new GeminiIntakeParser({
      apiKey: "test-key",
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [
                    {
                      text: JSON.stringify({
                        title: "Valid title",
                        reportedIssue: "Issue",
                        workMode: "INVALID_WORK_MODE",
                        priority: "NORMAL",
                        agreedAmountRupees: "100",
                      }),
                    },
                  ],
                },
              },
            ],
          }),
          { status: 200 },
        ),
    });
    await expect(
      schemaViolatingGemini.parse({ language: "en", transcript: "iPhone 13 screen broken" }),
    ).rejects.toThrow(/failed schema validation/i);

    const httpErrorGemini = new GeminiIntakeParser({
      apiKey: "test-key",
      fetchImpl: async () => new Response("Service Unavailable", { status: 503 }),
    });
    await expect(
      httpErrorGemini.parse({ language: "en", transcript: "iPhone 13 screen broken" }),
    ).rejects.toThrow(/HTTP 503/i);
  });

  it("verifies Meta WhatsApp Cloud API challenge and HMAC-SHA256 signatures strictly", () => {
    const challengeOk = verifyWhatsAppChallenge({
      mode: "subscribe",
      token: "my-secret-verify-token",
      challenge: "1158201444",
      expectedVerifyToken: "my-secret-verify-token",
    });
    expect(challengeOk).toEqual({ ok: true, status: 200, challenge: "1158201444" });

    const challengeBad = verifyWhatsAppChallenge({
      mode: "subscribe",
      token: "wrong-token",
      challenge: "1158201444",
      expectedVerifyToken: "my-secret-verify-token",
    });
    expect(challengeBad.ok).toBe(false);
    expect(challengeBad.status).toBe(403);

    const rawBody = JSON.stringify({
      object: "whatsapp_business_account",
      entry: [
        {
          id: "WABA_1",
          changes: [
            {
              field: "messages",
              value: {
                metadata: { display_phone_number: "919800000001", phone_number_id: "PN_1" },
                contacts: [{ wa_id: "919822334455", profile: { name: "Nikhil Joshi" } }],
                messages: [
                  {
                    id: "wamid.TEST_MSG_001",
                    from: "919822334455",
                    type: "text",
                    text: { body: "माझा Dell लॅपटॉप चालू होत नाही, कृपया तपासा." },
                  },
                ],
              },
            },
          ],
        },
      ],
    });

    const appSecret = "meta-app-secret-test-123";
    const validSig = computeWhatsAppSignature(rawBody, appSecret);

    expect(verifyWhatsAppSignature(rawBody, validSig, appSecret)).toEqual({
      ok: true,
      status: 200,
    });
    expect(verifyWhatsAppSignature(rawBody, "sha256=" + "0".repeat(64), appSecret).status).toBe(401);
    expect(verifyWhatsAppSignature(rawBody, null, appSecret).status).toBe(401);

    const messages = extractWhatsAppMessages(JSON.parse(rawBody));
    expect(messages).toHaveLength(1);
    expect(messages[0].externalMessageId).toBe("wamid.TEST_MSG_001");
    expect(messages[0].senderPhone).toBe("9822334455");
    expect(messages[0].senderName).toBe("Nikhil Joshi");
  });
});
