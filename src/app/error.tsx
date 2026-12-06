"use client";

import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function GlobalRouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-xl border border-[#E6E4DD] bg-white p-6 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FEE2E2] text-[#991B1B]">
          <AlertTriangle size={22} />
        </div>
        <h1 className="mt-4 text-lg font-bold text-[#141413]">
          Unable to complete this request
        </h1>
        <p className="mt-1.5 text-sm text-[#6E6C65]">
          BizFlow encountered an unexpected error while loading this view. Your workspace data and financial records remain safe.
        </p>
        {error?.digest && (
          <p className="mt-2 font-mono text-[11px] text-[#9E9B92]">
            Reference: {error.digest}
          </p>
        )}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white hover:bg-[#143325]"
          >
            <RotateCcw size={14} />
            <span>Try Again</span>
          </button>
          <Link
            href="/dashboard"
            className="inline-flex items-center rounded-md border border-[#CFCBC0] bg-white px-4 py-2 text-xs font-semibold text-[#3D3C38] hover:bg-[#FAF8F5]"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
