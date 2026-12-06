"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  confirmDraftAction,
  createDraftAction,
  createMultimodalDraftAction,
  discardDraftAction,
} from "@/server/actions";
import { intakeConfirmSchema } from "@/server/validation/schemas";
import { Field, FormMessage, Input, Select, Textarea } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardTitle, EmptyState } from "@/components/ui/card";
import { useT } from "@/i18n/client";
import { LANGUAGES, PRIORITIES, TEMPLATE_IDS, WORK_MODES } from "@/domain/models/constants";
import type { ExtractedIntake, FieldProvenance } from "./intake-parser";

export interface CustomerOption {
  id: string;
  label: string;
  fullName: string;
  phone: string;
}

export interface SerializedIntakeDraft {
  id: string;
  customerId: string | null;
  customerLabel: string | null;
  language: string;
  transcript: string;
  parser: string;
  extractedJson: string;
  status: string;
  workOrderId: string | null;
  createdAtFormatted: string;
}

export interface IntakeIntegrationStatus {
  gemini: {
    connected: boolean;
    model: string;
    statusLabel: "CONNECTED" | "NOT_CONNECTED";
    missingEnvVars: string[];
  };
  whatsapp: {
    connected: boolean;
    webhookReady: boolean;
    mediaDownloadReady: boolean;
    statusLabel: "CONNECTED" | "PARTIAL" | "NOT_CONNECTED";
    missingEnvVars: string[];
    webhookEndpoint: string;
  };
  demoParser: {
    available: boolean;
    id: string;
    label: string;
  };
}

const SAMPLES: Record<string, string> = {
  en: "Customer: Rahul Verma (9876543210). iPhone 13 screen is cracked and touch not working. Please keep data backup. Urgent today evening. Estimated ₹4500.",
  hi: "ग्राहक: अमित शर्मा (9811122233). ग्राहक का Samsung A54 फोन चार्जिंग नहीं ले रहा, बैटरी जल्दी खत्म होती है। शाम 6 बजे तक चाहिए। लगभग ₹1800 लगेंगे।",
  mr: "नाव: संदीप पाटील (9822011223). ग्राहकाच्या घरी Kent RO फिल्टर बदलायचा आहे, पाणी कमी येत आहे. उद्या सकाळी १० वाजता फोन करा. ₹1200 रुपये.",
};

function parseExtractedJson(raw: string): ExtractedIntake {
  try {
    const parsed = JSON.parse(raw) as Partial<ExtractedIntake>;
    return {
      title: parsed.title ?? "Customer request",
      reportedIssue: parsed.reportedIssue ?? "",
      workMode: parsed.workMode ?? "IN_SHOP",
      priority: parsed.priority ?? "NORMAL",
      agreedAmountRupees: parsed.agreedAmountRupees ?? "",
      assetHint: parsed.assetHint ?? "",
      missingFields: Array.isArray(parsed.missingFields) ? parsed.missingFields : [],
      customerName: parsed.customerName ?? "",
      customerPhone: parsed.customerPhone ?? "",
      businessCategory: parsed.businessCategory ?? "REPAIR",
      deviceType: parsed.deviceType ?? "OTHER",
      brand: parsed.brand ?? "",
      model: parsed.model ?? "",
      customerInstructions: parsed.customerInstructions ?? "",
      urgency: parsed.urgency ?? parsed.priority ?? "NORMAL",
      appointmentDetails: parsed.appointmentDetails ?? "",
      detectedLanguage: parsed.detectedLanguage ?? "en",
      overallConfidence: parsed.overallConfidence ?? "MEDIUM",
      confidenceScore: typeof parsed.confidenceScore === "number" ? parsed.confidenceScore : 60,
      fieldProvenance: parsed.fieldProvenance ?? {},
      aiSuggestions: Array.isArray(parsed.aiSuggestions) ? parsed.aiSuggestions : [],
      sourceChannel: parsed.sourceChannel,
      externalMessageId: parsed.externalMessageId,
      mediaAttachment: parsed.mediaAttachment,
      duplicateWarning: parsed.duplicateWarning,
      parserErrorFallback: parsed.parserErrorFallback,
    };
  } catch {
    return {
      title: "Customer request",
      reportedIssue: "",
      workMode: "IN_SHOP",
      priority: "NORMAL",
      agreedAmountRupees: "",
      assetHint: "",
      missingFields: [],
      customerName: "",
      customerPhone: "",
      businessCategory: "REPAIR",
      deviceType: "OTHER",
      brand: "",
      model: "",
      customerInstructions: "",
      urgency: "NORMAL",
      appointmentDetails: "",
      detectedLanguage: "en",
      overallConfidence: "LOW",
      confidenceScore: 30,
      fieldProvenance: {},
      aiSuggestions: [],
    };
  }
}

function ProvenancePill({ status }: { status?: FieldProvenance }) {
  if (status === "EXTRACTED") {
    return (
      <span className="rounded bg-[#E8F0EC] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#1B4332]">
        Extracted
      </span>
    );
  }
  if (status === "AI_SUGGESTED") {
    return (
      <span className="rounded border border-[#E6E4DD] bg-[#F3F1EC] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#3D3C38]">
        Suggested
      </span>
    );
  }
  return (
    <span className="rounded bg-[#FEF3C7] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#B45309]">
      Missing
    </span>
  );
}

interface ReviewFieldsState {
  title: string;
  reportedIssue: string;
  workMode: string;
  priority: string;
  agreedAmount: string;
  template: string;
  scheduledAt: string;
  assetBrand: string;
  assetModel: string;
}

export function VoiceDeskClient({
  customers,
  initialDrafts,
  integrationStatus,
}: {
  customers: CustomerOption[];
  initialDrafts: SerializedIntakeDraft[];
  integrationStatus: IntakeIntegrationStatus;
}) {
  const t = useT();
  const router = useRouter();

  const [language, setLanguage] = useState<string>("en");
  const [transcript, setTranscript] = useState(SAMPLES.en);
  const [customerId, setCustomerId] = useState("");
  const [parserMode, setParserMode] = useState<"AUTO" | "GEMINI" | "DEMO_RULES">("AUTO");
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [inboxFilter, setInboxFilter] = useState<"ALL" | "DRAFT" | "CONFIRMED" | "DISCARDED">("ALL");

  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const [draftId, setDraftId] = useState<string | null>(null);
  const [activeParserId, setActiveParserId] = useState<string>("DEMO_RULES");
  const [activeTranscript, setActiveTranscript] = useState<string>("");
  const [activeStatus, setActiveStatus] = useState<string>("DRAFT");
  const [extractedMeta, setExtractedMeta] = useState<ExtractedIntake | null>(null);
  const [fields, setFields] = useState<ReviewFieldsState | null>(null);
  const [customerMode, setCustomerMode] = useState<"EXISTING" | "NEW">("EXISTING");
  const [newCustomerName, setNewCustomerName] = useState("");
  const [newCustomerPhone, setNewCustomerPhone] = useState("");

  const populateReviewFromExtracted = (
    id: string,
    parserId: string,
    rawTranscript: string,
    status: string,
    matchedCustId: string | null,
    ex: ExtractedIntake,
  ) => {
    setDraftId(id);
    setActiveParserId(parserId);
    setActiveTranscript(rawTranscript);
    setActiveStatus(status);
    setExtractedMeta(ex);
    setError(null);

    const resolvedCustomerId =
      matchedCustId ||
      ex.duplicateWarning?.customerId ||
      (ex.customerPhone
        ? customers.find((c) => c.phone.endsWith(ex.customerPhone))?.id ?? ""
        : "");

    if (resolvedCustomerId) {
      setCustomerId(resolvedCustomerId);
      setCustomerMode("EXISTING");
    } else if (ex.customerName || ex.customerPhone) {
      setCustomerNameAndPhone(ex.customerName, ex.customerPhone);
    }

    const combinedIssue = [
      ex.reportedIssue,
      ex.customerInstructions ? `Customer instruction: ${ex.customerInstructions}` : "",
      ex.appointmentDetails ? `Appointment / pickup preference: ${ex.appointmentDetails}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    setFields({
      title: ex.title,
      reportedIssue: combinedIssue || rawTranscript,
      workMode: ex.workMode,
      priority: ex.priority,
      agreedAmount: ex.agreedAmountRupees || "0",
      template:
        ex.businessCategory ||
        (ex.workMode === "INSTALLATION"
          ? "INSTALLATION"
          : ex.workMode === "ON_SITE"
            ? "RO_SERVICE"
            : "REPAIR"),
      scheduledAt: "",
      assetBrand: ex.brand || "",
      assetModel: ex.model || "",
    });
  };

  const setCustomerNameAndPhone = (name: string, phone: string) => {
    setNewCustomerName(name);
    setNewCustomerPhone(phone);
  };

  const extract = () =>
    start(async () => {
      setError(null);
      let res: {
        ok: boolean;
        data?: { id: string; parser?: string; extractedJson: string };
        error?: string;
        fieldErrors?: Record<string, string[]>;
      };

      if (mediaFile) {
        const fd = new FormData();
        fd.set("transcript", transcript);
        fd.set("language", language);
        fd.set("customerId", customerId);
        fd.set("parserMode", parserMode);
        fd.set("file", mediaFile);
        res = await createMultimodalDraftAction(fd);
      } else {
        res = await createDraftAction({ transcript, language, customerId, parserMode });
      }

      if (!res.ok || !res.data) {
        setError(res.fieldErrors?.transcript?.[0] ?? res.error ?? "Intake extraction failed.");
        return;
      }

      const ex = parseExtractedJson(res.data.extractedJson);
      populateReviewFromExtracted(
        res.data.id,
        res.data.parser ?? (integrationStatus.gemini.connected ? "GEMINI" : "DEMO_RULES"),
        transcript,
        "DRAFT",
        customerId || null,
        ex,
      );
      router.refresh();
    });

  const loadExistingDraft = (d: SerializedIntakeDraft) => {
    const ex = parseExtractedJson(d.extractedJson);
    populateReviewFromExtracted(
      d.id,
      d.parser,
      d.transcript,
      d.status,
      d.customerId,
      ex,
    );
  };

  const confirm = () =>
    start(async () => {
      if (!fields || !draftId) return;
      setError(null);
      const payload = {
        draftId,
        customerId: customerMode === "EXISTING" ? customerId : "",
        newCustomerName: customerMode === "NEW" ? newCustomerName : "",
        newCustomerPhone: customerMode === "NEW" ? newCustomerPhone : "",
        ...fields,
      };
      const parsed = intakeConfirmSchema.safeParse(payload);
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message ?? "Please complete required fields.");
        return;
      }
      const res = await confirmDraftAction(payload);
      if (!res.ok) {
        setError(res.fieldErrors ? Object.values(res.fieldErrors)[0][0] : res.error);
        return;
      }
      router.push(`/work-orders/${res.data!.id}`);
    });

  const discard = () =>
    start(async () => {
      if (!draftId) return;
      const res = await discardDraftAction(draftId, "Rejected by reviewer in Voice Desk");
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setFields(null);
      setExtractedMeta(null);
      setDraftId(null);
      router.refresh();
    });

  const filteredDrafts = initialDrafts.filter((d) =>
    inboxFilter === "ALL" ? true : d.status === inboxFilter,
  );

  return (
    <div className="space-y-6">
      {/* Honest Integration Status Bar */}
      <div className="rounded-lg border border-[#E6E4DD] bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-2 rounded-md border border-[#E6E4DD] bg-[#FAF8F5] px-3 py-1.5">
              <span
                className={`h-2 w-2 rounded-full ${
                  integrationStatus.gemini.connected ? "bg-[#15803D]" : "bg-[#B45309]"
                }`}
              />
              <span className="font-semibold text-[#141413]">Gemini Multimodal AI:</span>
              <Badge tone={integrationStatus.gemini.connected ? "green" : "amber"}>
                {integrationStatus.gemini.connected
                  ? `Connected (${integrationStatus.gemini.model})`
                  : "Not Connected"}
              </Badge>
            </div>

            <div className="flex items-center gap-2 rounded-md border border-[#E6E4DD] bg-[#FAF8F5] px-3 py-1.5">
              <span
                className={`h-2 w-2 rounded-full ${
                  integrationStatus.whatsapp.connected
                    ? "bg-[#15803D]"
                    : integrationStatus.whatsapp.webhookReady
                      ? "bg-[#B45309]"
                      : "bg-[#6E6C65]"
                }`}
              />
              <span className="font-semibold text-[#141413]">Meta WhatsApp Cloud API:</span>
              <Badge
                tone={
                  integrationStatus.whatsapp.connected
                    ? "green"
                    : integrationStatus.whatsapp.webhookReady
                      ? "amber"
                      : "gray"
                }
              >
                {integrationStatus.whatsapp.connected
                  ? "Connected"
                  : integrationStatus.whatsapp.webhookReady
                    ? "Webhook Ready (Partial)"
                    : "Not Connected"}
              </Badge>
            </div>

            <div className="flex items-center gap-2 rounded-md border border-[#E6E4DD] bg-[#FAF8F5] px-3 py-1.5">
              <span className="font-semibold text-[#141413]">Fallback Rules Engine:</span>
              <Badge tone="green">DEMO_RULES (Deterministic · Not AI)</Badge>
            </div>
          </div>

          <Link
            href="/settings#integrations"
            className="text-xs font-semibold text-[#1B4332] hover:underline"
          >
            View Integration Setup →
          </Link>
        </div>

        {!integrationStatus.gemini.connected && (
          <p className="mt-2.5 text-xs text-[#6E6C65]">
            <b>Note:</b> <code className="rounded bg-[#F3F1EC] px-1 py-0.5">GEMINI_API_KEY</code> is not configured in server environment variables. Submissions currently run through the deterministic <b>Demo Rules Parser (DEMO_RULES)</b> so you can exercise the full multilingual human-review workflow safely.
          </p>
        )}
      </div>

      {/* Main 2-Column Intake & Human Review Workspace */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* LEFT COLUMN: New Multimodal Intake Form */}
        <Card className="lg:col-span-5">
          <CardTitle>{t("voice.step1")}</CardTitle>
          <p className="mb-4 text-xs text-[#6E6C65]">
            Paste a Marathi, Hindi, English, or mixed-language message, or attach a voice note, device photo, or screenshot.
          </p>

          <div className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <Field label={t("voice.language")} htmlFor="v-lang">
                <Select
                  id="v-lang"
                  value={language}
                  onChange={(e) => {
                    setLanguage(e.target.value);
                    setTranscript(SAMPLES[e.target.value] ?? "");
                  }}
                >
                  {LANGUAGES.map((l) => (
                    <option key={l} value={l}>
                      {l === "en" ? "EN · English" : l === "hi" ? "HI · हिंदी" : "MR · मराठी"}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Extraction Engine" htmlFor="v-parser">
                <Select
                  id="v-parser"
                  value={parserMode}
                  onChange={(e) =>
                    setParserMode(e.target.value as "AUTO" | "GEMINI" | "DEMO_RULES")
                  }
                >
                  <option value="AUTO">
                    Auto ({integrationStatus.gemini.connected ? "Gemini AI" : "Demo Rules"})
                  </option>
                  <option value="DEMO_RULES">Demo Rules Parser (Not AI)</option>
                  <option value="GEMINI">
                    Gemini Multimodal AI {!integrationStatus.gemini.connected ? "(Requires Key)" : ""}
                  </option>
                </Select>
              </Field>
            </div>

            <Field label={t("voice.customer")} htmlFor="v-customer">
              <Select
                id="v-customer"
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
              >
                <option value="">{t("common.select")} (or auto-detect from message)</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </Select>
            </Field>

            <Field
              label={t("voice.transcript")}
              hint={t("voice.transcriptHint")}
              htmlFor="v-text"
            >
              <Textarea
                id="v-text"
                rows={5}
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder="Paste customer message, voice transcript, or diagnostic note..."
              />
            </Field>

            <Field
              label="Multimodal Attachment (Optional)"
              hint="Supported: Device photo (JPG/PNG/WEBP), Voice note (OGG/MP3/WAV/M4A), or PDF up to 5 MB."
              htmlFor="v-file"
            >
              <Input
                id="v-file"
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf,audio/ogg,audio/mpeg,audio/wav,audio/webm,audio/mp4"
                onChange={(e) => setMediaFile(e.target.files?.[0] ?? null)}
              />
            </Field>

            <FormMessage error={fields ? null : error} />

            <div className="flex items-center justify-between gap-3 pt-1">
              <Button onClick={extract} disabled={pending}>
                {pending ? "Analyzing Intake…" : t("voice.extract")}
              </Button>
              <span className="text-[11px] text-[#6E6C65]">
                Never auto-creates a work order
              </span>
            </div>
          </div>
        </Card>

        {/* RIGHT COLUMN: Human Review & Approval Panel */}
        <Card className="lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>{t("voice.step2")}</CardTitle>
            {extractedMeta && (
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge tone={activeParserId === "GEMINI" ? "green" : "gray"}>
                  Parser: {activeParserId}
                </Badge>
                <Badge
                  tone={
                    extractedMeta.overallConfidence === "HIGH"
                      ? "green"
                      : extractedMeta.overallConfidence === "MEDIUM"
                        ? "amber"
                        : "red"
                  }
                >
                  Confidence: {extractedMeta.overallConfidence} ({extractedMeta.confidenceScore}%)
                </Badge>
                <Badge tone="blue">
                  Lang: {extractedMeta.detectedLanguage.toUpperCase()}
                </Badge>
                {extractedMeta.sourceChannel && (
                  <Badge tone="green">{extractedMeta.sourceChannel}</Badge>
                )}
              </div>
            )}
          </div>

          {!fields || !extractedMeta ? (
            <div className="py-12">
              <EmptyState>
                {t("voice.nothingYet")} Select a draft from the AI Intake Inbox below or run extraction on the left.
              </EmptyState>
            </div>
          ) : (
            <div className="mt-3 space-y-4">
              {/* Fallback Warning if Gemini fell back to Demo Rules */}
              {extractedMeta.parserErrorFallback && (
                <div className="rounded-md border border-[#F59E0B]/40 bg-[#FEF3C7] p-3 text-xs text-[#92400E]">
                  <b>Fallback Notice:</b> {extractedMeta.parserErrorFallback}
                </div>
              )}

              {/* Duplicate Customer / Message Detection Banner */}
              {extractedMeta.duplicateWarning && (
                <div className="rounded-md border border-[#F59E0B]/40 bg-[#FEF3C7] p-3 text-xs text-[#92400E]">
                  <b>Duplicate / Match Check:</b> {extractedMeta.duplicateWarning.reason}
                </div>
              )}

              {/* Missing Information Banner */}
              {extractedMeta.missingFields.length > 0 && (
                <div className="rounded-md border border-[#E6E4DD] bg-[#FAF8F5] p-3 text-xs text-[#3D3C38]">
                  <b className="text-[#B45309]">{t("voice.missing")}:</b>{" "}
                  {extractedMeta.missingFields.join(", ")}{" "}
                  <span className="text-[#6E6C65]">
                    (Not invented — please verify or fill before approving)
                  </span>
                </div>
              )}

              {/* Original Input & Media Preview Box */}
              <div className="rounded-md border border-[#E6E4DD] bg-[#FAF8F5] p-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold uppercase tracking-wider text-[#6E6C65]">
                    Original Customer Input (Preserved)
                  </span>
                  {extractedMeta.externalMessageId && (
                    <span className="font-mono text-[11px] text-[#6E6C65]">
                      WhatsApp ID: {extractedMeta.externalMessageId}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 whitespace-pre-wrap text-sm text-[#141413]">
                  {activeTranscript}
                </p>

                {extractedMeta.mediaAttachment && draftId && (
                  <div className="mt-3 border-t border-[#E6E4DD] pt-3">
                    <p className="mb-2 font-semibold text-[#141413]">
                      Attached Media: {extractedMeta.mediaAttachment.fileName} (
                      {extractedMeta.mediaAttachment.mediaKind})
                    </p>
                    {extractedMeta.mediaAttachment.mediaKind === "IMAGE" && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={`/api/intake-media/${draftId}`}
                        alt={extractedMeta.mediaAttachment.fileName}
                        className="max-h-48 rounded border border-[#E6E4DD] object-contain"
                      />
                    )}
                    {extractedMeta.mediaAttachment.mediaKind === "AUDIO" && (
                      <audio
                        controls
                        src={`/api/intake-media/${draftId}`}
                        className="h-9 w-full max-w-md"
                      />
                    )}
                    {extractedMeta.mediaAttachment.mediaKind === "DOCUMENT" && (
                      <a
                        href={`/api/intake-media/${draftId}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-block font-semibold text-[#1B4332] hover:underline"
                      >
                        Open Attached Document ({extractedMeta.mediaAttachment.fileName}) →
                      </a>
                    )}
                  </div>
                )}
              </div>

              {/* Structured Extraction Summary Grid (Extracted Facts vs AI Suggestions) */}
              <div className="rounded-md border border-[#E6E4DD] bg-white p-3.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6E6C65]">
                  Extracted Details vs. Suggestions
                </p>
                <div className="mt-2.5 grid gap-2.5 text-xs sm:grid-cols-2">
                  <div className="flex items-center justify-between rounded bg-[#FAF8F5] px-2.5 py-1.5">
                    <span className="text-[#6E6C65]">
                      Customer:{" "}
                      <b className="text-[#141413]">
                        {extractedMeta.customerName || "Not stated"}
                      </b>
                    </span>
                    <ProvenancePill status={extractedMeta.fieldProvenance.customerName} />
                  </div>
                  <div className="flex items-center justify-between rounded bg-[#FAF8F5] px-2.5 py-1.5">
                    <span className="text-[#6E6C65]">
                      Phone:{" "}
                      <b className="tabular-nums text-[#141413]">
                        {extractedMeta.customerPhone || "Not stated"}
                      </b>
                    </span>
                    <ProvenancePill status={extractedMeta.fieldProvenance.customerPhone} />
                  </div>
                  <div className="flex items-center justify-between rounded bg-[#FAF8F5] px-2.5 py-1.5">
                    <span className="text-[#6E6C65]">
                      Device / Brand:{" "}
                      <b className="text-[#141413]">
                        {[extractedMeta.deviceType, extractedMeta.brand, extractedMeta.model]
                          .filter(Boolean)
                          .join(" · ") || "Not stated"}
                      </b>
                    </span>
                    <ProvenancePill status={extractedMeta.fieldProvenance.brand ?? extractedMeta.fieldProvenance.deviceType} />
                  </div>
                  <div className="flex items-center justify-between rounded bg-[#FAF8F5] px-2.5 py-1.5">
                    <span className="text-[#6E6C65]">
                      Appointment:{" "}
                      <b className="text-[#141413]">
                        {extractedMeta.appointmentDetails || "Not stated"}
                      </b>
                    </span>
                    <ProvenancePill status={extractedMeta.fieldProvenance.appointmentDetails} />
                  </div>
                </div>

                {extractedMeta.aiSuggestions.length > 0 && (
                  <div className="mt-3 border-t border-[#E6E4DD] pt-2.5 text-xs text-[#6E6C65]">
                    <b className="text-[#141413]">AI / Parser Suggestions:</b>{" "}
                    {extractedMeta.aiSuggestions.join(" · ")}
                  </div>
                )}
              </div>

              {/* Customer Resolution (Select Existing or Create New Customer) */}
              <div className="rounded-md border border-[#E6E4DD] bg-[#FAF8F5] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#141413]">
                    Customer Assignment for Work Order
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCustomerMode("EXISTING")}
                      className={`rounded px-2.5 py-1 text-xs font-medium ${
                        customerMode === "EXISTING"
                          ? "bg-[#1B4332] text-white"
                          : "border border-[#E6E4DD] bg-white text-[#3D3C38]"
                      }`}
                    >
                      Select Existing Customer
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCustomerMode("NEW");
                        if (!newCustomerName && extractedMeta.customerName) {
                          setNewCustomerName(extractedMeta.customerName);
                        }
                        if (!newCustomerPhone && extractedMeta.customerPhone) {
                          setNewCustomerPhone(extractedMeta.customerPhone);
                        }
                      }}
                      className={`rounded px-2.5 py-1 text-xs font-medium ${
                        customerMode === "NEW"
                          ? "bg-[#1B4332] text-white"
                          : "border border-[#E6E4DD] bg-white text-[#3D3C38]"
                      }`}
                    >
                      + Create New Customer
                    </button>
                  </div>
                </div>

                {customerMode === "EXISTING" ? (
                  <div className="mt-2.5">
                    <Select
                      id="d-customer"
                      value={customerId}
                      onChange={(e) => setCustomerId(e.target.value)}
                    >
                      <option value="">{t("common.select")}</option>
                      {customers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </Select>
                  </div>
                ) : (
                  <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
                    <Field label="Customer Full Name" htmlFor="d-new-cname">
                      <Input
                        id="d-new-cname"
                        value={newCustomerName}
                        onChange={(e) => setNewCustomerName(e.target.value)}
                        placeholder="e.g. Rahul Verma"
                      />
                    </Field>
                    <Field label="10-Digit Mobile Number" htmlFor="d-new-cphone">
                      <Input
                        id="d-new-cphone"
                        value={newCustomerPhone}
                        onChange={(e) => setNewCustomerPhone(e.target.value)}
                        placeholder="e.g. 9876543210"
                      />
                    </Field>
                  </div>
                )}
              </div>

              {/* Editable Work Order Fields */}
              <Field label={t("wo.title")} htmlFor="d-title">
                <Input
                  id="d-title"
                  value={fields.title}
                  onChange={(e) => setFields({ ...fields, title: e.target.value })}
                />
              </Field>

              <Field label={t("wo.reportedIssue")} htmlFor="d-issue">
                <Textarea
                  id="d-issue"
                  rows={3}
                  value={fields.reportedIssue}
                  onChange={(e) => setFields({ ...fields, reportedIssue: e.target.value })}
                />
              </Field>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <Field label={t("wo.template")} htmlFor="d-tpl">
                  <Select
                    id="d-tpl"
                    value={fields.template}
                    onChange={(e) => setFields({ ...fields, template: e.target.value })}
                  >
                    {TEMPLATE_IDS.map((x) => (
                      <option key={x} value={x}>
                        {x}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label={t("wo.workMode")} htmlFor="d-mode">
                  <Select
                    id="d-mode"
                    value={fields.workMode}
                    onChange={(e) => setFields({ ...fields, workMode: e.target.value })}
                  >
                    {WORK_MODES.map((x) => (
                      <option key={x} value={x}>
                        {t(`mode.${x}`)}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label={t("wo.priority")} htmlFor="d-pri">
                  <Select
                    id="d-pri"
                    value={fields.priority}
                    onChange={(e) => setFields({ ...fields, priority: e.target.value })}
                  >
                    {PRIORITIES.map((x) => (
                      <option key={x} value={x}>
                        {t(`priority.${x}`)}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label={t("wo.agreedRupees")} htmlFor="d-amt">
                  <Input
                    id="d-amt"
                    inputMode="decimal"
                    value={fields.agreedAmount}
                    onChange={(e) => setFields({ ...fields, agreedAmount: e.target.value })}
                  />
                </Field>
                <Field label="Brand (Optional)" htmlFor="d-brand">
                  <Input
                    id="d-brand"
                    value={fields.assetBrand}
                    onChange={(e) => setFields({ ...fields, assetBrand: e.target.value })}
                  />
                </Field>
                <Field label="Model (Optional)" htmlFor="d-model">
                  <Input
                    id="d-model"
                    value={fields.assetModel}
                    onChange={(e) => setFields({ ...fields, assetModel: e.target.value })}
                  />
                </Field>
              </div>

              <FormMessage error={error} />

              {activeStatus === "DRAFT" ? (
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <Button
                    onClick={confirm}
                    disabled={
                      pending ||
                      (customerMode === "EXISTING" && !customerId) ||
                      (customerMode === "NEW" && (!newCustomerName || !newCustomerPhone))
                    }
                  >
                    {t("voice.confirm")}
                  </Button>
                  <Button variant="secondary" disabled={pending} onClick={discard}>
                    {t("voice.discard")}
                  </Button>
                </div>
              ) : (
                <p className="rounded bg-[#F3F1EC] p-2.5 text-xs font-medium text-[#3D3C38]">
                  This intake draft has already been <b>{activeStatus}</b>.
                </p>
              )}

              {customerMode === "EXISTING" && !customerId && (
                <p className="text-xs text-[#B91C1C]">{t("voice.customerNeeded")}</p>
              )}
              <p className="text-xs text-[#6E6C65]">{t("voice.humanApproval")}</p>
            </div>
          )}
        </Card>
      </div>

      {/* AI Intake Inbox (Web & WhatsApp Draft Queue) */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>{t("voice.recentDrafts")} · AI Intake Inbox</CardTitle>
            <p className="text-xs text-[#6E6C65]">
              Click any pending draft from Web Voice Desk or WhatsApp Cloud Webhook to review, edit, and approve.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(["ALL", "DRAFT", "CONFIRMED", "DISCARDED"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setInboxFilter(tab)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                  inboxFilter === tab
                    ? "bg-[#1B4332] text-white"
                    : "border border-[#E6E4DD] bg-[#FAF8F5] text-[#3D3C38] hover:bg-[#F3F1EC]"
                }`}
              >
                {tab === "ALL"
                  ? `All (${initialDrafts.length})`
                  : tab === "DRAFT"
                    ? `Pending Review (${initialDrafts.filter((d) => d.status === "DRAFT").length})`
                    : tab}
              </button>
            ))}
          </div>
        </div>

        {filteredDrafts.length === 0 ? (
          <EmptyState>{t("common.noData")}</EmptyState>
        ) : (
          <ul className="mt-4 divide-y divide-[#E6E4DD] text-sm">
            {filteredDrafts.map((d) => {
              const ex = parseExtractedJson(d.extractedJson);
              const isSelected = d.id === draftId;
              return (
                <li
                  key={d.id}
                  className={`flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center ${
                    isSelected ? "rounded-md bg-[#FAF8F5] px-3" : ""
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge
                        tone={
                          d.status === "CONFIRMED"
                            ? "green"
                            : d.status === "DISCARDED"
                              ? "gray"
                              : "amber"
                        }
                      >
                        {d.status}
                      </Badge>
                      <Badge tone={d.parser === "GEMINI" ? "green" : "gray"}>{d.parser}</Badge>
                      <Badge tone="blue">{d.language.toUpperCase()}</Badge>
                      {ex.sourceChannel && <Badge tone="green">{ex.sourceChannel}</Badge>}
                      {ex.mediaAttachment && (
                        <Badge tone="amber">{ex.mediaAttachment.mediaKind}</Badge>
                      )}
                      <span className="text-xs text-[#6E6C65]">{d.createdAtFormatted}</span>
                    </div>
                    <p className="line-clamp-2 text-sm text-[#141413]">{d.transcript}</p>
                    <div className="flex flex-wrap gap-3 text-xs text-[#6E6C65]">
                      {ex.customerName && <span>Customer: {ex.customerName}</span>}
                      {ex.customerPhone && (
                        <span className="tabular-nums">Phone: {ex.customerPhone}</span>
                      )}
                      {ex.assetHint && <span>Device: {ex.assetHint}</span>}
                      {ex.agreedAmountRupees && (
                        <span className="tabular-nums">Est: ₹{ex.agreedAmountRupees}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {d.workOrderId && (
                      <Link
                        href={`/work-orders/${d.workOrderId}`}
                        className="rounded-md border border-[#E6E4DD] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1B4332] hover:bg-[#FAF8F5]"
                      >
                        View Work Order →
                      </Link>
                    )}
                    <Button
                      variant={d.status === "DRAFT" ? "primary" : "secondary"}
                      onClick={() => loadExistingDraft(d)}
                    >
                      {d.status === "DRAFT" ? "Review & Approve" : "Inspect"}
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
