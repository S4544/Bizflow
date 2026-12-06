export default function CookiePolicyPage() {
  return (
    <div>
      <section className="border-b border-[#E6E4DD] bg-[#FAF8F5] py-14">
        <div className="mx-auto max-w-[840px] px-4 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
            Legal &amp; Browser Storage
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#141413]">
            Cookie Policy
          </h1>
          <p className="mt-2 text-xs text-[#6E6C65]">
            Effective Date: November 29, 2026
          </p>
        </div>
      </section>

      <section className="bg-white py-14">
        <div className="mx-auto max-w-[840px] space-y-8 px-4 text-sm leading-relaxed text-[#3D3C38] sm:px-6">
          <div>
            <h2 className="text-base font-bold text-[#141413]">
              1. Strictly Necessary Operational Cookies Only
            </h2>
            <p className="mt-2">
              BizFlow uses strictly necessary HTTP cookies required to authenticate your session, remember your active organization workspace, and persist your selected UI language. We do not use third-party advertising trackers or cross-site behavioral profiling cookies.
            </p>
          </div>

          <div>
            <h2 className="text-base font-bold text-[#141413]">
              2. Cookie Inventory
            </h2>
            <ul className="mt-2 list-disc space-y-2 pl-5">
              <li>
                <strong>Supabase Auth Session Cookies (`sb-*`):</strong> HTTP-only authentication tokens used to verify your identity on the server.
              </li>
              <li>
                <strong>Active Workspace Cookie (`bf.activeOrgId`):</strong> HTTP-only, `SameSite=Lax` cookie storing your currently selected organization ID; always re-validated on the server against your `OrganizationMember` records.
              </li>
              <li>
                <strong>Interface Language Cookie (`bf.lang`):</strong> Stores your preferred UI language (`en`, `hi`, or `mr`).
              </li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
