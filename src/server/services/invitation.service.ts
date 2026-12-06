import "server-only";
import { randomBytes, createHash } from "node:crypto";
import { z } from "zod";
import { db } from "../db/client";
import { AppError } from "@/lib/errors";
import { STAFF_ROLES, type StaffRole } from "@/domain/models/constants";
import { assertPermission, normalizeStaffRole } from "../auth/permissions";
import { appendAudit } from "../repositories/events.repository";
import { entityIdSchema } from "../validation/schemas";
import type { RequestContext } from "../context";

export const TEAM_INVITATIONS_MODULE_KEY = "team_invitations";
const DEFAULT_INVITE_EXPIRY_DAYS = 7;

export type InvitationStatus = "PENDING" | "ACCEPTED" | "REVOKED" | "EXPIRED";

export interface StoredWorkspaceInvitation {
  id: string;
  organizationId: string;
  email: string;
  fullName: string;
  role: StaffRole;
  branchId: string | null;
  tokenHash: string;
  inviteCode: string;
  status: InvitationStatus;
  invitedBy: string;
  createdAt: string;
  expiresAt: string;
  acceptedAt: string | null;
  acceptedByUserRef: string | null;
}

const createInvitationSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(140),
  fullName: z.string().trim().min(2, "Enter the staff member's name.").max(100),
  role: z.enum(STAFF_ROLES).default("STAFF"),
  branchId: z.string().trim().optional().transform((v) => v || null),
  expiresInDays: z.coerce.number().int().min(1).max(30).default(DEFAULT_INVITE_EXPIRY_DAYS),
});

const acceptInvitationSchema = z.object({
  organizationId: entityIdSchema,
  inviteCode: z.string().trim().min(8, "Invalid invitation token.").max(128),
});

function hashToken(rawToken: string): string {
  return createHash("sha256").update(rawToken.trim()).digest("hex");
}

function parseInvitationList(configJson: string | undefined, now = new Date()): StoredWorkspaceInvitation[] {
  if (!configJson) return [];
  try {
    const parsed = JSON.parse(configJson) as { invitations?: StoredWorkspaceInvitation[] };
    const list = Array.isArray(parsed.invitations) ? parsed.invitations : [];
    return list.map((inv) => {
      if (inv.status === "PENDING" && new Date(inv.expiresAt).getTime() < now.getTime()) {
        return { ...inv, status: "EXPIRED" as const };
      }
      return inv;
    });
  } catch {
    return [];
  }
}

async function loadInvitations(organizationId: string, now = new Date()): Promise<StoredWorkspaceInvitation[]> {
  const mod = await db.organizationModule.findUnique({
    where: {
      organizationId_moduleKey: {
        organizationId,
        moduleKey: TEAM_INVITATIONS_MODULE_KEY,
      },
    },
  });
  return parseInvitationList(mod?.configJson, now);
}

async function saveInvitations(organizationId: string, invitations: StoredWorkspaceInvitation[]): Promise<void> {
  const payload = JSON.stringify({ invitations });
  await db.organizationModule.upsert({
    where: {
      organizationId_moduleKey: {
        organizationId,
        moduleKey: TEAM_INVITATIONS_MODULE_KEY,
      },
    },
    update: { configJson: payload, enabled: true },
    create: {
      organizationId,
      moduleKey: TEAM_INVITATIONS_MODULE_KEY,
      enabled: true,
      configJson: payload,
    },
  });
}

export const invitationService = {
  async listWorkspaceTeam(ctx: RequestContext, now = new Date()) {
    assertPermission(ctx, "staff:manage");
    const [members, branches, invitations] = await Promise.all([
      db.organizationMember.findMany({
        where: { organizationId: ctx.organizationId },
        include: { branchAccess: { include: { branch: true } } },
        orderBy: { createdAt: "asc" },
      }),
      db.branch.findMany({
        where: { organizationId: ctx.organizationId, active: true },
        orderBy: [{ isMain: "desc" }, { name: "asc" }],
      }),
      loadInvitations(ctx.organizationId, now),
    ]);

    return {
      members: members.map((m) => ({
        id: m.id,
        userRef: m.userRef,
        role: normalizeStaffRole(m.role),
        createdAt: m.createdAt,
        branches: m.branchAccess.map((ba) => ({
          id: ba.branch.id,
          code: ba.branch.code,
          name: ba.branch.name,
        })),
      })),
      branches,
      invitations,
    };
  },

  async createInvitation(ctx: RequestContext, raw: unknown, now = new Date()) {
    assertPermission(ctx, "staff:manage");
    const input = createInvitationSchema.parse(raw);
    const email = input.email.toLowerCase();

    if (input.branchId) {
      const branch = await db.branch.findFirst({
        where: { id: input.branchId, organizationId: ctx.organizationId },
      });
      if (!branch) throw new AppError("Selected branch does not exist in this workspace.", "NOT_FOUND");
    }

    const existing = await loadInvitations(ctx.organizationId, now);
    const dupPending = existing.find(
      (i) => i.email.toLowerCase() === email && i.status === "PENDING",
    );
    if (dupPending) {
      throw new AppError(`An active invitation is already pending for ${email}.`, "CONFLICT");
    }

    const rawCode = `bfinv_${randomBytes(12).toString("hex")}`;
    const expiresAt = new Date(now.getTime() + input.expiresInDays * 86_400_000);
    const created: StoredWorkspaceInvitation = {
      id: `inv_${randomBytes(8).toString("hex")}`,
      organizationId: ctx.organizationId,
      email,
      fullName: input.fullName,
      role: input.role,
      branchId: input.branchId,
      tokenHash: hashToken(rawCode),
      inviteCode: rawCode,
      status: "PENDING",
      invitedBy: ctx.actor,
      createdAt: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
      acceptedAt: null,
      acceptedByUserRef: null,
    };

    const updated = [created, ...existing];
    await saveInvitations(ctx.organizationId, updated);

    await appendAudit(db, {
      organizationId: ctx.organizationId,
      action: "STAFF_INVITATION_CREATED",
      entityType: "OrganizationModule",
      entityId: created.id,
      actor: ctx.actor,
      detail: `${created.fullName} <${created.email}> (${created.role}) expires ${expiresAt.toISOString().slice(0, 10)}`,
    });

    return created;
  },

  async revokeInvitation(ctx: RequestContext, invitationId: string, now = new Date()) {
    assertPermission(ctx, "staff:manage");
    const existing = await loadInvitations(ctx.organizationId, now);
    const target = existing.find((i) => i.id === invitationId);
    if (!target) throw new AppError("Invitation not found.", "NOT_FOUND");
    if (target.status !== "PENDING") {
      throw new AppError(`Cannot revoke an invitation with status ${target.status}.`, "CONFLICT");
    }

    const updated = existing.map((i) =>
      i.id === invitationId ? { ...i, status: "REVOKED" as const } : i,
    );
    await saveInvitations(ctx.organizationId, updated);

    await appendAudit(db, {
      organizationId: ctx.organizationId,
      action: "STAFF_INVITATION_REVOKED",
      entityType: "OrganizationModule",
      entityId: invitationId,
      actor: ctx.actor,
      detail: `${target.email} (${target.role})`,
    });

    return updated.find((i) => i.id === invitationId)!;
  },

  /**
   * Accepts a valid, non-expired invitation token for an authenticated user (`userId`),
   * binding them to the target organization as an `OrganizationMember`, granting `BranchAccess`,
   * and creating an active `StaffMember` record inside an atomic PostgreSQL transaction.
   */
  async acceptInvitation(
    userId: string,
    actorName: string,
    raw: unknown,
    now = new Date(),
  ) {
    if (!userId) throw new AppError("Authentication required to accept an invitation.", "UNAUTHORIZED");
    const input = acceptInvitationSchema.parse(raw);
    const incomingHash = hashToken(input.inviteCode);

    const invitations = await loadInvitations(input.organizationId, now);
    const match = invitations.find((i) => i.tokenHash === incomingHash);
    if (!match) {
      throw new AppError("Invalid or unknown workspace invitation token.", "NOT_FOUND");
    }
    if (match.status === "REVOKED") {
      throw new AppError("This workspace invitation has been revoked by the administrator.", "FORBIDDEN");
    }
    if (match.status === "ACCEPTED") {
      throw new AppError("This workspace invitation has already been accepted.", "CONFLICT");
    }
    if (match.status === "EXPIRED" || new Date(match.expiresAt).getTime() < now.getTime()) {
      throw new AppError("This workspace invitation has expired. Ask the workspace owner for a new link.", "FORBIDDEN");
    }

    const result = await db.$transaction(async (tx) => {
      const existingMember = await tx.organizationMember.findUnique({
        where: {
          organizationId_userRef: {
            organizationId: input.organizationId,
            userRef: userId,
          },
        },
      });
      if (existingMember) {
        throw new AppError("You are already a member of this workspace.", "CONFLICT");
      }

      const member = await tx.organizationMember.create({
        data: {
          organizationId: input.organizationId,
          userRef: userId,
          role: match.role,
        },
      });

      const targetBranch =
        (match.branchId
          ? await tx.branch.findFirst({
              where: { id: match.branchId, organizationId: input.organizationId },
            })
          : null) ??
        (await tx.branch.findFirst({
          where: { organizationId: input.organizationId, isMain: true },
        }));

      if (targetBranch) {
        await tx.branchAccess.create({
          data: {
            organizationId: input.organizationId,
            memberId: member.id,
            branchId: targetBranch.id,
          },
        });
      }

      const staff = await tx.staffMember.create({
        data: {
          organizationId: input.organizationId,
          name: match.fullName || actorName,
          role: match.role,
          active: true,
        },
      });

      await appendAudit(tx, {
        organizationId: input.organizationId,
        action: "STAFF_INVITATION_ACCEPTED",
        entityType: "OrganizationMember",
        entityId: member.id,
        actor: actorName,
        detail: `${match.fullName} <${match.email}> joined as ${match.role}`,
      });

      return { member, staff };
    });

    const updatedInvitations = invitations.map((i) =>
      i.id === match.id
        ? {
            ...i,
            status: "ACCEPTED" as const,
            acceptedAt: now.toISOString(),
            acceptedByUserRef: userId,
          }
        : i,
    );
    await saveInvitations(input.organizationId, updatedInvitations);

    return {
      organizationId: input.organizationId,
      role: match.role,
      memberId: result.member.id,
      staffId: result.staff.id,
    };
  },

  async updateMemberRole(ctx: RequestContext, rawMemberId: string, rawRole: string) {
    assertPermission(ctx, "staff:manage");
    const memberId = entityIdSchema.parse(rawMemberId);
    const nextRole = z.enum(STAFF_ROLES).parse(rawRole);

    const member = await db.organizationMember.findFirst({
      where: { id: memberId, organizationId: ctx.organizationId },
    });
    if (!member) throw new AppError("Workspace member not found.", "NOT_FOUND");

    if (member.role === "OWNER" && nextRole !== "OWNER") {
      const ownersCount = await db.organizationMember.count({
        where: { organizationId: ctx.organizationId, role: "OWNER" },
      });
      if (ownersCount <= 1) {
        throw new AppError("Cannot demote the sole Owner of this workspace.", "FORBIDDEN");
      }
    }

    const updated = await db.organizationMember.update({
      where: { id: member.id },
      data: { role: nextRole },
    });

    await appendAudit(db, {
      organizationId: ctx.organizationId,
      action: "MEMBER_ROLE_UPDATED",
      entityType: "OrganizationMember",
      entityId: member.id,
      actor: ctx.actor,
      detail: `${member.userRef} role ${member.role} -> ${nextRole}`,
    });

    return updated;
  },

  async removeMember(ctx: RequestContext, rawMemberId: string) {
    assertPermission(ctx, "staff:manage");
    const memberId = entityIdSchema.parse(rawMemberId);

    const member = await db.organizationMember.findFirst({
      where: { id: memberId, organizationId: ctx.organizationId },
    });
    if (!member) throw new AppError("Workspace member not found.", "NOT_FOUND");
    if (member.userRef === ctx.userId) {
      throw new AppError("You cannot remove your own active workspace membership.", "FORBIDDEN");
    }

    if (member.role === "OWNER") {
      const ownersCount = await db.organizationMember.count({
        where: { organizationId: ctx.organizationId, role: "OWNER" },
      });
      if (ownersCount <= 1) {
        throw new AppError("Cannot remove the sole Owner of this workspace.", "FORBIDDEN");
      }
    }

    await db.$transaction(async (tx) => {
      await tx.branchAccess.deleteMany({
        where: { organizationId: ctx.organizationId, memberId: member.id },
      });
      await tx.organizationMember.delete({
        where: { id: member.id },
      });
      await appendAudit(tx, {
        organizationId: ctx.organizationId,
        action: "MEMBER_REMOVED",
        entityType: "OrganizationMember",
        entityId: member.id,
        actor: ctx.actor,
        detail: `Removed userRef ${member.userRef} (${member.role})`,
      });
    });

    return { removedMemberId: member.id };
  },
};
