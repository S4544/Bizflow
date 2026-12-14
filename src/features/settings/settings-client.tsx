"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { exportDataAction, resetDemoAction, saveSettingsAction } from "@/server/actions";
import {
  createBranchAction,
  switchBusinessCategoryAction,
  toggleModuleAction,
} from "@/server/actions/multibusiness";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardTitle } from "@/components/ui/card";
import { Field, FormMessage, Input, Select } from "@/components/ui/form";
import { useT } from "@/i18n/client";
import {
  BUSINESS_CATEGORIES,
  BUSINESS_CATEGORY_LABELS,
  BUSINESS_SUBTYPES,
  DEFAULT_CATEGORY_MODULES,
  LANGUAGES,
  TEMPLATE_IDS,
  type BusinessCategory,
  type StaffRole,
} from "@/domain/models/constants";
import type { IntakeIntegrationStatus } from "@/features/voice-desk/voice-desk-client";
import { AiGovernanceSettingsPanel, type AiMonitoringProps } from "@/features/ai/ai-panels";

interface Props {
  initial: {
    businessName: string;
    ownerName: string;
    phone: string;
    email: string;
    address: string;
    city: string;
    state: string;
    logoUrl: string;
    currency: "INR";
    language: "en" | "hi" | "mr";
    dateFormat: "DD/MM/YYYY" | "MM/DD/YYYY" | "YYYY-MM-DD";
    template: "REPAIR" | "RO_SERVICE" | "AC_SERVICE" | "INSTALLATION";
    defaultWorkflow: "REPAIR" | "RO_SERVICE" | "AC_SERVICE" | "INSTALLATION";
    ticketPrefix: string;
  };
  organizationId?: string;
  userRole?: StaffRole;
  businessCategory?: BusinessCategory;
  businessSubtype?: string;
  branches?: Array<{
    id: string;
    code: string;
    name: string;
    city: string;
    isMain: boolean;
    active: boolean;
  }>;
  modules?: Array<{
    id: string;
    moduleKey: string;
    enabled: boolean;
  }>;
  integrationStatus?: IntakeIntegrationStatus;
  aiMonitoring?: AiMonitoringProps;
}

export function SettingsClient({
  initial,
  organizationId,
  userRole = "OWNER",
  businessCategory = "REPAIR",
  businessSubtype = "",
  branches = [],
  modules = [],
  integrationStatus,
  aiMonitoring,
}: Props) {
  const t = useT();
  const router = useRouter();
  const isOwner = userRole === "OWNER";
  const [form, setForm] = useState(initial);
  const [catState, setCatState] = useState<BusinessCategory>(businessCategory);
  const [subState, setSubState] = useState<string>(
    businessSubtype || BUSINESS_SUBTYPES[businessCategory][0] || "",
  );
  const [showCategoryChange, setShowCategoryChange] = useState(false);
  const [confirmCategoryChange, setConfirmCategoryChange] = useState(false);
  const [branchCode, setBranchCode] = useState("");
  const [branchName, setBranchName] = useState("");
  const [branchCity, setBranchCity] = useState(initial.city || "");
  const [archMsg, setArchMsg] = useState<{ error?: string | null; success?: string | null }>({});
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [resetPrompt, setResetPrompt] = useState("");
  const [resetStatus, setResetStatus] = useState<string | null>(null);
  const [resetError, setResetError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      setSaveStatus(null);
      setSaveError(null);
      const res = await saveSettingsAction(form);
      if (!res.ok) {
        setSaveError(res.error);
      } else {
        setSaveStatus("Settings saved successfully.");
        router.refresh();
      }
    });
  };

  const handleExport = () => {
    start(async () => {
      const res = await exportDataAction();
      if (res.ok && res.data) {
        const blob = new Blob([res.data], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `bizflow-backup-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
      }
    });
  };

  const handleReset = () => {
    start(async () => {
      setResetStatus(null);
      setResetError(null);
      const res = await resetDemoAction(resetPrompt);
      if (!res.ok) {
        setResetError(res.error);
      } else {
        setResetStatus("Demo database reset successfully.");
        setResetPrompt("");
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSave} className="space-y-6">
        <Card>
          <CardTitle>{t("settings.profile")}</CardTitle>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("settings.businessName")} htmlFor="s-bname">
              <Input
                id="s-bname"
                value={form.businessName}
                onChange={(e) => setForm({ ...form, businessName: e.target.value })}
              />
            </Field>
            <Field label={t("settings.ownerName")} htmlFor="s-oname">
              <Input
                id="s-oname"
                value={form.ownerName}
                onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
              />
            </Field>
            <Field label={t("settings.phone")} htmlFor="s-phone">
              <Input
                id="s-phone"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </Field>
            <Field label={t("settings.email")} htmlFor="s-email">
              <Input
                id="s-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </Field>
            <div className="sm:col-span-2">
              <Field label={t("settings.address")} htmlFor="s-addr">
                <Input
                  id="s-addr"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </Field>
            </div>
            <Field label={t("settings.city")} htmlFor="s-city">
              <Input
                id="s-city"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              />
            </Field>
            <Field label={t("settings.state")} htmlFor="s-state">
              <Input
                id="s-state"
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
              />
            </Field>
          </div>
        </Card>

        <Card>
          <CardTitle>{t("settings.preferences")}</CardTitle>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label={t("settings.ticketPrefix")} htmlFor="s-prefix">
              <Input
                id="s-prefix"
                value={form.ticketPrefix}
                onChange={(e) => setForm({ ...form, ticketPrefix: e.target.value.toUpperCase() })}
              />
            </Field>
            <Field label={t("settings.defaultWorkflow")} htmlFor="s-defwf">
              <Select
                id="s-defwf"
                value={form.defaultWorkflow}
                onChange={(e) =>
                  setForm({
                    ...form,
                    defaultWorkflow: e.target.value as (typeof TEMPLATE_IDS)[number],
                    template: e.target.value as (typeof TEMPLATE_IDS)[number],
                  })
                }
              >
                {TEMPLATE_IDS.map((tpl) => (
                  <option key={tpl} value={tpl}>{tpl}</option>
                ))}
              </Select>
            </Field>
            <Field label={t("settings.defaultLang")} htmlFor="s-lang">
              <Select
                id="s-lang"
                value={form.language}
                onChange={(e) => setForm({ ...form, language: e.target.value as (typeof LANGUAGES)[number] })}
              >
                {LANGUAGES.map((l) => (
                  <option key={l} value={l}>{l.toUpperCase()}</option>
                ))}
              </Select>
            </Field>
          </div>

          <div className="mt-4 flex items-center gap-3">
            <Button type="submit" disabled={pending}>{pending ? t("common.saving") : t("common.save")}</Button>
            <FormMessage error={saveError} success={saveStatus} />
          </div>
        </Card>
      </form>

      {/* Multi-Business Category, Branches & Module Control */}
      <Card id="business-architecture">
        <CardTitle>Business Category, Branches &amp; Feature Modules</CardTitle>
        <p className="mb-4 text-xs text-[#6E6C65]">
          Switch your active business vertical non-destructively, toggle individual domain modules, or add physical branch locations.
        </p>

        <FormMessage error={archMsg.error} success={archMsg.success} />

        <div className="mt-3 grid gap-6 lg:grid-cols-2">
          {/* Business Category (Locked — Explicit Controlled Owner Action) */}
          <div className="rounded-lg border border-[#E6E4DD] bg-[#FAF8F5] p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#1B4332]">
              Active Business Type
            </p>
            <div className="mt-2.5 rounded-md border border-[#E6E4DD] bg-white px-3 py-2.5">
              <p className="text-sm font-semibold text-[#141413]">
                {BUSINESS_CATEGORY_LABELS[businessCategory]}
              </p>
              {businessSubtype && (
                <p className="mt-0.5 text-xs text-[#6E6C65]">{businessSubtype}</p>
              )}
            </div>
            <p className="mt-2 text-xs text-[#6E6C65]">
              Your dashboard, sidebar navigation, quick actions, and modules are locked to this industry so staff only see relevant tools.
            </p>

            {isOwner ? (
              <div className="mt-3 border-t border-[#E6E4DD] pt-3">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setShowCategoryChange((v) => !v);
                    setConfirmCategoryChange(false);
                  }}
                >
                  {showCategoryChange
                    ? "Cancel Industry Change"
                    : "Change Business Type (Owner Only)"}
                </Button>

                {showCategoryChange && (
                  <div className="mt-3 space-y-3 rounded-md border border-amber-200 bg-amber-50/70 p-3">
                    <p className="text-xs font-medium text-amber-900">
                      Controlled Owner Action: changing your business type reconfigures workspace navigation and enabled modules. Historical business records are preserved.
                    </p>
                    <Field label="New Business Category" htmlFor="set-cat">
                      <Select
                        id="set-cat"
                        value={catState}
                        onChange={(e) => {
                          const next = e.target.value as BusinessCategory;
                          setCatState(next);
                          setSubState(BUSINESS_SUBTYPES[next][0] ?? "");
                        }}
                      >
                        {BUSINESS_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {BUSINESS_CATEGORY_LABELS[c]}
                          </option>
                        ))}
                      </Select>
                    </Field>
                    <Field label="Industry Specialization / Subtype" htmlFor="set-sub">
                      <Select
                        id="set-sub"
                        value={subState}
                        onChange={(e) => setSubState(e.target.value)}
                      >
                        {BUSINESS_SUBTYPES[catState].map((sub) => (
                          <option key={sub} value={sub}>
                            {sub}
                          </option>
                        ))}
                      </Select>
                    </Field>
                    <label className="flex cursor-pointer items-start gap-2 text-xs text-[#141413]">
                      <input
                        type="checkbox"
                        checked={confirmCategoryChange}
                        onChange={(e) => setConfirmCategoryChange(e.target.checked)}
                        className="mt-0.5 h-4 w-4 accent-[#1B4332]"
                      />
                      <span>
                        I confirm I want to change this organization&apos;s business type to{" "}
                        <b>{BUSINESS_CATEGORY_LABELS[catState]}</b>.
                      </span>
                    </label>
                    <Button
                      type="button"
                      disabled={pending || !confirmCategoryChange}
                      onClick={() =>
                        start(async () => {
                          setArchMsg({});
                          const res = await switchBusinessCategoryAction({
                            businessCategory: catState,
                            businessSubtype: subState,
                          });
                          if (!res.ok) {
                            setArchMsg({ error: res.error });
                            return;
                          }
                          setShowCategoryChange(false);
                          setConfirmCategoryChange(false);
                          setArchMsg({
                            success: `Business category updated to ${BUSINESS_CATEGORY_LABELS[catState]}. Historical data is preserved.`,
                          });
                          router.refresh();
                        })
                      }
                    >
                      Confirm Business Type Change
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <p className="mt-3 text-xs text-[#6E6C65]">
                Only the organization Owner can change the business category.
              </p>
            )}
          </div>

          {/* Multi-Branch Management */}
          <div className="rounded-lg border border-[#E6E4DD] bg-[#FAF8F5] p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#1B4332]">
              Branch Locations ({branches.length})
            </p>
            {branches.length > 0 && (
              <ul className="mt-2.5 space-y-1.5 text-xs">
                {branches.map((b) => (
                  <li
                    key={b.id}
                    className="flex items-center justify-between rounded border border-[#E6E4DD] bg-white px-2.5 py-1.5"
                  >
                    <span>
                      <strong className="font-mono text-[#1B4332]">{b.code}</strong> · {b.name}
                      {b.city ? ` (${b.city})` : ""}
                    </span>
                    <Badge tone={b.isMain ? "green" : "gray"}>
                      {b.isMain ? "Main Branch" : "Branch"}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-3 grid grid-cols-3 gap-2">
              <Field label="Code" htmlFor="br-code">
                <Input
                  id="br-code"
                  value={branchCode}
                  onChange={(e) => setBranchCode(e.target.value.toUpperCase())}
                  placeholder="BR-02"
                />
              </Field>
              <Field label="Branch Name" htmlFor="br-name">
                <Input
                  id="br-name"
                  value={branchName}
                  onChange={(e) => setBranchName(e.target.value)}
                  placeholder="Kothrud Branch"
                />
              </Field>
              <Field label="City" htmlFor="br-city">
                <Input
                  id="br-city"
                  value={branchCity}
                  onChange={(e) => setBranchCity(e.target.value)}
                  placeholder="Pune"
                />
              </Field>
            </div>
            <Button
              type="button"
              variant="secondary"
              className="mt-3"
              disabled={pending || !branchCode || !branchName}
              onClick={() =>
                start(async () => {
                  setArchMsg({});
                  const res = await createBranchAction({
                    code: branchCode,
                    name: branchName,
                    city: branchCity,
                    isMain: false,
                  });
                  if (!res.ok) {
                    setArchMsg({ error: res.error });
                    return;
                  }
                  setBranchCode("");
                  setBranchName("");
                  setArchMsg({ success: "New branch location added." });
                  router.refresh();
                })
              }
            >
              + Add Branch Location
            </Button>
          </div>
        </div>

        {/* Configurable Feature Modules (Scoped Strictly to Active Business Category) */}
        <div className="mt-5 border-t border-[#E6E4DD] pt-4">
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#6E6C65]">
            Enabled Modules for {BUSINESS_CATEGORY_LABELS[businessCategory]} (Click to Toggle)
          </p>
          <div className="flex flex-wrap gap-2">
            {DEFAULT_CATEGORY_MODULES[businessCategory].map((key) => {
              const found = modules.find((m) => m.moduleKey === key);
              const enabled = found?.enabled ?? false;
              return (
                <button
                  key={key}
                  type="button"
                  disabled={pending}
                  onClick={() =>
                    start(async () => {
                      setArchMsg({});
                      const res = await toggleModuleAction({
                        moduleKey: key,
                        enabled: !enabled,
                      });
                      if (!res.ok) {
                        setArchMsg({ error: res.error });
                        return;
                      }
                      router.refresh();
                    })
                  }
                  className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                    enabled
                      ? "bg-[#1B4332] text-white shadow-2xs"
                      : "border border-[#E6E4DD] bg-[#FAF8F5] text-[#6E6C65] hover:border-[#1B4332]/40 hover:bg-white"
                  }`}
                >
                  {enabled ? "✓ " : "+ "}
                  {key.replace(/_/g, " ").toUpperCase()}
                </button>
              );
            })}
          </div>
        </div>
      </Card>

      {aiMonitoring && <AiGovernanceSettingsPanel {...aiMonitoring} />}

      {integrationStatus && (
        <Card id="integrations">
          <CardTitle>Connected Services</CardTitle>
          <p className="mb-4 text-xs text-[#6E6C65]">
            Manage connected services for your workspace. All credentials and account tokens are protected securely on our servers.
          </p>

          <div className="grid gap-4 md:grid-cols-2">
            {/* BizFlow AI Assistant Card */}
            <div className="rounded-md border border-[#E6E4DD] bg-[#FAF8F5] p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[#141413]">
                  BizFlow AI Assistant
                </span>
                <Badge tone={integrationStatus.gemini.connected ? "green" : "amber"}>
                  {integrationStatus.gemini.connected ? "Available" : "Temporarily Unavailable"}
                </Badge>
              </div>
              <p className="mt-1.5 text-xs text-[#6E6C65]">
                Helps extract work-order details from English, Hindi, and Marathi messages, voice notes, photos, and documents, and powers your workspace assistant.
              </p>
              <div className="mt-3 space-y-1 text-xs text-[#3D3C38]">
                {integrationStatus.gemini.connected ? (
                  <p className="text-[#15803D]">
                    <b>Status:</b> Active and ready across your workspace.
                  </p>
                ) : (
                  <p className="text-[#B45309]">
                    Our AI Assistant is temporarily unavailable. Please try again later or continue manually.
                  </p>
                )}
              </div>
            </div>

            {/* WhatsApp Business Card (Coming Soon for Self-Service Multi-Tenant) */}
            <div className="rounded-md border border-[#E6E4DD] bg-[#FAF8F5] p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[#141413]">
                  WhatsApp Business Messaging
                </span>
                <Badge tone={integrationStatus.whatsapp.connected ? "green" : "amber"}>
                  {integrationStatus.whatsapp.connected ? "Connected" : "Coming Soon"}
                </Badge>
              </div>
              <p className="mt-1.5 text-xs text-[#6E6C65]">
                Connect your business&apos;s own WhatsApp Business number to receive customer enquiries and send approved updates directly from BizFlow.
              </p>
              <div className="mt-3 space-y-2 text-xs text-[#3D3C38]">
                {integrationStatus.whatsapp.connected ? (
                  <p className="text-[#15803D]">
                    <b>Status:</b> Connected for your workspace.
                  </p>
                ) : (
                  <>
                    <p className="text-[#6E6C65]">
                      This feature is coming soon. We&apos;re working to make it available in a future update.
                    </p>
                    <Button type="button" variant="secondary" disabled>
                      Connect WhatsApp Business (Coming Soon)
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        </Card>
      )}

      <Card>
        <CardTitle>{t("settings.dataManagement")}</CardTitle>
        <div className="space-y-4">
          <div>
            <p className="text-sm font-medium text-slate-900">{t("settings.exportData")}</p>
            <p className="text-xs text-slate-500">{t("settings.exportNote")}</p>
            <Button variant="secondary" className="mt-2" onClick={handleExport} disabled={pending}>
              {t("settings.exportData")}
            </Button>
          </div>

          <div className="border-t border-slate-200 pt-4">
            <p className="text-sm font-semibold text-red-700">{t("settings.resetData")}</p>
            <p className="mt-1 text-xs text-slate-600">{t("settings.resetWarning")}</p>
            <div className="mt-3 max-w-md space-y-2">
              <label htmlFor="reset-input" className="block text-xs font-medium text-slate-700">
                {t("settings.resetPrompt")}
              </label>
              <Input
                id="reset-input"
                value={resetPrompt}
                onChange={(e) => setResetPrompt(e.target.value)}
                placeholder="RESET DEMO DATA"
              />
              <FormMessage error={resetError} success={resetStatus} />
              <Button
                variant="danger"
                onClick={handleReset}
                disabled={pending || resetPrompt !== "RESET DEMO DATA"}
              >
                {t("settings.resetBtn")}
              </Button>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
