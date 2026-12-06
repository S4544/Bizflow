import Link from "next/link";

export default function TermsOfServicePage() {
  return (
    <div>
      <section className="border-b border-[#E6E4DD] bg-[#FAF8F5] py-14">
        <div className="mx-auto max-w-[840px] px-4 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
            Legal Agreement
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#141413]">
            Terms of Service
          </h1>
          <p className="mt-2 text-xs text-[#6E6C65]">
            Effective Date: November 25, 2026
          </p>
        </div>
      </section>

      <section className="bg-white py-14">
        <div className="mx-auto max-w-[840px] space-y-8 px-4 text-sm leading-relaxed text-[#3D3C38] sm:px-6">
          <div>
            <h2 className="text-base font-bold text-[#141413]">
              1. Acceptance of Terms
            </h2>
            <p className="mt-2">
              By registering a user account or creating an organization workspace on BizFlow, you agree to comply with these Terms of Service and all applicable laws governing your service business operations.
            </p>
          </div>

          <div>
            <h2 className="text-base font-bold text-[#141413]">
              2. Workspace Ownership &amp; Role Responsibilities
            </h2>
            <p className="mt-2">
              The creator of an organization workspace is assigned the{" "}
              <code className="rounded bg-[#F3F1EC] px-1 py-0.5 font-mono text-xs">OWNER</code>{" "}
              role and is responsible for assigning appropriate roles (
              <code className="rounded bg-[#F3F1EC] px-1 py-0.5 font-mono text-xs">MANAGER</code>,{" "}
              <code className="rounded bg-[#F3F1EC] px-1 py-0.5 font-mono text-xs">
                RECEPTIONIST
              </code>
              ,{" "}
              <code className="rounded bg-[#F3F1EC] px-1 py-0.5 font-mono text-xs">
                TECHNICIAN
              </code>
              , <code className="rounded bg-[#F3F1EC] px-1 py-0.5 font-mono text-xs">STAFF</code>
              ) to team members. You are responsible for maintaining the confidentiality of your login credentials.
            </p>
          </div>

          <div>
            <h2 className="text-base font-bold text-[#141413]">
              3. Financial Ledger &amp; Customer Records
            </h2>
            <p className="mt-2">
              BizFlow provides operational work-order tracking and internal integer-paise cash/payment ledgers (MoneyGuard). You remain solely responsible for verifying physical cash counts, issuing statutory tax invoices where required by law, and obtaining customer consent when storing contact details or diagnostic device photos.
            </p>
          </div>

          <div>
            <h2 className="text-base font-bold text-[#141413]">
              4. Acceptable Use &amp; Evidence Uploads
            </h2>
            <p className="mt-2">
              Diagnostic evidence uploads are restricted to legitimate business artifacts (JPEG, PNG, WebP, and PDF files up to 2 MB, or up to 5 MB for AI Intake media). Uploading unlawful, malicious, or unauthorized third-party materials is strictly prohibited.
            </p>
          </div>

          <div>
            <h2 className="text-base font-bold text-[#141413]">
              5. Subscriptions, Trials &amp; Data Export Guarantee
            </h2>
            <p className="mt-2">
              New organizations begin with a 14-day Free Trial with no credit card required and may select Starter, Growth, Business, or Enterprise plans under the{" "}
              <Link href="/refund-policy" className="font-semibold text-[#1B4332] hover:underline">
                Refund &amp; Cancellation Policy
              </Link>
              . Subscriptions may be cancelled in one click from your workspace Billing page (/billing), and full read access plus JSON export of your organization’s data remain permanently available.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
