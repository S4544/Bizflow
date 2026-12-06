"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { costSchema, paymentSchema, settlementSchema, voidPaymentSchema } from "@/server/validation/schemas";
import { addCostAction, createSettlementAction, recordPaymentAction, voidPaymentAction } from "@/server/actions";
import { applyServerErrors } from "@/components/forms/server-errors";
import { Field, FormMessage, Input, Select } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n/client";
import { COST_CATEGORIES, PAYMENT_METHODS } from "@/domain/models/constants";
import type { ActionResult } from "@/lib/errors";

interface Option { id: string; label: string }

/** Shared submit logic: sends RAW form values (server re-validates and converts rupees to paise). */
function useMoneyForm<I extends Record<string, unknown>>(schema: z.ZodType, defaults: I, action: (v: I) => Promise<ActionResult<unknown>>, onDone?: () => void) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const form = useForm<I>({ resolver: zodResolver(schema as never) as unknown as Resolver<I>, defaultValues: defaults as never });
  const submit = form.handleSubmit(() =>
    start(async () => {
      setError(null);
      const res = await action(form.getValues());
      const general = applyServerErrors(res, form.setError);
      if (general) return setError(general);
      form.reset(defaults as never);
      onDone?.();
      router.refresh();
    }),
  );
  return { form, error, pending, submit };
}

const makeIdempotencyKey = () =>
  typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random()}`;

export function PaymentForm({ workOrderId, technicians, defaultTechnicianId }: { workOrderId: string; technicians: Option[]; defaultTechnicianId?: string }) {
  const t = useT();
  const [idempotencyKey, setIdempotencyKey] = useState(makeIdempotencyKey);
  const { form: { register, formState: { errors } }, error, pending, submit } = useMoneyForm(
    paymentSchema,
    { workOrderId, amount: "", method: "CASH", kind: "PAYMENT", notes: "", technicianId: defaultTechnicianId ?? "" } as Record<string, unknown>,
    (v) => recordPaymentAction({ ...v, idempotencyKey }),
    () => setIdempotencyKey(makeIdempotencyKey()),
  );
  const msg = (k: string) => errors[k]?.message as string | undefined;
  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2" noValidate aria-label={t("pay.record")}>
      <input type="hidden" {...register("workOrderId")} />
      <Field label={t("pay.amountRupees")} error={msg("amount")} htmlFor="pay-amount"><Input id="pay-amount" inputMode="decimal" {...register("amount")} /></Field>
      <Field label={t("pay.method")} error={msg("method")} htmlFor="pay-method">
        <Select id="pay-method" {...register("method")}>{PAYMENT_METHODS.map((m) => <option key={m} value={m}>{t(`method.${m}`)}</option>)}</Select>
      </Field>
      <Field label={t("pay.kind")} htmlFor="pay-kind">
        <Select id="pay-kind" {...register("kind")}><option value="PAYMENT">{t("pay.payment")}</option><option value="REFUND">{t("pay.refund")}</option></Select>
      </Field>
      <Field label={t("wo.technician")} htmlFor="pay-tech">
        <Select id="pay-tech" {...register("technicianId")}><option value="">—</option>{technicians.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</Select>
      </Field>
      <div className="sm:col-span-2"><Field label={t("pay.notes")} htmlFor="pay-notes"><Input id="pay-notes" {...register("notes")} /></Field></div>
      <div className="space-y-2 sm:col-span-2">
        <FormMessage error={error} />
        <Button type="submit" disabled={pending}>{t("pay.record")}</Button>
        <p className="text-xs text-slate-500">{t("pay.notVerified")}</p>
      </div>
    </form>
  );
}

export function CostForm({ workOrderId, technicians, defaultTechnicianId }: { workOrderId: string; technicians: Option[]; defaultTechnicianId?: string }) {
  const t = useT();
  const { form: { register, formState: { errors } }, error, pending, submit } = useMoneyForm(
    costSchema,
    { workOrderId, category: "PARTS", description: "", amount: "", paidInCash: false, technicianId: defaultTechnicianId ?? "" } as Record<string, unknown>,
    addCostAction,
  );
  const msg = (k: string) => errors[k]?.message as string | undefined;
  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2" noValidate aria-label={t("cost.add")}>
      <input type="hidden" {...register("workOrderId")} />
      <Field label={t("cost.category")} htmlFor="cost-cat">
        <Select id="cost-cat" {...register("category")}>{COST_CATEGORIES.map((c) => <option key={c} value={c}>{t(`cost.${c}`)}</option>)}</Select>
      </Field>
      <Field label={t("pay.amountRupees")} error={msg("amount")} htmlFor="cost-amount"><Input id="cost-amount" inputMode="decimal" {...register("amount")} /></Field>
      <div className="sm:col-span-2"><Field label={t("cost.description")} htmlFor="cost-desc"><Input id="cost-desc" {...register("description")} /></Field></div>
      <Field label={t("wo.technician")} htmlFor="cost-tech">
        <Select id="cost-tech" {...register("technicianId")}><option value="">—</option>{technicians.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</Select>
      </Field>
      <label className="flex min-h-10 items-center gap-2 self-end text-sm">
        <input type="checkbox" className="h-4 w-4" {...register("paidInCash")} /> {t("cost.paidInCash")}
      </label>
      <div className="space-y-2 sm:col-span-2"><FormMessage error={error} /><Button type="submit" disabled={pending}>{t("cost.add")}</Button></div>
    </form>
  );
}

export function SettlementForm({ technicians, receivers, awaitingByTech }: { technicians: Option[]; receivers: Option[]; awaitingByTech: Record<string, string> }) {
  const t = useT();
  const { form: { register, watch, formState: { errors } }, error, pending, submit } = useMoneyForm(
    settlementSchema,
    { technicianId: "", receivedById: receivers[0]?.id ?? "", amount: "", notes: "" } as Record<string, unknown>,
    createSettlementAction,
  );
  const msg = (k: string) => errors[k]?.message as string | undefined;
  const tech = String(watch("technicianId") ?? "");
  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2" noValidate aria-label={t("settle.record")}>
      <Field label={t("settle.technician")} error={msg("technicianId")} htmlFor="s-tech">
        <Select id="s-tech" {...register("technicianId")}><option value="">{t("common.select")}</option>{technicians.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</Select>
      </Field>
      <Field label={t("settle.receivedBy")} error={msg("receivedById")} htmlFor="s-recv">
        <Select id="s-recv" {...register("receivedById")}>{receivers.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</Select>
      </Field>
      <Field label={t("settle.amountRupees")} error={msg("amount")} hint={tech && awaitingByTech[tech] ? t("settle.awaitingHint", { amount: awaitingByTech[tech] }) : undefined} htmlFor="s-amt"><Input id="s-amt" inputMode="decimal" {...register("amount")} /></Field>
      <Field label={t("pay.notes")} htmlFor="s-notes"><Input id="s-notes" {...register("notes")} /></Field>
      <div className="space-y-2 sm:col-span-2"><FormMessage error={error} /><Button type="submit" disabled={pending}>{t("settle.record")}</Button></div>
    </form>
  );
}

/** Void/reversal: never deletes. Requires a reason. */
export function VoidPaymentButton({ paymentId }: { paymentId: string }) {
  const t = useT();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (!open) return <Button variant="ghost" className="min-h-8 px-2 text-xs" onClick={() => setOpen(true)}>{t("pay.void")}</Button>;
  return (
    <div className="space-y-2 rounded-lg border border-red-200 bg-red-50 p-2">
      <label className="block text-xs font-medium" htmlFor={`void-${paymentId}`}>{t("pay.voidReason")}</label>
      <Input id={`void-${paymentId}`} value={reason} onChange={(e) => setReason(e.target.value)} />
      <FormMessage error={error} />
      <div className="flex gap-2">
        <Button
          variant="danger"
          className="min-h-8 px-2 text-xs"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const parsed = voidPaymentSchema.safeParse({ paymentId, reason });
              if (!parsed.success) return setError(parsed.error.issues[0].message);
              const res = await voidPaymentAction({ paymentId, reason });
              if (!res.ok) return setError(res.error);
              setOpen(false);
              router.refresh();
            })
          }
        >
          {t("pay.confirmVoid")}
        </Button>
        <Button variant="secondary" className="min-h-8 px-2 text-xs" onClick={() => setOpen(false)}>{t("common.cancel")}</Button>
      </div>
    </div>
  );
}
