export default function PrivacyPolicyPage() {
  return (
    <div>
      <section className="border-b border-[#E6E4DD] bg-[#FAF8F5] py-14">
        <div className="mx-auto max-w-[840px] px-4 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
            Legal &amp; Data Protection
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#141413]">
            Privacy Policy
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
              1. Information We Process
            </h2>
            <p className="mt-2">
              BizFlow processes account credentials (email address and authenticated user identifier), organization workspace metadata, staff profiles, customer contact records, asset/device descriptions, diagnostic evidence files, and integer-paise financial ledger entries that you and your authorized team members enter into the platform.
            </p>
          </div>

          <div>
            <h2 className="text-base font-bold text-[#141413]">
              2. Multi-Tenant Isolation &amp; Row-Level Security
            </h2>
            <p className="mt-2">
              Every record stored in BizFlow is strictly scoped to your organization identifier (
              <code className="rounded bg-[#F3F1EC] px-1 py-0.5 font-mono text-xs">
                organizationId
              </code>
              ). Organization resolution is performed exclusively server-side from your authenticated session and enforced at the database layer via PostgreSQL Row-Level Security (RLS) policies.
            </p>
          </div>

          <div>
            <h2 className="text-base font-bold text-[#141413]">
              3. Private Diagnostic Evidence Vault
            </h2>
            <p className="mt-2">
              Photos and PDF documents uploaded to work orders are stored in a private storage bucket (
              <code className="rounded bg-[#F3F1EC] px-1 py-0.5 font-mono text-xs">
                evidence-vault
              </code>
              ) and are never exposed via public storage URLs. Every download request is authenticated and verified against the caller’s active organization membership.
            </p>
          </div>

          <div>
            <h2 className="text-base font-bold text-[#141413]">
              4. Append-Only Audit Retention
            </h2>
            <p className="mt-2">
              To preserve financial accountability for business owners, payment records, work order timeline events, and audit logs are maintained on an append-only basis during the life of your workspace.
            </p>
          </div>

          <div>
            <h2 className="text-base font-bold text-[#141413]">
              5. Contact Regarding Privacy
            </h2>
            <p className="mt-2">
              For privacy, data export, or workspace deletion inquiries, contact us at{" "}
              <a
                href="mailto:security@bizflow.app"
                className="font-semibold text-[#1B4332] hover:underline"
              >
                security@bizflow.app
              </a>
              .
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
