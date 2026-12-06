import { getContext } from "@/server/context";
import { subscriptionService } from "@/server/services/subscription.service";
import { PageHeader } from "@/components/ui/card";
import { BillingClient } from "@/features/billing/billing-client";

export const dynamic = "force-dynamic";

export default async function BillingPage() {
  const ctx = await getContext();
  const data = await subscriptionService.getWorkspaceSubscription(ctx);

  return (
    <>
      <PageHeader
        title="Subscription, Entitlements & Billing"
        subtitle={`Manage plan tiers, resource quotas, trial periods, and Razorpay billing for ${data.organization.name}`}
      />
      <BillingClient data={data} />
    </>
  );
}
