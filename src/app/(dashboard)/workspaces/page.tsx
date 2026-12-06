import { getContext, getUserOrganizations } from "@/server/context";
import { Badge, Card, CardTitle, PageHeader } from "@/components/ui/card";
import { LinkButton } from "@/components/ui/button";
import { WorkspaceSwitcherList } from "@/features/workspaces/workspace-switcher-list";

export default async function WorkspacesPage() {
  const [ctx, organizations] = await Promise.all([getContext(), getUserOrganizations()]);

  return (
    <>
      <PageHeader
        title="Business Workspaces"
        subtitle="Switch between isolated business workspaces or create a new branch workspace."
        actions={<LinkButton href="/onboarding">+ Create New Workspace</LinkButton>}
      />

      <Card>
        <CardTitle action={<Badge tone="green">{organizations.length} workspace(s)</Badge>}>
          Your Authorized Workspaces
        </CardTitle>
        <WorkspaceSwitcherList
          organizations={organizations}
          activeOrganizationId={ctx.organizationId}
        />
      </Card>
    </>
  );
}
