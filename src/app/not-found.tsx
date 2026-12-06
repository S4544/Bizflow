import Link from "next/link";
import { Compass } from "lucide-react";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-[#FAF8F5] px-4 py-12">
      <div className="w-full max-w-md rounded-xl border border-[#E6E4DD] bg-white p-6 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#E8F0EC] text-[#1B4332]">
          <Compass size={22} />
        </div>
        <p className="mt-3 text-xs font-bold uppercase tracking-wider text-[#1B4332]">
          404 · Page Not Found
        </p>
        <h1 className="mt-1 text-lg font-bold text-[#141413]">
          This workspace route does not exist
        </h1>
        <p className="mt-1.5 text-sm text-[#6E6C65]">
          The record or page you requested may have been moved or does not belong to your active organization.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center rounded-md bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white hover:bg-[#143325]"
          >
            Go to Dashboard
          </Link>
          <Link
            href="/"
            className="inline-flex items-center rounded-md border border-[#CFCBC0] bg-white px-4 py-2 text-xs font-semibold text-[#3D3C38] hover:bg-[#FAF8F5]"
          >
            Marketing Home
          </Link>
        </div>
      </div>
    </div>
  );
}
