import { getContext, getUserOrganizations } from "@/server/context";
import { logoutAction } from "@/server/actions/auth";
import { ROLE_PERMISSIONS } from "@/server/auth/permissions";
import { Badge, Card, CardTitle, PageHeader } from "@/components/ui/card";
import { Button, LinkButton } from "@/components/ui/button";

export default async function ProfilePage() {
  const [ctx, organizations] = await Promise.all([getContext(), getUserOrganizations()]);
  const activeOrg = organizations.find((o) => o.organizationId === ctx.organizationId);
  const permissions = [...(ROLE_PERMISSIONS[ctx.role] ?? [])];

  return (
    <>
      <PageHeader
        title="Account & Access Profile"
        subtitle="Your authenticated identity, active workspace role, and granted server-side permissions."
        actions={
          <>
            <LinkButton href="/reset-password" variant="secondary">
              Change Password
            </LinkButton>
            <form action={logoutAction}>
              <Button type="submit" variant="secondary">
                Sign Out
              </Button>
            </form>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardTitle>Active Session Identity</CardTitle>
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-[#6E6C65]">Display Name / Actor</dt>
              <dd className="mt-1 font-medium text-[#141413]">{ctx.actor}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-[#6E6C65]">Active Role</dt>
              <dd className="mt-1">
                <Badge tone="blue">{ctx.role}</Badge>
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-[#6E6C65]">Active Workspace</dt>
              <dd className="mt-1 font-medium text-[#141413]">{activeOrg?.name ?? ctx.organizationId}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-[#6E6C65]">User Reference ID</dt>
              <dd className="mt-1 font-mono text-xs text-[#6E6C65]">{ctx.userId ?? "Local Demo Session"}</dd>
            </div>
          </dl>
        </Card>

        <Card>
          <CardTitle action={<LinkButton href="/workspaces" variant="ghost" className="min-h-8 px-2 text-xs">Switch</LinkButton>}>
            Workspace Memberships ({organizations.length})
          </CardTitle>
          <ul className="space-y-2 text-sm">
            {organizations.map((o) => (
              <li key={o.organizationId} className="flex items-center justify-between border-b border-[#F3F1EC] pb-2 last:border-0">
                <span className="truncate font-medium text-[#141413]">{o.name}</span>
                <Badge tone={o.organizationId === ctx.organizationId ? "green" : "gray"}>{o.role}</Badge>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="lg:col-span-3">
          <CardTitle>Granted Role Capabilities ({ctx.role})</CardTitle>
          <div className="flex flex-wrap gap-2">
            {permissions.map((perm) => (
              <Badge key={perm} tone="gray">
                {perm}
              </Badge>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}
