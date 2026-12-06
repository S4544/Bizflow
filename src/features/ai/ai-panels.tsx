"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, RefreshCw, Copy, Check, ShieldCheck, AlertTriangle } from "lucide-react";
import {
  assistVoiceDeskAction,
  assistWorkOrderAction,
  draftCustomerMessageAction,
  draftQuotationAction,
  generateBusinessInsightsAction,
  generateInventorySuggestionsAction,
  updateAiSettingsAction,
} from "@/server/actions/ai";
import {
  AI_FEATURE_KEYS,
  AI_FEATURE_LABELS,
  CUSTOMER_MESSAGE_TYPES,
  type AiFeatureKey,
  type WorkOrderAssistOutput,
} from "@/server/ai/schemas";
import { formatINR } from "@/domain/calculations/money";
import { Badge, Card, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, FormMessage, Input, Select, Textarea } from "@/components/ui/form";

function AiSourceBadge({ source }: { source: "GEMINI" | "DEMO_RULES" }) {
  return source === "GEMINI" ? (
    <Badge tone="green">AI Generated · Google Gemini</Badge>
  ) : (
    <Badge tone="amber">Deterministic Fallback · Not AI</Badge>
  );
}

function CopyTextButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      type="button"
      variant="secondary"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          // ignore clipboard errors in restricted contexts
        }
      }}
    >
      {copied ? <Check className="mr-1.5 h-3.5 w-3.5" /> : <Copy className="mr-1.5 h-3.5 w-3.5" />}
      {copied ? "Copied" : "Copy Draft"}
    </Button>
  );
}

// ============================================================================
// 1. Smart Work Order Assistant (for /work-orders/new)
// ============================================================================

export function WorkOrderAiHelper({
  onApply,
}: {
  onApply: (draft: WorkOrderAssistOutput) => void;
}) {
  const [open, setOpen] = useState(false);
  const [description, setDescription] = useState("");
  const [language, setLanguage] = useState<"en" | "hi" | "mr">("en");
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    source: "GEMINI" | "DEMO_RULES";
    disclaimer: string;
    fallbackReason?: string;
    data: WorkOrderAssistOutput;
  } | null>(null);

  const runAssist = () => {
    if (description.trim().length < 5) {
      setError("Describe the customer's issue in at least 5 characters.");
      return;
    }
    setError(null);
    start(async () => {
      const res = await assistWorkOrderAction({ description, language });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (res.data) {
        setResult(res.data);
      }
    });
  };

  return (
    <div className="mb-5 rounded-lg border border-[#D8E2DC] bg-[#F5F9F6] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#1B4332]" />
          <span className="text-sm font-semibold text-[#141413]">
            AI Smart Work Order Assistant
          </span>
          <span className="text-xs text-[#6E6C65]">
            Turn rough customer notes (EN / HI / MR) into structured fields
          </span>
        </div>
        <Button type="button" variant="secondary" onClick={() => setOpen((v) => !v)}>
          {open ? "Hide Assistant" : "Extract Details with AI"}
        </Button>
      </div>

      {open && (
        <div className="mt-4 space-y-3 border-t border-[#D8E2DC] pt-3">
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="sm:col-span-3">
              <Field label="Natural-language customer description" htmlFor="ai-wo-desc">
                <Textarea
                  id="ai-wo-desc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Samsung S23 screen cracked after drop, touch works intermittently, customer needs it urgently today..."
                />
              </Field>
            </div>
            <div>
              <Field label="Language" htmlFor="ai-wo-lang">
                <Select
                  id="ai-wo-lang"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as "en" | "hi" | "mr")}
                >
                  <option value="en">English</option>
                  <option value="hi">Hindi (हिन्दी)</option>
                  <option value="mr">Marathi (मराठी)</option>
                </Select>
              </Field>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" onClick={runAssist} disabled={pending}>
              <Sparkles className="mr-1.5 h-3.5 w-3.5" />
              {pending ? "Analyzing..." : result ? "Regenerate Suggestion" : "Extract Details"}
            </Button>
            {result && (
              <Button
                type="button"
                variant="secondary"
                onClick={() => onApply(result.data)}
              >
                Apply to Form (Review Before Saving)
              </Button>
            )}
          </div>

          <FormMessage error={error} />

          {result && (
            <div className="space-y-3 rounded-md border border-[#E6E4DD] bg-white p-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <AiSourceBadge source={result.source} />
                <span className="text-[#6E6C65]">{result.disclaimer}</span>
              </div>
              {result.fallbackReason && (
                <p className="text-[#B45309]">Note: {result.fallbackReason}</p>
              )}
              <div className="grid gap-2 sm:grid-cols-2">
                <p><b>Suggested Title:</b> {result.data.title}</p>
                <p>
                  <b>Category / Mode / Priority:</b> {result.data.template} · {result.data.workMode} · {result.data.priority}
                </p>
                <p>
                  <b>Device:</b> {result.data.assetKind} {[result.data.assetBrand, result.data.assetModel].filter(Boolean).join(" ")}
                </p>
                <p><b>Summary:</b> {result.data.summary}</p>
              </div>
              <div className="grid gap-3 border-t border-slate-100 pt-2 sm:grid-cols-2">
                <div>
                  <p className="font-semibold text-[#141413]">Customer-Reported Symptoms</p>
                  <ul className="mt-1 list-disc pl-4 text-[#3D3C38]">
                    {result.data.customerReportedSymptoms.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-[#141413]">Suggested Technician Inspection Checklist</p>
                  <ul className="mt-1 list-disc pl-4 text-[#3D3C38]">
                    {result.data.suggestedInspectionChecklist.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
              </div>
              {result.data.missingInformation.length > 0 && (
                <p className="text-[#B45309]">
                  <b>Missing Info to Confirm:</b> {result.data.missingInformation.join(", ")}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 2. Work Order Detail: Customer Communication + Quotation Assistant
// ============================================================================

export function WorkOrderDetailAiPanel({
  workOrderId,
  canDraftQuotation,
}: {
  workOrderId: string;
  canDraftQuotation: boolean;
}) {
  const [tab, setTab] = useState<"message" | "quotation">("message");
  const [msgType, setMsgType] = useState<(typeof CUSTOMER_MESSAGE_TYPES)[number]>("STATUS_UPDATE");
  const [lang, setLang] = useState<"en" | "hi" | "mr">("en");
  const [customContext, setCustomContext] = useState("");
  const [draftedSubject, setDraftedSubject] = useState("");
  const [draftedBody, setDraftedBody] = useState("");
  const [msgMeta, setMsgMeta] = useState<{
    source: "GEMINI" | "DEMO_RULES";
    disclaimer: string;
    fallbackReason?: string;
  } | null>(null);

  const [taxRatePct, setTaxRatePct] = useState("18");
  const [laborNotes, setLaborNotes] = useState("");
  type QuotationActionData = NonNullable<
    Extract<Awaited<ReturnType<typeof draftQuotationAction>>, { ok: true }>["data"]
  >;
  const [quoteResult, setQuoteResult] = useState<QuotationActionData | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const handleDraftMessage = () => {
    setError(null);
    start(async () => {
      const res = await draftCustomerMessageAction({
        workOrderId,
        messageType: msgType,
        language: lang,
        customContext: customContext.trim() || undefined,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (!res.data) {
        setError("Unable to generate draft.");
        return;
      }
      setDraftedSubject(res.data.data.subject);
      setDraftedBody(res.data.data.messageBody);
      setMsgMeta({
        source: res.data.source,
        disclaimer: res.data.disclaimer,
        fallbackReason: res.data.fallbackReason,
      });
    });
  };

  const handleDraftQuotation = () => {
    setError(null);
    start(async () => {
      const bps = Math.max(0, Math.min(2800, Math.round(Number(taxRatePct || "0") * 100)));
      const res = await draftQuotationAction({
        workOrderId,
        includeTaxRateBps: bps,
        laborNotes: laborNotes.trim() || undefined,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (!res.data) {
        setError("Unable to draft quotation.");
        return;
      }
      setQuoteResult(res.data);
    });
  };

  return (
    <Card className="mt-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E4DD] pb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#1B4332]" />
          <CardTitle>AI Workflow Assistants (Human-Approved Drafts Only)</CardTitle>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant={tab === "message" ? "primary" : "secondary"}
            onClick={() => {
              setTab("message");
              setError(null);
            }}
          >
            Draft Customer Reply
          </Button>
          {canDraftQuotation && (
            <Button
              type="button"
              variant={tab === "quotation" ? "primary" : "secondary"}
              onClick={() => {
                setTab("quotation");
                setError(null);
              }}
            >
              Draft Quotation
            </Button>
          )}
        </div>
      </div>

      {tab === "message" && (
        <div className="mt-4 space-y-3">
          <p className="text-xs text-[#6E6C65]">
            Generates an editable WhatsApp / SMS / Email message grounded strictly in this work order&apos;s verified status and payment ledger. BizFlow never auto-sends messages.
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Message Type" htmlFor="ai-msg-type">
              <Select
                id="ai-msg-type"
                value={msgType}
                onChange={(e) => setMsgType(e.target.value as (typeof CUSTOMER_MESSAGE_TYPES)[number])}
              >
                <option value="STATUS_UPDATE">Work Order Status Update</option>
                <option value="APPOINTMENT_CONFIRMATION">Appointment Confirmation</option>
                <option value="REPAIR_COMPLETED">Repair Completed / Ready</option>
                <option value="PAYMENT_REMINDER">Payment Reminder</option>
                <option value="FOLLOW_UP">Post-Service Follow-Up</option>
                <option value="SUPPORT_REPLY">Support Reply</option>
              </Select>
            </Field>
            <Field label="Language" htmlFor="ai-msg-lang">
              <Select
                id="ai-msg-lang"
                value={lang}
                onChange={(e) => setLang(e.target.value as "en" | "hi" | "mr")}
              >
                <option value="en">English</option>
                <option value="hi">Hindi (हिन्दी)</option>
                <option value="mr">Marathi (मराठी)</option>
              </Select>
            </Field>
            <Field label="Optional Staff Context" htmlFor="ai-msg-ctx">
              <Input
                id="ai-msg-ctx"
                value={customContext}
                onChange={(e) => setCustomContext(e.target.value)}
                placeholder="e.g. Ready after 5 PM today"
              />
            </Field>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={handleDraftMessage} disabled={pending}>
              <Sparkles className="mr-1.5 h-3.5 w-3.5" />
              {pending ? "Drafting..." : draftedBody ? "Regenerate Draft" : "Generate Customer Draft"}
            </Button>
            {draftedBody && <CopyTextButton text={draftedBody} />}
          </div>
          <FormMessage error={error} />

          {msgMeta && (
            <div className="space-y-2 rounded-md border border-[#E6E4DD] bg-[#FAF8F5] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <AiSourceBadge source={msgMeta.source} />
                <span className="text-[#6E6C65]">{msgMeta.disclaimer}</span>
              </div>
              {msgMeta.fallbackReason && (
                <p className="text-xs text-[#B45309]">Note: {msgMeta.fallbackReason}</p>
              )}
              <Field label="Subject (Editable)" htmlFor="ai-msg-subj">
                <Input
                  id="ai-msg-subj"
                  value={draftedSubject}
                  onChange={(e) => setDraftedSubject(e.target.value)}
                />
              </Field>
              <Field label="Message Body (Review & Edit Before Sending)" htmlFor="ai-msg-body">
                <Textarea
                  id="ai-msg-body"
                  rows={4}
                  value={draftedBody}
                  onChange={(e) => setDraftedBody(e.target.value)}
                />
              </Field>
            </div>
          )}
        </div>
      )}

      {tab === "quotation" && canDraftQuotation && (
        <div className="mt-4 space-y-3">
          <p className="text-xs text-[#6E6C65]">
            Matches items from your configured spare-parts/product catalog and computes subtotals, GST, and grand total strictly in deterministic integer paise. Requires human approval.
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="GST / Tax Rate (%)" htmlFor="ai-quote-tax">
              <Select
                id="ai-quote-tax"
                value={taxRatePct}
                onChange={(e) => setTaxRatePct(e.target.value)}
              >
                <option value="0">0% (No Tax)</option>
                <option value="5">5% GST</option>
                <option value="12">12% GST</option>
                <option value="18">18% GST</option>
              </Select>
            </Field>
            <div className="sm:col-span-2">
              <Field label="Optional Technician Scope Notes" htmlFor="ai-quote-notes">
                <Input
                  id="ai-quote-notes"
                  value={laborNotes}
                  onChange={(e) => setLaborNotes(e.target.value)}
                  placeholder="e.g. Display replacement + thermal paste cleaning"
                />
              </Field>
            </div>
          </div>
          <Button type="button" onClick={handleDraftQuotation} disabled={pending}>
            <Sparkles className="mr-1.5 h-3.5 w-3.5" />
            {pending ? "Building Quotation..." : "Draft Catalog Quotation"}
          </Button>
          <FormMessage error={error} />

          {quoteResult && (
            <div className="space-y-3 rounded-md border border-[#E6E4DD] bg-[#FAF8F5] p-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <AiSourceBadge source={quoteResult.source} />
                <span className="text-[#6E6C65]">{quoteResult.disclaimer}</span>
              </div>
              <p className="text-[#3D3C38]">{quoteResult.data.rationale}</p>
              <div className="overflow-x-auto rounded border border-[#E6E4DD] bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E6E4DD] bg-[#FAF8F5] text-[#6E6C65]">
                    <tr>
                      <th className="px-3 py-2">Line Item</th>
                      <th className="px-3 py-2">Type</th>
                      <th className="px-3 py-2">Qty</th>
                      <th className="px-3 py-2">Unit Price</th>
                      <th className="px-3 py-2">Line Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {quoteResult.data.quotation.items.map((item, idx) => (
                      <tr key={idx}>
                        <td className="px-3 py-2 font-medium text-[#141413]">{item.label}</td>
                        <td className="px-3 py-2">{item.kind}</td>
                        <td className="px-3 py-2 font-mono">{item.quantity}</td>
                        <td className="px-3 py-2 font-mono">{formatINR(item.unitPricePaise)}</td>
                        <td className="px-3 py-2 font-mono font-semibold">{formatINR(item.lineTotalPaise)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="grid gap-1 text-right font-mono text-xs text-[#141413]">
                <p>Subtotal: {formatINR(quoteResult.data.quotation.subtotalPaise)}</p>
                <p>
                  Tax ({(quoteResult.data.quotation.taxRateBps / 100).toFixed(0)}%):{" "}
                  {formatINR(quoteResult.data.quotation.taxPaise)}
                </p>
                <p className="text-sm font-bold text-[#1B4332]">
                  Grand Total (Verify before approval): {formatINR(quoteResult.data.quotation.grandTotalPaise)}
                </p>
              </div>
              {quoteResult.data.caveats.length > 0 && (
                <ul className="list-disc pl-4 text-[#B45309]">
                  {quoteResult.data.caveats.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

// ============================================================================
// 3. VoiceDesk Rewrite & Reply Tools (for /voice-desk)
// ============================================================================

export function VoiceDeskAiTools() {
  const [mode, setMode] = useState<"REWRITE_NOTE" | "CUSTOMER_REPLY" | "SERVICE_UPDATE">("REWRITE_NOTE");
  const [targetLanguage, setTargetLanguage] = useState<"en" | "hi" | "mr">("en");
  const [tone, setTone] = useState<"PROFESSIONAL" | "FRIENDLY" | "CONCISE">("PROFESSIONAL");
  const [rawText, setRawText] = useState("");
  const [outputText, setOutputText] = useState("");
  const [meta, setMeta] = useState<{
    source: "GEMINI" | "DEMO_RULES";
    disclaimer: string;
    keyPoints: string[];
    cautionNote: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const handleRun = () => {
    if (rawText.trim().length < 5) {
      setError("Enter at least 5 characters of rough notes or transcript.");
      return;
    }
    setError(null);
    start(async () => {
      const res = await assistVoiceDeskAction({ mode, rawText, targetLanguage, tone });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (!res.data) {
        setError("Unable to process note.");
        return;
      }
      setOutputText(res.data.data.rewrittenText);
      setMeta({
        source: res.data.source,
        disclaimer: res.data.disclaimer,
        keyPoints: res.data.data.keyPoints,
        cautionNote: res.data.data.cautionNote,
      });
    });
  };

  return (
    <Card className="mb-5">
      <div className="flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-[#1B4332]" />
        <CardTitle>AI VoiceDesk Note Rewriter &amp; Reply Drafter</CardTitle>
      </div>
      <p className="mt-1 text-xs text-[#6E6C65]">
        Convert rough voice-transcribed technician notes into clean internal notes, customer replies, or multilingual service updates. Always review and edit before sharing.
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <Field label="Assistant Mode" htmlFor="vd-ai-mode">
          <Select
            id="vd-ai-mode"
            value={mode}
            onChange={(e) =>
              setMode(e.target.value as "REWRITE_NOTE" | "CUSTOMER_REPLY" | "SERVICE_UPDATE")
            }
          >
            <option value="REWRITE_NOTE">Rewrite Rough Staff Note</option>
            <option value="CUSTOMER_REPLY">Draft Customer Reply</option>
            <option value="SERVICE_UPDATE">Generate Service Update</option>
          </Select>
        </Field>
        <Field label="Target Language" htmlFor="vd-ai-lang">
          <Select
            id="vd-ai-lang"
            value={targetLanguage}
            onChange={(e) => setTargetLanguage(e.target.value as "en" | "hi" | "mr")}
          >
            <option value="en">English</option>
            <option value="hi">Hindi (हिन्दी)</option>
            <option value="mr">Marathi (मराठी)</option>
          </Select>
        </Field>
        <Field label="Tone" htmlFor="vd-ai-tone">
          <Select
            id="vd-ai-tone"
            value={tone}
            onChange={(e) => setTone(e.target.value as "PROFESSIONAL" | "FRIENDLY" | "CONCISE")}
          >
            <option value="PROFESSIONAL">Professional</option>
            <option value="FRIENDLY">Friendly</option>
            <option value="CONCISE">Concise</option>
          </Select>
        </Field>
      </div>
      <div className="mt-3">
        <Field label="Rough Staff Note / Voice Transcript" htmlFor="vd-ai-raw">
          <Textarea
            id="vd-ai-raw"
            rows={3}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="e.g. checked board ic heating up, need customer ok for 1800 part change, takes 1 day"
          />
        </Field>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button type="button" onClick={handleRun} disabled={pending}>
          <Sparkles className="mr-1.5 h-3.5 w-3.5" />
          {pending ? "Processing..." : outputText ? "Regenerate" : "Rewrite / Draft with AI"}
        </Button>
        {outputText && <CopyTextButton text={outputText} />}
      </div>
      <FormMessage error={error} />
      {meta && (
        <div className="mt-3 space-y-2 rounded-md border border-[#E6E4DD] bg-[#FAF8F5] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <AiSourceBadge source={meta.source} />
            <span className="text-[#6E6C65]">{meta.disclaimer}</span>
          </div>
          <Field label="Editable Output" htmlFor="vd-ai-out">
            <Textarea
              id="vd-ai-out"
              rows={3}
              value={outputText}
              onChange={(e) => setOutputText(e.target.value)}
            />
          </Field>
          {meta.keyPoints.length > 0 && (
            <ul className="list-disc pl-4 text-xs text-[#3D3C38]">
              {meta.keyPoints.map((kp, i) => (
                <li key={i}>{kp}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Card>
  );
}

// ============================================================================
// 4. Business Insights AI Panel (for /command-centre)
// ============================================================================

export function BusinessInsightsAiPanel({
  rangeKey,
}: {
  rangeKey: "today" | "7d" | "30d" | "90d" | "all";
}) {
  const [lang, setLang] = useState<"en" | "hi" | "mr">("en");
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  type InsightsActionData = NonNullable<
    Extract<Awaited<ReturnType<typeof generateBusinessInsightsAction>>, { ok: true }>["data"]
  >;
  const [result, setResult] = useState<InsightsActionData | null>(null);

  const handleExplain = () => {
    setError(null);
    start(async () => {
      const res = await generateBusinessInsightsAction({ rangeKey, language: lang });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (!res.data) {
        setError("Unable to generate business insights.");
        return;
      }
      setResult(res.data);
    });
  };

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#1B4332]" />
            <CardTitle>AI Business Insights &amp; Trend Explainer</CardTitle>
          </div>
          <p className="mt-1 text-xs text-[#6E6C65]">
            Explains your verified deterministic ledger numbers, receivables, active workload, and inventory alerts. AI never invents financial figures.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select
            aria-label="Insights Language"
            value={lang}
            onChange={(e) => setLang(e.target.value as "en" | "hi" | "mr")}
          >
            <option value="en">EN</option>
            <option value="hi">HI</option>
            <option value="mr">MR</option>
          </Select>
          <Button type="button" onClick={handleExplain} disabled={pending}>
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${pending ? "animate-spin" : ""}`} />
            {pending ? "Analyzing Ledger..." : result ? "Regenerate Insights" : "Explain Business Trends"}
          </Button>
        </div>
      </div>

      <FormMessage error={error} />

      {result && (
        <div className="mt-4 space-y-3 rounded-md border border-[#E6E4DD] bg-[#FAF8F5] p-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AiSourceBadge source={result.source} />
              <Badge tone="blue">{result.data.periodLabel}</Badge>
            </div>
            <span className="text-[#6E6C65]">{result.disclaimer}</span>
          </div>
          <p className="text-sm leading-relaxed text-[#141413]">{result.data.executiveSummary}</p>
          <div className="grid gap-3 pt-1 md:grid-cols-3">
            <div className="rounded border border-[#E6E4DD] bg-white p-3">
              <p className="font-semibold text-[#141413]">Key Trends</p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[#3D3C38]">
                {result.data.keyTrends.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="rounded border border-[#E6E4DD] bg-white p-3">
              <p className="font-semibold text-[#B45309]">Needs Attention</p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[#3D3C38]">
                {result.data.attentionItems.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="rounded border border-[#E6E4DD] bg-white p-3">
              <p className="font-semibold text-[#1B4332]">Recommended Actions</p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[#3D3C38]">
                {result.data.recommendedActions.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}

// ============================================================================
// 5. Inventory & Operational Suggestions AI Panel (for /inventory)
// ============================================================================

export function InventorySuggestionsAiPanel() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  type InventoryActionData = NonNullable<
    Extract<Awaited<ReturnType<typeof generateInventorySuggestionsAction>>, { ok: true }>["data"]
  >;
  const [result, setResult] = useState<InventoryActionData | null>(null);

  const handleAnalyze = () => {
    setError(null);
    start(async () => {
      const res = await generateInventorySuggestionsAction({ language: "en" });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (!res.data) {
        setError("Unable to analyze inventory.");
        return;
      }
      setResult(res.data);
    });
  };

  return (
    <Card className="mb-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#1B4332]" />
            <CardTitle>AI Inventory &amp; Restock Advisor (Read-Only)</CardTitle>
          </div>
          <p className="mt-1 text-xs text-[#6E6C65]">
            Highlights low-stock spare parts, potential shortages, and reorder priorities from your real stock ledger. Never modifies stock automatically.
          </p>
        </div>
        <Button type="button" onClick={handleAnalyze} disabled={pending}>
          <Sparkles className="mr-1.5 h-3.5 w-3.5" />
          {pending ? "Analyzing Stock..." : result ? "Refresh Advice" : "Analyze Stock & Demand"}
        </Button>
      </div>
      <FormMessage error={error} />
      {result && (
        <div className="mt-3 space-y-3 rounded-md border border-[#E6E4DD] bg-[#FAF8F5] p-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <AiSourceBadge source={result.source} />
            <span className="text-[#6E6C65]">{result.disclaimer}</span>
          </div>
          <p className="text-sm text-[#141413]">{result.data.summary}</p>
          {result.data.restockPriorities.length > 0 && (
            <div className="space-y-1.5">
              <p className="font-semibold text-[#141413]">Restock Priorities</p>
              {result.data.restockPriorities.map((p, idx) => (
                <div
                  key={idx}
                  className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#E6E4DD] bg-white px-3 py-2"
                >
                  <div>
                    <span className="font-semibold text-[#141413]">{p.skuOrName}</span>
                    <p className="text-[#6E6C65]">{p.reason}</p>
                  </div>
                  <Badge tone={p.urgency === "HIGH" ? "red" : p.urgency === "MEDIUM" ? "amber" : "gray"}>
                    {p.urgency}
                  </Badge>
                </div>
              ))}
            </div>
          )}
          {result.data.operationalObservations.length > 0 && (
            <ul className="list-disc pl-4 text-[#3D3C38]">
              {result.data.operationalObservations.map((obs, idx) => (
                <li key={idx}>{obs}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Card>
  );
}

// ============================================================================
// 6. Admin AI Governance & Monitoring Panel (for /settings)
// ============================================================================

export interface AiMonitoringProps {
  canManage: boolean;
  geminiConnected: boolean;
  geminiModel: string;
  initial: {
    enabled: boolean;
    dailyOrgLimit: number;
    hourlyUserLimit: number;
    usedTodayOrg: number;
    usedThisHourUser: number;
    features: Record<AiFeatureKey, boolean>;
    usage: {
      totalRequests: number;
      geminiRequests: number;
      fallbackRequests: number;
      failedRequests: number;
      rateLimitedRequests: number;
      totalPromptTokens: number;
      totalOutputTokens: number;
      approxEstimatedCostPaise: number;
      lastSuccessAt: string | null;
      lastErrorAt: string | null;
      lastErrorSummary: string | null;
    };
  };
}

export function AiGovernanceSettingsPanel({
  canManage,
  geminiConnected,
  geminiModel,
  initial,
}: AiMonitoringProps) {
  const router = useRouter();
  const [enabled, setEnabled] = useState(initial.enabled);
  const [dailyOrgLimit, setDailyOrgLimit] = useState(String(initial.dailyOrgLimit));
  const [hourlyUserLimit, setHourlyUserLimit] = useState(String(initial.hourlyUserLimit));
  const [features, setFeatures] = useState<Record<AiFeatureKey, boolean>>(initial.features);
  const [msg, setMsg] = useState<{ error?: string | null; success?: string | null }>({});
  const [pending, start] = useTransition();

  const handleSave = () => {
    setMsg({});
    start(async () => {
      const res = await updateAiSettingsAction({
        enabled,
        dailyOrgLimit: Math.max(5, Math.min(5000, Number(dailyOrgLimit) || 120)),
        hourlyUserLimit: Math.max(2, Math.min(500, Number(hourlyUserLimit) || 30)),
        features,
      });
      if (!res.ok) {
        setMsg({ error: res.error });
        return;
      }
      setMsg({ success: "AI governance settings updated." });
      router.refresh();
    });
  };

  return (
    <Card id="ai-governance">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#1B4332]" />
          <CardTitle>AI Governance, Quotas &amp; Monitoring</CardTitle>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone={geminiConnected ? "green" : "amber"}>
            {geminiConnected ? `Gemini Connected (${geminiModel})` : "Gemini Not Configured"}
          </Badge>
          <Badge tone={enabled ? "green" : "red"}>
            {enabled ? "Workspace AI Enabled" : "Workspace AI Disabled"}
          </Badge>
        </div>
      </div>

      <p className="mt-1.5 text-xs text-[#6E6C65]">
        API keys remain strictly server-side in <code className="rounded bg-[#F3F1EC] px-1">.env</code> and are never exposed to browsers. Disabling AI cleanly preserves all core BizFlow workflows.
      </p>

      {/* Monitoring Strip */}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded border border-[#E6E4DD] bg-[#FAF8F5] p-3">
          <p className="text-[11px] text-[#6E6C65]">Today Org Usage</p>
          <p className="mt-1 font-mono text-sm font-semibold text-[#141413]">
            {initial.usedTodayOrg} / {initial.dailyOrgLimit}
          </p>
        </div>
        <div className="rounded border border-[#E6E4DD] bg-[#FAF8F5] p-3">
          <p className="text-[11px] text-[#6E6C65]">Gemini AI Calls</p>
          <p className="mt-1 font-mono text-sm font-semibold text-[#1B4332]">
            {initial.usage.geminiRequests}
          </p>
        </div>
        <div className="rounded border border-[#E6E4DD] bg-[#FAF8F5] p-3">
          <p className="text-[11px] text-[#6E6C65]">Fallback Calls</p>
          <p className="mt-1 font-mono text-sm font-semibold text-[#B45309]">
            {initial.usage.fallbackRequests}
          </p>
        </div>
        <div className="rounded border border-[#E6E4DD] bg-[#FAF8F5] p-3">
          <p className="text-[11px] text-[#6E6C65]">Errors / Rate Limits</p>
          <p className="mt-1 font-mono text-sm font-semibold text-[#141413]">
            {initial.usage.failedRequests} / {initial.usage.rateLimitedRequests}
          </p>
        </div>
        <div className="rounded border border-[#E6E4DD] bg-[#FAF8F5] p-3">
          <p className="text-[11px] text-[#6E6C65]">Tokens (In / Out)</p>
          <p className="mt-1 font-mono text-xs font-semibold text-[#141413]">
            {initial.usage.totalPromptTokens.toLocaleString()} /{" "}
            {initial.usage.totalOutputTokens.toLocaleString()}
          </p>
        </div>
        <div className="rounded border border-[#E6E4DD] bg-[#FAF8F5] p-3">
          <p className="text-[11px] text-[#6E6C65]">Approx. Est. Cost</p>
          <p className="mt-1 font-mono text-sm font-semibold text-[#141413]">
            {formatINR(initial.usage.approxEstimatedCostPaise)}
          </p>
        </div>
      </div>

      {initial.usage.lastErrorSummary && (
        <div className="mt-3 flex items-start gap-2 rounded border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <div>
            <b>Last AI Error ({initial.usage.lastErrorAt?.slice(0, 19).replace("T", " ")}):</b>{" "}
            {initial.usage.lastErrorSummary}
          </div>
        </div>
      )}

      {canManage ? (
        <div className="mt-4 space-y-4 border-t border-[#E6E4DD] pt-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-[#141413]">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="h-4 w-4 accent-[#1B4332]"
              />
              Enable AI Assistants for this Organization
            </label>
            <div className="flex flex-wrap gap-3">
              <Field label="Daily Org Limit" htmlFor="ai-daily-lim">
                <Input
                  id="ai-daily-lim"
                  type="number"
                  min={5}
                  max={5000}
                  value={dailyOrgLimit}
                  onChange={(e) => setDailyOrgLimit(e.target.value)}
                />
              </Field>
              <Field label="Hourly User Limit" htmlFor="ai-hourly-lim">
                <Input
                  id="ai-hourly-lim"
                  type="number"
                  min={2}
                  max={500}
                  value={hourlyUserLimit}
                  onChange={(e) => setHourlyUserLimit(e.target.value)}
                />
              </Field>
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {AI_FEATURE_KEYS.map((key) => (
              <label
                key={key}
                className="flex cursor-pointer items-center justify-between gap-2 rounded border border-[#E6E4DD] bg-[#FAF8F5] px-3 py-2 text-xs"
              >
                <span className="font-medium text-[#141413]">{AI_FEATURE_LABELS[key]}</span>
                <input
                  type="checkbox"
                  checked={Boolean(features[key])}
                  onChange={(e) =>
                    setFeatures((prev) => ({ ...prev, [key]: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[#1B4332]"
                />
              </label>
            ))}
          </div>

          <FormMessage error={msg.error} success={msg.success} />

          <Button type="button" onClick={handleSave} disabled={pending}>
            {pending ? "Saving AI Settings..." : "Save AI Governance Settings"}
          </Button>
        </div>
      ) : (
        <p className="mt-3 text-xs text-[#6E6C65]">
          Only workspace Owners and Managers with <code>settings:manage</code> permission can modify AI governance controls.
        </p>
      )}
    </Card>
  );
}
