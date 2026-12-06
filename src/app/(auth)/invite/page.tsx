"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { acceptInvitationAction } from "@/server/actions/organization";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Field, FormMessage, Input } from "@/components/ui/form";

function resolveSearchParam(name: string): string {
  if (typeof window !== "undefined") {
    return new URLSearchParams(window.location.search).get(name) ?? "";
  }
  return "";
}

export default function AcceptInvitePage() {
  const router = useRouter();
  const [organizationId, setOrganizationId] = useState(() => resolveSearchParam("org"));
  const [inviteCode, setInviteCode] = useState(() => resolveSearchParam("code"));
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      setError(null);
      const res = await acceptInvitationAction({ organizationId, inviteCode });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    });
  };

  return (
    <Card>
      <CardTitle>Accept Workspace Invitation</CardTitle>
      <p className="mb-4 text-sm text-[#6E6C65]">
        Join your team’s BizFlow organization workspace with your assigned role and branch access.
      </p>
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Field label="Workspace Organization ID" htmlFor="inv-org-id">
          <Input
            id="inv-org-id"
            value={organizationId}
            onChange={(e) => setOrganizationId(e.target.value)}
            placeholder="cmw3bifnf000072d4zd8c7t08"
          />
        </Field>
        <Field label="Invitation Security Code" htmlFor="inv-sec-code">
          <Input
            id="inv-sec-code"
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value)}
            placeholder="bfinv_..."
          />
        </Field>
        <FormMessage error={error} />
        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? "Joining Workspace..." : "Accept Invitation & Open Workspace"}
        </Button>
      </form>
      <div className="mt-4 flex items-center justify-between border-t border-[#E6E4DD] pt-3 text-xs text-[#6E6C65]">
        <span>Need an account first?</span>
        <div className="flex gap-3">
          <Link href="/register" className="font-semibold text-[#1B4332] hover:underline">
            Register
          </Link>
          <Link href="/login" className="font-semibold text-[#1B4332] hover:underline">
            Sign In
          </Link>
        </div>
      </div>
    </Card>
  );
}
