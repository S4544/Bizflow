"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { customerSchema } from "@/server/validation/schemas";
import { createCustomerAction, updateCustomerAction } from "@/server/actions";
import { applyServerErrors } from "@/components/forms/server-errors";
import { Field, FormMessage, Input, Textarea } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n/client";

type In = z.input<typeof customerSchema>;
type Out = z.output<typeof customerSchema>;

export function CustomerForm({ customerId, defaults }: { customerId?: string; defaults?: In }) {
  const t = useT();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const { register, handleSubmit, setError: setFieldError, formState: { errors } } = useForm<In, unknown, Out>({
    resolver: zodResolver(customerSchema),
    defaultValues: defaults ?? { fullName: "", phone: "", altPhone: "", email: "", address: "", city: "", state: "", notes: "" },
  });

  const onSubmit = (values: Out) =>
    start(async () => {
      setError(null);
      const res = customerId ? await updateCustomerAction(customerId, values) : await createCustomerAction(values);
      const general = applyServerErrors(res, setFieldError);
      if (general) return setError(general);
      router.push(customerId ? `/customers/${customerId}` : `/customers/${(res as { data?: { id: string } }).data?.id ?? ""}`);
    });

  const msg = (k: keyof In) => errors[k]?.message as string | undefined;
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2" noValidate>
      <Field label={t("customer.fullName")} error={msg("fullName")} htmlFor="fullName"><Input id="fullName" {...register("fullName")} /></Field>
      <Field label={t("customer.phone")} error={msg("phone")} htmlFor="phone"><Input id="phone" inputMode="tel" {...register("phone")} /></Field>
      <Field label={t("customer.altPhone")} error={msg("altPhone")} htmlFor="altPhone"><Input id="altPhone" inputMode="tel" {...register("altPhone")} /></Field>
      <Field label={t("customer.email")} error={msg("email")} htmlFor="email"><Input id="email" type="email" {...register("email")} /></Field>
      <div className="sm:col-span-2"><Field label={t("customer.address")} error={msg("address")} htmlFor="address"><Input id="address" {...register("address")} /></Field></div>
      <Field label={t("customer.city")} error={msg("city")} htmlFor="city"><Input id="city" {...register("city")} /></Field>
      <Field label={t("customer.state")} error={msg("state")} htmlFor="state"><Input id="state" {...register("state")} /></Field>
      <div className="sm:col-span-2"><Field label={t("customer.notes")} error={msg("notes")} htmlFor="notes"><Textarea id="notes" {...register("notes")} /></Field></div>
      <div className="space-y-3 sm:col-span-2">
        <FormMessage error={error} />
        <Button type="submit" disabled={pending}>{pending ? t("common.saving") : t("common.save")}</Button>
      </div>
    </form>
  );
}
