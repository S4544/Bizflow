import { getServerI18n } from "@/i18n/server";
import { PageHeader, Card } from "@/components/ui/card";
import { CustomerForm } from "@/features/customers/customer-form";

export default async function NewCustomerPage() {
  const { t } = await getServerI18n();
  return (
    <>
      <PageHeader title={t("customer.new")} />
      <Card><CustomerForm /></Card>
    </>
  );
}
