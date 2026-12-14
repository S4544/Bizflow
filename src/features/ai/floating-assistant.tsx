"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  BarChart3,
  Check,
  Compass,
  Copy,
  Layers,
  Minus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Wand2,
  Wrench,
  X,
} from "lucide-react";
import { submitGlobalAssistantFeedbackAction } from "@/server/actions/ai";
import { getIndustryConfig } from "@/domain/models/industry-config";
import type { Language, StaffRole } from "@/domain/models/constants";

interface AssistantEntry {
  id: string;
  role: "user" | "assistant";
  content: string;
  source?: "GEMINI" | "DEMO_RULES";
  model?: string;
  disclaimer?: string;
  suggestedRoutes?: Array<{ href: string; label: string }>;
  feedback?: "HELPFUL" | "UNHELPFUL";
  error?: boolean;
}

interface ActionTile {
  title: string;
  subtitle: string;
  prompt: string;
  icon: typeof Sparkles;
}

interface Props {
  mode?: "workspace" | "public";
  organizationId?: string;
  businessName?: string;
  businessCategory?: string;
  userRole?: StaffRole;
  actorName?: string;
  language?: Language;
}

function getActionTiles(
  mode: "workspace" | "public",
  pathname: string,
  businessCategory: string,
  role: StaffRole,
): ActionTile[] {
  if (mode === "public") {
    return [
      {
        title: "Explore 6 Industries",
        subtitle: "Repair, RO/AC, Salon, Coaching, Retail & Agency",
        prompt: "How does BizFlow adapt to my specific business industry?",
        icon: Layers,
      },
      {
        title: "MoneyGuard Ledger",
        subtitle: "Cash custody, UPI tracking & zero leakage",
        prompt: "How does MoneyGuard prevent cash leakage and track profit?",
        icon: BarChart3,
      },
      {
        title: "Security & Privacy",
        subtitle: "Private business data & team access controls",
        prompt: "How does BizFlow keep my business data private and manage team permissions?",
        icon: ShieldCheck,
      },
      {
        title: "Start in 60 Seconds",
        subtitle: "Onboarding & free workspace setup",
        prompt: "How do I create my BizFlow workspace and get started?",
        icon: Compass,
      },
    ];
  }

  const industry = getIndustryConfig(businessCategory);
  const canViewReports = role === "OWNER" || role === "MANAGER" || role === "STAFF";

  return [
    {
      title: canViewReports ? "Business Pulse" : "My Daily Tasks",
      subtitle: canViewReports
        ? "Explain KPIs, cash flow & alerts"
        : `Assigned work & ${role} actions`,
      prompt: canViewReports
        ? "Explain our current dashboard metrics and highlight what needs attention today."
        : "What are my current open tasks and available permissions?",
      icon: BarChart3,
    },
    {
      title: industry.hubLabel,
      subtitle: `Workflows for ${industry.label}`,
      prompt: `Walk me through the best daily workflow in ${industry.hubLabel} for ${industry.label}.`,
      icon: Layers,
    },
    {
      title: "Page Guide",
      subtitle: `Help for ${pathname}`,
      prompt: `Explain how to use this page (${pathname}) step by step.`,
      icon: Compass,
    },
    {
      title: "Troubleshoot",
      subtitle: "Permissions, settings & quick fixes",
      prompt: "Help me troubleshoot permissions, billing, or setup issues safely.",
      icon: Wrench,
    },
  ];
}

export function FloatingAiAssistant({
  mode = "workspace",
  organizationId = "public",
  businessName = "BizFlow",
  businessCategory = "REPAIR",
  userRole = "OWNER",
  actorName = "Visitor",
  language = "en",
}: Props) {
  const pathname = usePathname() || (mode === "public" ? "/" : "/dashboard");
  const searchParams = useSearchParams();
  const industry = getIndustryConfig(businessCategory);
  const isPublic = mode === "public";
  const storageKey = isPublic
    ? "bf.ai.public.session"
    : `bf.ai.chat:${organizationId}:${actorName}:${userRole}`;

  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [entries, setEntries] = useState<AssistantEntry[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [lastPrompt, setLastPrompt] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const seqRef = useRef(0);

  // Isolate session history strictly per workspace + user + role (or public session)
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as AssistantEntry[];
        if (Array.isArray(parsed)) {
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setEntries(parsed.slice(-14));
          return;
        }
      }
    } catch {
      // ignore storage errors
    }
    setEntries([]);
  }, [storageKey]);

  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(entries.slice(-14)));
    } catch {
      // ignore storage errors
    }
  }, [entries, storageKey]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [entries, open, minimized]);

  const tiles = getActionTiles(mode, pathname, businessCategory, userRole);

  const askAssistant = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || streaming) return;

    setLastPrompt(trimmed);
    setInput("");
    setStreaming(true);

    const nextSeq = ++seqRef.current;
    const userEntry: AssistantEntry = {
      id: `u-${nextSeq}`,
      role: "user",
      content: trimmed,
    };
    const assistantId = `a-${nextSeq}`;
    const placeholder: AssistantEntry = {
      id: assistantId,
      role: "assistant",
      content: "",
    };

    const historyForRequest = entries
      .filter((m) => !m.error && m.content.trim().length > 0)
      .slice(isPublic ? -4 : -6)
      .map((m) => ({ role: m.role, content: m.content.slice(0, isPublic ? 500 : 1000) }));

    setEntries((prev) => [...prev, userEntry, placeholder]);

    const rawRange = searchParams?.get("range") ?? "30d";
    const dateRangeKey = (["today", "7d", "30d", "90d", "all"] as const).includes(
      rawRange as "today" | "7d" | "30d" | "90d" | "all",
    )
      ? rawRange
      : "30d";

    const controller = new AbortController();
    abortRef.current = controller;

    const endpoint = isPublic ? "/api/ai/public-assistant" : "/api/ai/assistant";
    const payloadBody = isPublic
      ? { message: trimmed, currentPath: pathname, history: historyForRequest }
      : {
          message: trimmed,
          currentPath: pathname,
          dateRangeKey,
          language,
          history: historyForRequest,
        };

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payloadBody),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        let errText = "Unable to reach BizFlow AI right now. Please try again.";
        try {
          const j = (await res.json()) as { error?: string };
          if (j.error) errText = j.error;
        } catch {
          // ignore
        }
        setEntries((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, content: errText, error: true } : m,
          ),
        );
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const frames = buffer.split("\n\n");
        buffer = frames.pop() ?? "";

        for (const frame of frames) {
          const lines = frame.split("\n");
          let eventType = "message";
          let dataStr = "";
          for (const line of lines) {
            if (line.startsWith("event:")) eventType = line.slice(6).trim();
            else if (line.startsWith("data:")) dataStr += line.slice(5).trim();
          }
          if (!dataStr) continue;

          try {
            const payload = JSON.parse(dataStr) as {
              text?: string;
              source?: "GEMINI" | "DEMO_RULES";
              model?: string;
              disclaimer?: string;
              suggestedRoutes?: Array<{ href: string; label: string }>;
              error?: string;
            };

            if (eventType === "chunk" && payload.text) {
              setEntries((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, content: m.content + payload.text } : m,
                ),
              );
            } else if (eventType === "done") {
              setEntries((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? {
                        ...m,
                        source: payload.source,
                        model: payload.model,
                        disclaimer: payload.disclaimer,
                        suggestedRoutes: payload.suggestedRoutes,
                      }
                    : m,
                ),
              );
            } else if (eventType === "error") {
              setEntries((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? {
                        ...m,
                        content: payload.error || "AI request failed.",
                        error: true,
                      }
                    : m,
                ),
              );
            }
          } catch {
            // ignore malformed frame
          }
        }
      }
    } catch {
      setEntries((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                content: "Connection interrupted. Click Retry to ask again.",
                error: true,
              }
            : m,
        ),
      );
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleFeedback = async (id: string, rating: "HELPFUL" | "UNHELPFUL") => {
    setEntries((prev) =>
      prev.map((m) => (m.id === id ? { ...m, feedback: rating } : m)),
    );
    if (!isPublic) {
      await submitGlobalAssistantFeedbackAction({ rating, currentPath: pathname });
    }
  };

  const handleReset = () => {
    abortRef.current?.abort();
    setStreaming(false);
    setEntries([]);
    setLastPrompt(null);
    try {
      sessionStorage.removeItem(storageKey);
    } catch {
      // ignore
    }
  };

  // Floating Luminous AI Orb Trigger
  if (!open) {
    return (
      <div
        className={`no-print fixed right-4 z-40 ${isPublic ? "bottom-20 sm:bottom-6 sm:right-6" : "bottom-5 right-5"}`}
      >
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            setMinimized(false);
          }}
          aria-label="Open BizFlow AI Copilot"
          data-testid="floating-ai-trigger"
          className="group relative inline-flex h-12 cursor-pointer items-center gap-2.5 rounded-full p-[1.5px] shadow-[0_10px_32px_rgba(16,185,129,0.28)] transition duration-200 hover:scale-[1.03] focus:outline-none"
          style={{
            background:
              "linear-gradient(135deg, #10B981 0%, #6366F1 52%, #A855F7 100%)",
          }}
        >
          <span className="inline-flex h-full items-center gap-2 rounded-full bg-[#0C1317] px-4 text-xs font-semibold tracking-wide text-white transition group-hover:bg-[#111C22]">
            <span className="relative flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-tr from-emerald-400 via-teal-300 to-indigo-400 text-[#07110E] shadow-inner">
              <Sparkles className="h-3 w-3" />
            </span>
            <span className="hidden sm:inline">Ask BizFlow AI</span>
          </span>
        </button>
      </div>
    );
  }

  // Next-Gen Dark Frosted-Glass AI Copilot Command Surface
  return (
    <section
      aria-label="BizFlow AI Copilot"
      data-testid="floating-ai-panel"
      className="no-print fixed right-3 bottom-3 left-3 z-50 flex flex-col overflow-hidden rounded-2xl p-[1.5px] shadow-[0_24px_64px_rgba(0,0,0,0.42)] sm:left-auto sm:right-5 sm:bottom-5 sm:w-[430px]"
      style={{
        background:
          "linear-gradient(145deg, rgba(16,185,129,0.75) 0%, rgba(99,102,241,0.65) 55%, rgba(168,85,247,0.6) 100%)",
        maxHeight: minimized ? "58px" : "min(620px, calc(100vh - 4.5rem))",
      }}
    >
      <div className="flex h-full flex-col overflow-hidden rounded-[15px] bg-[#0B1216]/95 text-slate-100 backdrop-blur-xl">
        {/* Ambient AI Top Bar */}
        <div className="relative flex items-center justify-between gap-2 border-b border-white/10 bg-gradient-to-r from-emerald-500/15 via-indigo-500/10 to-purple-500/15 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-emerald-400 via-teal-300 to-indigo-400 text-[#07110E] shadow-[0_0_16px_rgba(16,185,129,0.5)]">
              <Sparkles className="h-3.5 w-3.5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="truncate text-xs font-semibold tracking-wide text-white">
                  BizFlow AI Assistant
                </p>
                <span className="rounded-full border border-emerald-400/30 bg-emerald-400/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-emerald-300">
                  AI
                </span>
              </div>
              <p className="truncate text-[10px] text-slate-400">
                {isPublic
                  ? "Product Intelligence · Public Guide"
                  : `${businessName} · ${industry.label} · ${userRole}`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {entries.length > 0 && !minimized && (
              <button
                type="button"
                onClick={handleReset}
                title="New AI session"
                aria-label="Reset conversation"
                className="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setMinimized((v) => !v)}
              title={minimized ? "Expand" : "Minimize"}
              aria-label={minimized ? "Expand assistant" : "Minimize assistant"}
              className="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                abortRef.current?.abort();
                setOpen(false);
              }}
              title="Close"
              aria-label="Close assistant"
              className="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {!minimized && (
          <>
            {/* AI Intelligence Canvas */}
            <div
              ref={scrollRef}
              className="flex-1 space-y-3.5 overflow-y-auto px-4 py-4 text-xs"
            >
              {entries.length === 0 ? (
                <div className="space-y-4">
                  {/* AI Hero Orb Greeting */}
                  <div className="rounded-xl border border-white/10 bg-gradient-to-b from-white/[0.06] to-transparent p-4 text-center">
                    <div className="mx-auto mb-2.5 flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-tr from-emerald-400 via-teal-300 to-indigo-400 text-[#07110E] shadow-[0_0_28px_rgba(16,185,129,0.45)]">
                      <Wand2 className="h-5 w-5" />
                    </div>
                    <h3 className="text-sm font-semibold tracking-tight text-white">
                      {isPublic
                        ? "Meet BizFlow Intelligence"
                        : `Ready on ${pathname}`}
                    </h3>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                      {isPublic
                        ? "Ask anything about our 6 business suites, MoneyGuard ledger, pricing, or security."
                        : `Context-aware read-only AI for ${industry.label}. Respects your ${userRole} permissions.`}
                    </p>
                  </div>

                  {/* 2x2 AI Action Tiles */}
                  <div className="grid grid-cols-2 gap-2">
                    {tiles.map((tile) => {
                      const TileIcon = tile.icon;
                      return (
                        <button
                          key={tile.title}
                          type="button"
                          onClick={() => askAssistant(tile.prompt)}
                          className="group flex cursor-pointer flex-col items-start rounded-xl border border-white/10 bg-white/[0.04] p-3 text-left transition hover:border-emerald-400/45 hover:bg-emerald-500/[0.08]"
                        >
                          <div className="mb-2 flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-emerald-300 transition group-hover:bg-emerald-400/20">
                            <TileIcon className="h-3.5 w-3.5" />
                          </div>
                          <p className="text-[11px] font-semibold text-white">
                            {tile.title}
                          </p>
                          <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-slate-400">
                            {tile.subtitle}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                entries.map((entry) =>
                  entry.role === "user" ? (
                    <div
                      key={entry.id}
                      className="flex items-start gap-2 rounded-xl border border-indigo-400/25 bg-indigo-500/15 px-3 py-2 text-xs font-medium text-indigo-100"
                    >
                      <span className="mt-0.5 font-mono text-[10px] text-indigo-300">
                        &gt;
                      </span>
                      <span className="leading-relaxed">{entry.content}</span>
                    </div>
                  ) : (
                    <div
                      key={entry.id}
                      className="relative space-y-2.5 rounded-xl border border-white/10 bg-white/[0.04] p-3.5 pl-4"
                    >
                      {/* Luminous Left Intelligence Rail */}
                      <span
                        aria-hidden
                        className="absolute top-3 bottom-3 left-0 w-[3px] rounded-r-full bg-gradient-to-b from-emerald-400 via-teal-400 to-indigo-400"
                      />

                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-wide text-emerald-300">
                          <Sparkles className="h-3 w-3" />
                          {entry.source === "DEMO_RULES"
                            ? "Standard Guidance"
                            : entry.source === "GEMINI"
                              ? "Generated by BizFlow AI Assistant"
                              : "BizFlow AI Assistant is thinking..."}
                        </span>
                      </div>

                      {entry.content ? (
                        <div className="whitespace-pre-wrap text-xs leading-relaxed text-slate-100">
                          {entry.content}
                        </div>
                      ) : (
                        <div className="space-y-2 py-1">
                          <div className="h-2.5 w-3/4 animate-pulse rounded bg-white/15" />
                          <div className="h-2.5 w-1/2 animate-pulse rounded bg-white/10" />
                        </div>
                      )}

                      {entry.suggestedRoutes && entry.suggestedRoutes.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {entry.suggestedRoutes.map((r) => (
                            <Link
                              key={r.href}
                              href={r.href}
                              className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-200 transition hover:bg-emerald-400/20"
                            >
                              {r.label}
                              <ArrowUpRight className="h-3 w-3" />
                            </Link>
                          ))}
                        </div>
                      )}

                      {entry.content && !streaming && (
                        <div className="flex items-center justify-between border-t border-white/10 pt-2 text-[10px] text-slate-400">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleCopy(entry.id, entry.content)}
                              className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 transition hover:bg-white/10 hover:text-white"
                            >
                              {copiedId === entry.id ? (
                                <Check className="h-3 w-3 text-emerald-400" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                              {copiedId === entry.id ? "Copied" : "Copy"}
                            </button>
                            {entry.error && lastPrompt && (
                              <button
                                type="button"
                                onClick={() => askAssistant(lastPrompt)}
                                className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-semibold text-emerald-300 transition hover:bg-white/10"
                              >
                                <RotateCcw className="h-3 w-3" />
                                Retry
                              </button>
                            )}
                          </div>
                          {!entry.error && (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                aria-label="Helpful"
                                onClick={() => handleFeedback(entry.id, "HELPFUL")}
                                className={`rounded-md p-1 transition hover:bg-white/10 ${
                                  entry.feedback === "HELPFUL"
                                    ? "text-emerald-400"
                                    : "text-slate-400"
                                }`}
                              >
                                <ThumbsUp className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                aria-label="Unhelpful"
                                onClick={() => handleFeedback(entry.id, "UNHELPFUL")}
                                className={`rounded-md p-1 transition hover:bg-white/10 ${
                                  entry.feedback === "UNHELPFUL"
                                    ? "text-rose-400"
                                    : "text-slate-400"
                                }`}
                              >
                                <ThumbsDown className="h-3 w-3" />
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ),
                )
              )}
            </div>

            {/* Luminous AI Command Prompt Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                askAssistant(input);
              }}
              className="border-t border-white/10 bg-[#080E12] p-3"
            >
              <div className="flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 transition focus-within:border-emerald-400/70 focus-within:bg-white/[0.09] focus-within:shadow-[0_0_20px_rgba(16,185,129,0.2)]">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={
                    isPublic
                      ? "Ask BizFlow AI about features, pricing, security..."
                      : "Ask BizFlow AI anything about your workspace..."
                  }
                  disabled={streaming}
                  maxLength={isPublic ? 1000 : 1500}
                  aria-label="Ask BizFlow AI"
                  className="min-h-8 flex-1 bg-transparent text-xs text-white placeholder:text-slate-400 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={streaming || input.trim().length < 2}
                  aria-label="Send prompt"
                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full bg-gradient-to-r from-emerald-400 to-indigo-400 px-3 text-[11px] font-bold text-[#07110E] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Ask
                </button>
              </div>
              <p className="mt-1.5 text-center text-[9px] text-slate-500">
                Read-only AI Copilot · Never modifies records without your explicit confirmation
              </p>
            </form>
          </>
        )}
      </div>
    </section>
  );
}
