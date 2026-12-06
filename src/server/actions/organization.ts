"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { ZodError } from "zod";
import { AppError, type ActionResult } from "@/lib/errors";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ACTIVE_ORG_COOKIE } from "../context";
import { organizationService } from "../services/organization.service";
import { invitationService } from "../services/invitation.service";
import { run } from "./helpers";

export async function createOrganizationAction(
  raw: unknown,
): Promise<ActionResult<{ organizationId: string }>> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase Auth must be configured to create additional workspaces." };
  }
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false, error: "Authentication required." };

    const actor =
      (typeof user.user_metadata?.full_name === "string" && user.user_metadata.full_name.trim()) ||
      user.email ||
      "Owner";

    const org = await organizationService.createForUser(user.id, actor, raw);
    const cookieStore = await cookies();
    cookieStore.set(ACTIVE_ORG_COOKIE, org.id, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    revalidatePath("/", "layout");
    return { ok: true, data: { organizationId: org.id } };
  } catch (e) {
    if (e instanceof ZodError) {
      return { ok: false, error: e.issues[0]?.message ?? "Validation failed." };
    }
    if (e instanceof AppError) return { ok: false, error: e.message };
    return { ok: false, error: "Unable to create workspace. Please try again." };
  }
}

export async function switchOrganizationAction(organizationId: string): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Workspace switching requires Supabase Auth." };
  }
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false, error: "Authentication required." };

    const verifiedOrgId = await organizationService.switchForUser(user.id, organizationId);
    const cookieStore = await cookies();
    cookieStore.set(ACTIVE_ORG_COOKIE, verifiedOrgId, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    if (e instanceof AppError) return { ok: false, error: e.message };
    return { ok: false, error: "Unable to switch workspace." };
  }
}

export async function createInvitationAction(raw: unknown) {
  return run(async (ctx) => {
    const inv = await invitationService.createInvitation(ctx, raw);
    revalidatePath("/staff");
    return {
      id: inv.id,
      inviteCode: inv.inviteCode,
      organizationId: inv.organizationId,
      expiresAt: inv.expiresAt,
    };
  }, "staff:manage");
}

export async function revokeInvitationAction(invitationId: string) {
  return run(async (ctx) => {
    await invitationService.revokeInvitation(ctx, invitationId);
    revalidatePath("/staff");
  }, "staff:manage");
}

export async function updateMemberRoleAction(memberId: string, role: string) {
  return run(async (ctx) => {
    await invitationService.updateMemberRole(ctx, memberId, role);
    revalidatePath("/staff");
  }, "staff:manage");
}

export async function removeMemberAction(memberId: string) {
  return run(async (ctx) => {
    await invitationService.removeMember(ctx, memberId);
    revalidatePath("/staff");
  }, "staff:manage");
}

export async function acceptInvitationAction(
  raw: unknown,
): Promise<ActionResult<{ organizationId: string; role: string }>> {
  try {
    let userId = "local-demo-user";
    let actor = "Invited Staff Member";
    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return { ok: false, error: "Please sign in first to accept this workspace invitation." };
      userId = user.id;
      actor =
        (typeof user.user_metadata?.full_name === "string" && user.user_metadata.full_name.trim()) ||
        user.email ||
        "Staff Member";
    }
    const res = await invitationService.acceptInvitation(userId, actor, raw);
    const cookieStore = await cookies();
    cookieStore.set(ACTIVE_ORG_COOKIE, res.organizationId, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    revalidatePath("/", "layout");
    return { ok: true, data: { organizationId: res.organizationId, role: res.role } };
  } catch (e) {
    if (e instanceof ZodError) {
      return { ok: false, error: e.issues[0]?.message ?? "Invalid invitation parameters." };
    }
    if (e instanceof AppError) return { ok: false, error: e.message };
    return { ok: false, error: "Unable to accept workspace invitation." };
  }
}
