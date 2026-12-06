import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { AppError } from "@/lib/errors";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getContext, getUserOrganizations } from "@/server/context";
import { alertService } from "@/server/services/alert.service";
import { settingsService } from "@/server/services/staff-settings.service";
import { getServerI18n } from "@/i18n/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  let ctx;
  try {
    ctx = await getContext();
  } catch (e) {
    if (e instanceof AppError && e.message === "ONBOARDING_REQUIRED") {
      redirect("/onboarding");
    }
    if (e instanceof AppError && e.code === "UNAUTHORIZED") {
      redirect("/login");
    }
    throw e;
  }

  // Alerts are recomputed from live data so the indicator is never stale or invented.
  await alertService.refresh(ctx);
  const [org, open, { lang }, organizations] = await Promise.all([
    settingsService.get(ctx),
    alertService.list(ctx, "OPEN"),
    getServerI18n(),
    getUserOrganizations(),
  ]);

  const alertItems = open.slice(0, 6).map((a) => ({
    id: a.id,
    type: a.type,
    severity: a.severity,
    description: a.description,
    workOrderId: a.workOrderId,
    ticketNumber: a.workOrder?.ticketNumber ?? null,
  }));

  return (
    <AppShell
      businessName={org.name}
      ownerName={ctx.actor}
      template={org.template}
      businessCategory={org.businessCategory ?? "REPAIR"}
      language={lang}
      openAlerts={open.length}
      alertItems={alertItems}
      userRole={ctx.role}
      activeOrganizationId={ctx.organizationId}
      organizations={organizations}
      isAuthEnabled={isSupabaseConfigured()}
    >
      {children}
    </AppShell>
  );
}
