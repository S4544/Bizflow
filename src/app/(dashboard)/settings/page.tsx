import { getContext } from "@/server/context";
import { settingsService } from "@/server/services/staff-settings.service";
import { organizationService } from "@/server/services/organization.service";
import { intakeService } from "@/server/services/intake.service";
import { aiGovernanceService } from "@/server/ai/governance";
import { hasPermission } from "@/server/auth/permissions";
import { getServerI18n } from "@/i18n/server";
import { PageHeader } from "@/components/ui/card";
import { SettingsClient } from "@/features/settings/settings-client";
import type { BusinessCategory, Language, TemplateId } from "@/domain/models/constants";

export default async function SettingsPage() {
  const ctx = await getContext();
  const [org, branches, modules, aiMonitoring, { t }] = await Promise.all([
    settingsService.get(ctx),
    organizationService.listBranches(ctx),
    organizationService.listModules(ctx),
    aiGovernanceService.getMonitoringSummary(ctx),
    getServerI18n(),
  ]);
  const integrationStatus = intakeService.getIntegrationStatus();
  const canManageAi = hasPermission(ctx.role, "settings:manage");
  const p = org.profile;

  const initial = {
    businessName: p?.businessName ?? org.name,
    ownerName: p?.ownerName ?? "Rajesh Kulkarni",
    phone: p?.phone ?? "",
    email: p?.email ?? "",
    address: p?.address ?? "",
    city: p?.city ?? "",
    state: p?.state ?? "",
    logoUrl: p?.logoUrl ?? "",
    currency: "INR" as const,
    language: (p?.language ?? "en") as Language,
    dateFormat: "DD/MM/YYYY" as const,
    template: (p?.defaultWorkflow ?? org.template) as TemplateId,
    defaultWorkflow: (p?.defaultWorkflow ?? org.template) as TemplateId,
    ticketPrefix: org.ticketPrefix ?? "BF",
  };

  return (
    <>
      <PageHeader title={t("settings.title")} subtitle={t("settings.subtitle")} />
      <SettingsClient
        initial={initial}
        organizationId={ctx.organizationId}
        userRole={ctx.role}
        businessCategory={(org.businessCategory ?? "REPAIR") as BusinessCategory}
        businessSubtype={org.businessSubtype ?? ""}
        branches={branches.map((b) => ({
          id: b.id,
          code: b.code,
          name: b.name,
          city: b.city,
          isMain: b.isMain,
          active: b.active,
        }))}
        modules={modules.map((m) => ({
          id: m.id,
          moduleKey: m.moduleKey,
          enabled: m.enabled,
        }))}
        integrationStatus={integrationStatus}
        aiMonitoring={{
          canManage: canManageAi,
          geminiConnected: integrationStatus.gemini.connected,
          geminiModel: integrationStatus.gemini.model,
          initial: aiMonitoring,
        }}
      />
    </>
  );
}
