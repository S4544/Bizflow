import { getContext } from "@/server/context";
import { db } from "@/server/db/client";
import { getServerI18n } from "@/i18n/server";
import { settingsService } from "@/server/services/staff-settings.service";
import { getTemplate } from "@/templates";
import { PageHeader, Card } from "@/components/ui/card";
import { WorkOrderForm } from "@/features/work-orders/work-order-form";
import type { TemplateId } from "@/domain/models/constants";

export default async function NewWorkOrderPage({ searchParams }: { searchParams: Promise<{ customerId?: string }> }) {
  const { customerId } = await searchParams;
  const ctx = await getContext();
  const [org, customers, techs, { t }] = await Promise.all([
    settingsService.get(ctx),
    db.customer.findMany({ where: { organizationId: ctx.organizationId }, orderBy: { fullName: "asc" } }),
    db.staffMember.findMany({ where: { organizationId: ctx.organizationId, active: true, role: { in: ["TECHNICIAN", "MANAGER"] } }, orderBy: { name: "asc" } }),
    getServerI18n(),
  ]);
  const tpl = getTemplate(org.template ?? org.profile?.defaultWorkflow);
  return (
    <>
      <PageHeader title={t("wo.new")} />
      <Card>
        <WorkOrderForm
          mode="create"
          customers={customers.map((c) => ({ id: c.id, label: `${c.fullName} (${c.phone})` }))}
          technicians={techs.map((s) => ({ id: s.id, label: s.name }))}
          defaults={{ template: tpl.id as TemplateId, workMode: tpl.defaultWorkMode, customerId: customerId ?? "", technicianId: "", title: "", reportedIssue: "", priority: "NORMAL", agreedAmount: "0", scheduledAt: "", expectedCompletionAt: "", assetKind: tpl.defaultAssetKind as "PHONE", assetBrand: "", assetModel: "", assetSerial: "", siteAddress: "", language: "en", ticketNumber: "" }}
        />
      </Card>
    </>
  );
}
