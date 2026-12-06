import { getContext } from "@/server/context";
import { partnerService } from "@/server/services/partner.service";
import { PageHeader } from "@/components/ui/card";
import { PartnerManagementClient } from "@/features/partners/partner-client";

export const dynamic = "force-dynamic";

export default async function PartnersPage() {
  const ctx = await getContext();
  const data = await partnerService.getOverview(ctx);

  return (
    <>
      <PageHeader
        title="Partners, Contractors & Co-Owner Ledgers"
        subtitle="Track supplier purchases, contractor commissions, referral payables, and co-owner profit distributions without double-counting operating expenses."
      />
      <PartnerManagementClient data={data} />
    </>
  );
}
