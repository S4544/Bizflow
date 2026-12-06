export default function RefundAndCancellationPolicyPage() {
  return (
    <div>
      <section className="border-b border-[#E6E4DD] bg-[#FAF8F5] py-14">
        <div className="mx-auto max-w-[840px] px-4 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
            Legal &amp; Billing Policy
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#141413]">
            Refund and Cancellation Policy
          </h1>
          <p className="mt-2 text-xs text-[#6E6C65]">
            Effective Date: November 29, 2026 · Draft Prepared for Commercial SaaS Review
          </p>
        </div>
      </section>

      <section className="bg-white py-14">
        <div className="mx-auto max-w-[840px] space-y-8 px-4 text-sm leading-relaxed text-[#3D3C38] sm:px-6">
          <div>
            <h2 className="text-base font-bold text-[#141413]">
              1. 14-Day Free Trial (No Credit Card Required)
            </h2>
            <p className="mt-2">
              Every new organization workspace starts with a 14-day Free Trial so you can evaluate BizFlow’s workflows, MoneyGuard payment ledgers, and multi-category modules before committing to a paid subscription.
            </p>
          </div>

          <div>
            <h2 className="text-base font-bold text-[#141413]">
              2. Subscription Cancellation &amp; Data Export Guarantee
            </h2>
            <p className="mt-2">
              Workspace Owners can cancel an active monthly or annual subscription at any time from the Billing &amp; Subscription page (`/billing`). When you select &ldquo;Cancel at Period End&rdquo;, your workspace remains fully active until the end of your current paid billing cycle. Even after a subscription expires or is canceled, read access and full JSON data export remain permanently available so you never lose access to your financial or customer records.
            </p>
          </div>

          <div>
            <h2 className="text-base font-bold text-[#141413]">
              3. Refund Eligibility
            </h2>
            <p className="mt-2">
              If a duplicate charge or billing error occurs, or if you request a cancellation within 7 calendar days of your initial annual subscription charge and have not exceeded Starter-tier usage quotas, you may request a refund review by contacting{" "}
              <a
                href="mailto:support@bizflow.app"
                className="font-semibold text-[#1B4332] hover:underline"
              >
                support@bizflow.app
              </a>{" "}
              with your workspace ID and subscription invoice number (`SUB-1001+`). Approved refunds are processed back to the original payment method within 5–7 business days.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
