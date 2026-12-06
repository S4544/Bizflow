import { getContext } from "@/server/context";
import { db } from "@/server/db/client";
import { intakeService } from "@/server/services/intake.service";
import { getServerI18n } from "@/i18n/server";
import { formatDateTime } from "@/lib/format";
import { PageHeader } from "@/components/ui/card";
import {
  VoiceDeskClient,
  type SerializedIntakeDraft,
} from "@/features/voice-desk/voice-desk-client";
import { VoiceDeskAiTools } from "@/features/ai/ai-panels";

export default async function VoiceDeskPage() {
  const ctx = await getContext();
  const [customers, drafts, { t }] = await Promise.all([
    db.customer.findMany({
      where: { organizationId: ctx.organizationId },
      orderBy: { fullName: "asc" },
    }),
    intakeService.listDrafts(ctx, 25),
    getServerI18n(),
  ]);

  const integrationStatus = intakeService.getIntegrationStatus();

  const serializedDrafts: SerializedIntakeDraft[] = drafts.map((d) => ({
    id: d.id,
    customerId: d.customerId,
    customerLabel: d.customer ? `${d.customer.fullName} (${d.customer.phone})` : null,
    language: d.language,
    transcript: d.transcript,
    parser: d.parser,
    extractedJson: d.extractedJson,
    status: d.status,
    workOrderId: d.workOrderId,
    createdAtFormatted: formatDateTime(d.createdAt),
  }));

  return (
    <>
      <PageHeader title={t("nav.voiceDesk")} subtitle={t("voice.subtitle")} />
      <VoiceDeskAiTools />
      <VoiceDeskClient
        customers={customers.map((c) => ({
          id: c.id,
          label: `${c.fullName} (${c.phone})`,
          fullName: c.fullName,
          phone: c.phone,
        }))}
        initialDrafts={serializedDrafts}
        integrationStatus={integrationStatus}
      />
    </>
  );
}
