import { getContext } from "@/server/context";
import { staffService } from "@/server/services/staff-settings.service";
import { invitationService } from "@/server/services/invitation.service";
import { getServerI18n } from "@/i18n/server";
import { formatDate } from "@/lib/format";
import { Badge, EmptyState, PageHeader, Table, Td, Th } from "@/components/ui/card";
import { StaffHeaderAction, StaffRowActions } from "@/features/staff/staff-form";
import { TeamAccessClient } from "@/features/staff/team-access-client";

export default async function StaffPage() {
  const ctx = await getContext();
  const [members, teamAccess, { t }] = await Promise.all([
    staffService.list(ctx),
    invitationService.listWorkspaceTeam(ctx),
    getServerI18n(),
  ]);

  return (
    <>
      <PageHeader
        title={t("staff.title")}
        subtitle={t("staff.subtitle")}
        actions={<StaffHeaderAction />}
      />

      {members.length === 0 ? (
        <EmptyState>{t("common.noData")}</EmptyState>
      ) : (
        <Table>
          <thead>
            <tr>
              <Th>{t("staff.name")}</Th>
              <Th>{t("staff.role")}</Th>
              <Th>{t("staff.phone")}</Th>
              <Th>{t("staff.joining")}</Th>
              <Th>{t("staff.assignedActive")}</Th>
              <Th>{t("staff.assignedTotal")}</Th>
              <Th>{t("staff.active")}</Th>
              <Th>{t("common.actions")}</Th>
            </tr>
          </thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.id} className="hover:bg-slate-50">
                <Td><span className="font-medium text-slate-900">{m.name}</span></Td>
                <Td><Badge tone="blue">{t(`staff.role.${m.role}`)}</Badge></Td>
                <Td>{m.phone || "—"}</Td>
                <Td>{formatDate(m.joiningDate)}</Td>
                <Td><b>{m.assignedActive}</b></Td>
                <Td>{m.assignedTotal}</Td>
                <Td>
                  {m.active ? (
                    <Badge tone="green">{t("staff.activeYes")}</Badge>
                  ) : (
                    <Badge tone="gray">{t("staff.activeNo")}</Badge>
                  )}
                </Td>
                <Td>
                  <StaffRowActions member={{ id: m.id, name: m.name, phone: m.phone, role: m.role, active: m.active }} />
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}

      <TeamAccessClient
        organizationId={ctx.organizationId}
        currentUserId={ctx.userId}
        members={teamAccess.members.map((m) => ({
          ...m,
          createdAt: m.createdAt.toISOString(),
        }))}
        branches={teamAccess.branches.map((b) => ({
          id: b.id,
          code: b.code,
          name: b.name,
        }))}
        invitations={teamAccess.invitations}
      />
    </>
  );
}
