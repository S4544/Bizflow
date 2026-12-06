import { notFound } from "next/navigation";
import { getContext } from "@/server/context";
import { customerService } from "@/server/services/customer.service";
import { getServerI18n } from "@/i18n/server";
import { PageHeader, Card } from "@/components/ui/card";
import { CustomerForm } from "@/features/customers/customer-form";

export default async function EditCustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await getContext();
  const [c, { t }] = await Promise.all([customerService.getProfile(ctx, id), getServerI18n()]);
  if (!c) notFound();
  return (
    <>
      <PageHeader title={`${t("common.edit")}: ${c.fullName}`} />
      <Card>
        <CustomerForm customerId={c.id} defaults={{ fullName: c.fullName, phone: c.phone, altPhone: c.altPhone, email: c.email, address: c.address, city: c.city, state: c.state, notes: c.notes }} />
      </Card>
    </>
  );
}
