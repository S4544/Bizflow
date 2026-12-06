"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { switchOrganizationAction } from "@/server/actions/organization";
import { Badge } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form";
import type { UserOrganizationOption } from "@/server/context";

export function WorkspaceSwitcherList({
  organizations,
  activeOrganizationId,
}: {
  organizations: UserOrganizationOption[];
  activeOrganizationId: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const onSwitch = (orgId: string) => {
    start(async () => {
      setError(null);
      const res = await switchOrganizationAction(orgId);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    });
  };

  return (
    <div className="space-y-3">
      <FormMessage error={error} />
      <ul className="divide-y divide-[#E6E4DD]">
        {organizations.map((org) => {
          const isActive = org.organizationId === activeOrganizationId;
          return (
            <li key={org.organizationId} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-[#141413]">{org.name}</p>
                  {isActive && <Badge tone="green">Active Workspace</Badge>}
                </div>
                <p className="mt-0.5 text-xs text-[#6E6C65]">
                  Role: <strong className="font-medium text-[#3D3C38]">{org.role}</strong> · Workflow Template:{" "}
                  <span className="font-medium text-[#3D3C38]">{org.template}</span>
                </p>
              </div>
              <div>
                {isActive ? (
                  <Button variant="secondary" disabled>
                    Current
                  </Button>
                ) : (
                  <Button variant="secondary" disabled={pending} onClick={() => onSwitch(org.organizationId)}>
                    Switch to Workspace
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
