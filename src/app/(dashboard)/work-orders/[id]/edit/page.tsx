import { notFound } from "next/navigation";
import { getContext } from "@/server/context";
import { db } from "@/server/db/client";
import { workOrderService } from "@/server/services/work-order.service";
import { getServerI18n } from "@/i18n/server";
import { toDateInput } from "@/lib/format";
import { paiseToRupees } from "@/domain/calculations/money";
import { PageHeader, Card } from "@/components/ui/card";
import { WorkOrderForm } from "@/features/work-orders/work-order-form";
import type { Language, Priority, TemplateId, WorkMode } from "@/domain/models/constants";

export default async function EditWorkOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await getContext();
  const [w, techs, { t }] = await Promise.all([
    workOrderService.get(ctx, id),
    db.staffMember.findMany({ where: { organizationId: ctx.organizationId, active: true, role: { in: ["TECHNICIAN", "MANAGER"] } }, orderBy: { name: "asc" } }),
    getServerI18n(),
  ]);
  if (!w) notFound();
  return (
    <>
      <PageHeader title={`${t("common.edit")} ${w.ticketNumber}`} />
      <Card>
        <WorkOrderForm
          mode="edit"
          workOrderId={w.id}
          customers={[]}
          technicians={techs.map((s) => ({ id: s.id, label: s.name }))}
          defaults={{
            template: w.template as TemplateId, workMode: w.workMode as WorkMode, customerId: w.customerId, technicianId: w.technicianId ?? "",
            title: w.title, reportedIssue: w.reportedIssue, diagnosis: w.diagnosis, workPerformed: w.workPerformed, partsUsed: w.partsUsed,
            priority: w.priority as Priority, agreedAmount: paiseToRupees(w.agreedAmountPaise), scheduledAt: toDateInput(w.scheduledAt),
            expectedCompletionAt: toDateInput(w.expectedCompletionAt), language: w.language as Language,
          }}
        />
      </Card>
    </>
  );
}
