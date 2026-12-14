"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createOrganizationAction } from "@/server/actions/organization";
import { organizationOnboardingSchema } from "@/server/validation/schemas";
import {
  BUSINESS_CATEGORIES,
  BUSINESS_CATEGORY_LABELS,
  BUSINESS_SUBTYPES,
  DEFAULT_CATEGORY_MODULES,
  defaultTemplateForCategory,
  type BusinessCategory,
  type ModuleKey,
} from "@/domain/models/constants";
import { TEMPLATES } from "@/templates";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Field, FormMessage, Input, Select } from "@/components/ui/form";

function resolveInitialCategory(): BusinessCategory {
  if (typeof window !== "undefined") {
    const q = new URLSearchParams(window.location.search).get("category");
    if (q && (BUSINESS_CATEGORIES as readonly string[]).includes(q)) {
      return q as BusinessCategory;
    }
  }
  return "REPAIR";
}

export default function OnboardingPage() {
  const router = useRouter();
  const [businessName, setBusinessName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [branchName, setBranchName] = useState("Main Branch");
  const [businessCategory, setBusinessCategory] = useState<BusinessCategory>(resolveInitialCategory);
  const [businessSubtype, setBusinessSubtype] = useState<string>(
    () => BUSINESS_SUBTYPES[resolveInitialCategory()][0] ?? "",
  );
  const [enabledModules, setEnabledModules] = useState<ModuleKey[]>(() => [
    ...DEFAULT_CATEGORY_MODULES[resolveInitialCategory()],
  ]);
  const [template, setTemplate] = useState<string>(() =>
    defaultTemplateForCategory(resolveInitialCategory()),
  );
  const [ticketPrefix, setTicketPrefix] = useState("BF");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const handleCategoryChange = (cat: BusinessCategory) => {
    setBusinessCategory(cat);
    setBusinessSubtype(BUSINESS_SUBTYPES[cat][0] ?? "");
    setEnabledModules([...DEFAULT_CATEGORY_MODULES[cat]]);
    setTemplate(defaultTemplateForCategory(cat));
  };

  const toggleMod = (mod: ModuleKey) => {
    setEnabledModules((prev) =>
      prev.includes(mod) ? prev.filter((m) => m !== mod) : [...prev, mod],
    );
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      setError(null);
      const parsed = organizationOnboardingSchema.safeParse({
        businessName,
        ownerName,
        phone,
        city,
        branchName,
        businessCategory,
        businessSubtype,
        enabledModules,
        template,
        ticketPrefix,
      });
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message ?? "Please check your workspace details.");
        return;
      }
      const res = await createOrganizationAction(parsed.data);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    });
  };

  return (
    <Card>
      <CardTitle>Set up your business workspace</CardTitle>
      <p className="mb-4 text-sm text-[#6E6C65]">
        Select your business type once during setup. Your dashboard, sidebar navigation, modules, and workflows will be configured exclusively for your industry.
      </p>
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Business trade name" htmlFor="ob-bname">
            <Input
              id="ob-bname"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="e.g. SmartFix Mobile & Laptop Care"
            />
          </Field>
          <Field label="Owner full name" htmlFor="ob-owner">
            <Input
              id="ob-owner"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder="e.g. Rajesh Sharma"
            />
          </Field>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Primary Business Category" htmlFor="ob-cat">
            <Select
              id="ob-cat"
              value={businessCategory}
              onChange={(e) => handleCategoryChange(e.target.value as BusinessCategory)}
            >
              {BUSINESS_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {BUSINESS_CATEGORY_LABELS[cat]}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Business Subtype" htmlFor="ob-sub">
            <Select
              id="ob-sub"
              value={businessSubtype}
              onChange={(e) => setBusinessSubtype(e.target.value)}
            >
              {BUSINESS_SUBTYPES[businessCategory].map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Main Branch Name" htmlFor="ob-branch">
            <Input
              id="ob-branch"
              value={branchName}
              onChange={(e) => setBranchName(e.target.value)}
              placeholder="Main Branch"
            />
          </Field>
          <Field label="Phone (optional)" htmlFor="ob-phone">
            <Input
              id="ob-phone"
              inputMode="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="9822012345"
            />
          </Field>
          <Field label="City (optional)" htmlFor="ob-city">
            <Input
              id="ob-city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Pune"
            />
          </Field>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Default Workflow Template" htmlFor="ob-tpl">
            <Select id="ob-tpl" value={template} onChange={(e) => setTemplate(e.target.value)}>
              {Object.values(TEMPLATES).map((tp) => (
                <option key={tp.id} value={tp.id}>
                  {tp.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Ticket / Invoice Prefix" htmlFor="ob-prefix">
            <Input
              id="ob-prefix"
              value={ticketPrefix}
              onChange={(e) => setTicketPrefix(e.target.value.toUpperCase())}
              maxLength={8}
              placeholder="BF"
            />
          </Field>
        </div>

        <div className="rounded-md border border-[#E6E4DD] bg-[#FAF8F5] p-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6E6C65]">
            Recommended Modules for {BUSINESS_CATEGORY_LABELS[businessCategory]}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {DEFAULT_CATEGORY_MODULES[businessCategory].map((mod) => {
              const active = enabledModules.includes(mod);
              return (
                <button
                  key={mod}
                  type="button"
                  onClick={() => toggleMod(mod)}
                  className={`rounded px-2.5 py-1 text-xs font-medium transition ${
                    active
                      ? "bg-[#1B4332] text-white"
                      : "border border-[#E6E4DD] bg-white text-[#6E6C65]"
                  }`}
                >
                  {active ? "✓ " : ""}
                  {mod.replace(/_/g, " ").toUpperCase()}
                </button>
              );
            })}
          </div>
        </div>

        <FormMessage error={error} />
        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? "Creating workspace..." : "Create workspace & Launch Dashboard"}
        </Button>
      </form>
    </Card>
  );
}
