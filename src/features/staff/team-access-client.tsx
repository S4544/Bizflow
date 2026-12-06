"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  createInvitationAction,
  removeMemberAction,
  revokeInvitationAction,
  updateMemberRoleAction,
} from "@/server/actions/organization";
import { STAFF_ROLES, type StaffRole } from "@/domain/models/constants";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardTitle, EmptyState, Table, Td, Th } from "@/components/ui/card";
import { Field, FormMessage, Input, Select } from "@/components/ui/form";

export interface TeamAccessProps {
  organizationId: string;
  currentUserId: string | null;
  members: Array<{
    id: string;
    userRef: string;
    role: StaffRole;
    createdAt: string;
    branches: Array<{ id: string; code: string; name: string }>;
  }>;
  branches: Array<{ id: string; code: string; name: string }>;
  invitations: Array<{
    id: string;
    email: string;
    fullName: string;
    role: StaffRole;
    branchId: string | null;
    inviteCode: string;
    status: string;
    invitedBy: string;
    createdAt: string;
    expiresAt: string;
  }>;
}

export function TeamAccessClient({
  organizationId,
  currentUserId,
  members,
  branches,
  invitations,
}: TeamAccessProps) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ error?: string | null; success?: string | null }>({});

  const [inviteForm, setInviteForm] = useState({
    fullName: "",
    email: "",
    role: "STAFF" as StaffRole,
    branchId: branches[0]?.id ?? "",
    expiresInDays: "7",
  });
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);

  const handleCreateInvite = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      setMsg({});
      setGeneratedLink(null);
      const res = await createInvitationAction(inviteForm);
      if (!res.ok) {
        setMsg({ error: res.error });
        return;
      }
      const sharePath = `/invite?org=${encodeURIComponent(organizationId)}&code=${encodeURIComponent(res.data?.inviteCode ?? "")}`;
      setGeneratedLink(sharePath);
      setMsg({
        success: `Invitation created for ${inviteForm.email}. Share the invitation link below.`,
      });
      setInviteForm({ ...inviteForm, fullName: "", email: "" });
      router.refresh();
    });
  };

  return (
    <div className="mt-8 space-y-6">
      <FormMessage error={msg.error} success={msg.success} />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Invite Staff Member Form */}
        <Card className="lg:col-span-5">
          <CardTitle>Invite Team Member to Workspace</CardTitle>
          <p className="mb-4 text-xs text-[#6E6C65]">
            Generate a time-limited, role-scoped invitation link so managers, receptionists, or technicians can sign in with their own account.
          </p>
          <form onSubmit={handleCreateInvite} className="space-y-3" noValidate>
            <Field label="Staff Full Name" htmlFor="inv-name">
              <Input
                id="inv-name"
                value={inviteForm.fullName}
                onChange={(e) => setInviteForm({ ...inviteForm, fullName: e.target.value })}
                placeholder="Priya Deshmukh"
              />
            </Field>
            <Field label="Work Email Address" htmlFor="inv-email">
              <Input
                id="inv-email"
                type="email"
                value={inviteForm.email}
                onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
                placeholder="priya@business.in"
              />
            </Field>
            <div className="grid grid-cols-2 gap-2.5">
              <Field label="Assigned Role" htmlFor="inv-role">
                <Select
                  id="inv-role"
                  value={inviteForm.role}
                  onChange={(e) => setInviteForm({ ...inviteForm, role: e.target.value as StaffRole })}
                >
                  {STAFF_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Primary Branch" htmlFor="inv-branch">
                <Select
                  id="inv-branch"
                  value={inviteForm.branchId}
                  onChange={(e) => setInviteForm({ ...inviteForm, branchId: e.target.value })}
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.code} · {b.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <Button type="submit" disabled={pending}>
              {pending ? "Generating Invite..." : "+ Generate Workspace Invite Link"}
            </Button>
          </form>

          {generatedLink && (
            <div className="mt-4 rounded-lg border border-[#1B4332]/30 bg-[#E8F0EC] p-3 text-xs">
              <p className="font-bold text-[#1B4332]">Shareable Invitation Link (Expires in 7 days):</p>
              <code className="mt-1 block break-all rounded bg-white p-2 font-mono text-[11px] text-[#141413]">
                {generatedLink}
              </code>
            </div>
          )}
        </Card>

        {/* Active & Historical Invitations */}
        <Card className="lg:col-span-7">
          <CardTitle>Workspace Invitations ({invitations.length})</CardTitle>
          {invitations.length === 0 ? (
            <EmptyState>No pending or past invitations in this workspace.</EmptyState>
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Invitee</Th>
                  <Th>Role</Th>
                  <Th>Status</Th>
                  <Th>Invite Link / Code</Th>
                  <Th>Actions</Th>
                </tr>
              </thead>
              <tbody>
                {invitations.map((inv) => (
                  <tr key={inv.id}>
                    <Td>
                      <p className="font-medium text-[#141413]">{inv.fullName}</p>
                      <p className="text-xs text-[#6E6C65]">{inv.email}</p>
                    </Td>
                    <Td>
                      <Badge tone="blue">{inv.role}</Badge>
                    </Td>
                    <Td>
                      <Badge
                        tone={
                          inv.status === "ACCEPTED"
                            ? "green"
                            : inv.status === "PENDING"
                              ? "amber"
                              : "gray"
                        }
                      >
                        {inv.status}
                      </Badge>
                    </Td>
                    <Td>
                      {inv.status === "PENDING" ? (
                        <code className="rounded bg-[#FAF8F5] px-1.5 py-0.5 font-mono text-[11px] text-[#1B4332]">
                          /invite?org={organizationId}&amp;code={inv.inviteCode}
                        </code>
                      ) : (
                        <span className="text-xs text-[#6E6C65]">
                          Exp: {inv.expiresAt.slice(0, 10)}
                        </span>
                      )}
                    </Td>
                    <Td>
                      {inv.status === "PENDING" && (
                        <Button
                          variant="secondary"
                          className="min-h-7 px-2.5 text-xs"
                          disabled={pending}
                          onClick={() =>
                            start(async () => {
                              setMsg({});
                              const res = await revokeInvitationAction(inv.id);
                              if (!res.ok) setMsg({ error: res.error });
                              else {
                                setMsg({ success: `Revoked invitation for ${inv.email}.` });
                                router.refresh();
                              }
                            })
                          }
                        >
                          Revoke
                        </Button>
                      )}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>
      </div>

      {/* Authenticated Organization Members */}
      <Card>
        <CardTitle>Authenticated Workspace Members ({members.length})</CardTitle>
        <p className="mb-3 text-xs text-[#6E6C65]">
          Users with direct login access to this organization workspace and their assigned RBAC role and branch grants.
        </p>
        {members.length === 0 ? (
          <EmptyState>No authenticated members linked yet.</EmptyState>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>User Reference</Th>
                <Th>RBAC Role</Th>
                <Th>Authorized Branches</Th>
                <Th>Joined</Th>
                <Th>Manage Access</Th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => {
                const isSelf = currentUserId === m.userRef;
                return (
                  <tr key={m.id}>
                    <Td>
                      <span className="font-mono text-xs font-semibold text-[#141413]">
                        {m.userRef}
                      </span>
                      {isSelf && (
                        <span className="ml-2 rounded bg-[#E8F0EC] px-1.5 py-0.5 text-[10px] font-bold text-[#1B4332]">
                          YOU
                        </span>
                      )}
                    </Td>
                    <Td>
                      <select
                        aria-label={`Role for ${m.userRef}`}
                        value={m.role}
                        disabled={pending}
                        onChange={(e) =>
                          start(async () => {
                            setMsg({});
                            const res = await updateMemberRoleAction(m.id, e.target.value);
                            if (!res.ok) setMsg({ error: res.error });
                            else {
                              setMsg({ success: "Member role updated." });
                              router.refresh();
                            }
                          })
                        }
                        className="rounded border border-[#CFCBC0] bg-white px-2 py-1 text-xs font-semibold text-[#141413]"
                      >
                        {STAFF_ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </Td>
                    <Td>
                      {m.branches.length === 0 ? (
                        <span className="text-xs text-[#6E6C65]">All / Main Branch</span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {m.branches.map((b) => (
                            <Badge key={b.id} tone="gray">
                              {b.code} · {b.name}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </Td>
                    <Td>{m.createdAt.slice(0, 10)}</Td>
                    <Td>
                      {!isSelf && (
                        <Button
                          variant="secondary"
                          className="min-h-7 px-2.5 text-xs text-[#991B1B]"
                          disabled={pending}
                          onClick={() =>
                            start(async () => {
                              setMsg({});
                              const res = await removeMemberAction(m.id);
                              if (!res.ok) setMsg({ error: res.error });
                              else {
                                setMsg({ success: "Member removed from workspace." });
                                router.refresh();
                              }
                            })
                          }
                        >
                          Remove Member
                        </Button>
                      )}
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}
