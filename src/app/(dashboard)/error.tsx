"use client";

import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-xl border border-[#E6E4DD] bg-white p-6 text-center shadow-sm">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#FEE2E2] text-[#991B1B]">
          <AlertTriangle size={20} />
        </div>
        <h2 className="mt-3 text-base font-bold text-[#141413]">
          Workspace view failed to load
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-[#6E6C65]">
          {error?.message && !error.message.includes("prisma")
            ? error.message
            : "A temporary connection or permission error occurred while loading this module."}
        </p>
        <div className="mt-5 flex items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#1B4332] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#143325]"
          >
            <RotateCcw size={13} />
            <span>Retry</span>
          </button>
          <Link
            href="/dashboard"
            className="inline-flex items-center rounded-md border border-[#CFCBC0] bg-white px-3.5 py-2 text-xs font-semibold text-[#3D3C38] hover:bg-[#FAF8F5]"
          >
            Overview
          </Link>
        </div>
      </div>
    </div>
  );
}
