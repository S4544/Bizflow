import "server-only";
import { cookies } from "next/headers";
import { db } from "./db/client";
import { AppError } from "@/lib/errors";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { normalizeStaffRole } from "./auth/permissions";
import type { StaffRole } from "@/domain/models/constants";

export const ACTIVE_ORG_COOKIE = "bf.activeOrgId";

export interface RequestContext {
  organizationId: string;
  actor: string;
  userId: string | null;
  role: StaffRole;
  membershipId: string | null;
}

export interface UserOrganizationOption {
  organizationId: string;
  name: string;
  template: string;
  role: StaffRole;
}

export async function getUserOrganizations(): Promise<UserOrganizationOption[]> {
  if (!isSupabaseConfigured()) {
    const org = await db.organization.findFirst({ orderBy: { createdAt: "asc" } });
    if (!org) return [];
    return [{ organizationId: org.id, name: org.name, template: org.template, role: "OWNER" }];
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const memberships = await db.organizationMember.findMany({
    where: { userRef: user.id },
    include: { organization: true },
    orderBy: { createdAt: "asc" },
  });

  return memberships.map((m) => ({
    organizationId: m.organizationId,
    name: m.organization.name,
    template: m.organization.template,
    role: normalizeStaffRole(m.role),
  }));
}

/**
 * Resolves the authenticated user and their active organization membership on the server.
 * NEVER trusts organizationId from browser payloads or query parameters.
 */
export async function getContext(): Promise<RequestContext> {
  if (!isSupabaseConfigured()) {
    const org = await db.organization.findFirst({
      orderBy: { createdAt: "asc" },
      include: { profile: true },
    });
    if (!org) throw new AppError("No workspace found. Run: npm run db:seed", "NOT_FOUND");
    return {
      organizationId: org.id,
      actor: `${org.profile?.ownerName ?? "Owner"} (demo owner)`,
      userId: null,
      role: "OWNER",
      membershipId: null,
    };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    throw new AppError("Authentication required.", "UNAUTHORIZED");
  }

  const memberships = await db.organizationMember.findMany({
    where: { userRef: user.id },
    include: { organization: { include: { profile: true } } },
    orderBy: { createdAt: "asc" },
  });

  if (memberships.length === 0) {
    throw new AppError("ONBOARDING_REQUIRED", "FORBIDDEN");
  }

  const cookieStore = await cookies();
  const requestedOrgId = cookieStore.get(ACTIVE_ORG_COOKIE)?.value;
  const active =
    (requestedOrgId ? memberships.find((m) => m.organizationId === requestedOrgId) : undefined) ??
    memberships[0];

  const displayName =
    (typeof user.user_metadata?.full_name === "string" && user.user_metadata.full_name.trim()) ||
    user.email ||
    "User";

  return {
    organizationId: active.organizationId,
    actor: displayName,
    userId: user.id,
    role: normalizeStaffRole(active.role),
    membershipId: active.id,
  };
}
