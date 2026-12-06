"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { workOrderSchema, workOrderUpdateSchema, type WorkOrderFormInput } from "@/server/validation/schemas";
import { createWorkOrderAction, updateWorkOrderAction } from "@/server/actions";
import { applyServerErrors } from "@/components/forms/server-errors";
import { Field, FormMessage, Input, Select, Textarea } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n/client";
import { TEMPLATES, getTemplate } from "@/templates";
import { ASSET_KINDS, LANGUAGES, PRIORITIES, WORK_MODES } from "@/domain/models/constants";
import { WorkOrderAiHelper } from "@/features/ai/ai-panels";

interface Option { id: string; label: string }

export function WorkOrderForm({
  mode,
  workOrderId,
  customers,
  technicians,
  defaults,
}: {
  mode: "create" | "edit";
  workOrderId?: string;
  customers: Option[];
  technicians: Option[];
  defaults: WorkOrderFormInput;
}) {
  const t = useT();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const schema = mode === "create" ? workOrderSchema : workOrderUpdateSchema;
  const { register, handleSubmit, getValues, setError: setFieldError, setValue, watch, formState: { errors } } = useForm<WorkOrderFormInput>({
    resolver: zodResolver(schema) as unknown as Resolver<WorkOrderFormInput>,
    defaultValues: defaults,
  });
  const template = watch("template");

  // Raw (untransformed) values are sent; the server re-validates and converts rupees to paise.
  const submit = () =>
    start(async () => {
      setError(null);
      const values = getValues();
      const res = mode === "create" ? await createWorkOrderAction(values) : await updateWorkOrderAction(workOrderId!, values);
      const general = applyServerErrors(res, setFieldError);
      if (general) return setError(general);
      const id = mode === "create" ? (res as { data?: { id: string } }).data?.id : workOrderId;
      router.push(`/work-orders/${id}`);
    });

  const msg = (k: keyof WorkOrderFormInput) => errors[k]?.message as string | undefined;

  return (
    <div>
      {mode === "create" && (
        <WorkOrderAiHelper
          onApply={(draft) => {
            setValue("template", draft.template);
            setValue("workMode", draft.workMode);
            setValue("priority", draft.priority);
            setValue("title", draft.title);
            const issueLines = [
              draft.summary,
              draft.customerReportedSymptoms.length > 0
                ? `\nCustomer-reported symptoms:\n- ${draft.customerReportedSymptoms.join("\n- ")}`
                : "",
              draft.suggestedInspectionChecklist.length > 0
                ? `\nSuggested inspection checklist:\n- ${draft.suggestedInspectionChecklist.join("\n- ")}`
                : "",
            ]
              .filter(Boolean)
              .join("\n");
            setValue("reportedIssue", issueLines.slice(0, 1950));
            setValue("assetKind", draft.assetKind);
            if (draft.assetBrand) setValue("assetBrand", draft.assetBrand);
            if (draft.assetModel) setValue("assetModel", draft.assetModel);
          }}
        />
      )}
      <form onSubmit={handleSubmit(submit)} className="grid gap-4 sm:grid-cols-2" noValidate>
      {mode === "create" && (
        <>
          <Field label={t("wo.template")} error={msg("template")} htmlFor="template">
            <Select
              id="template"
              {...register("template", {
                onChange: (e) => {
                  const tpl = getTemplate(e.target.value);
                  setValue("workMode", tpl.defaultWorkMode);
                  setValue("assetKind", tpl.defaultAssetKind as (typeof ASSET_KINDS)[number]);
                },
              })}
            >
              {Object.values(TEMPLATES).map((tp) => <option key={tp.id} value={tp.id}>{tp.label}</option>)}
            </Select>
          </Field>
          <Field label={t("wo.customer")} error={msg("customerId")} htmlFor="customerId">
            <Select id="customerId" {...register("customerId")}>
              <option value="">{t("common.select")}</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </Select>
          </Field>
        </>
      )}
      <Field label={t("wo.workMode")} error={msg("workMode")} htmlFor="workMode">
        <Select id="workMode" {...register("workMode")}>{WORK_MODES.map((m) => <option key={m} value={m}>{t(`mode.${m}`)}</option>)}</Select>
      </Field>
      <Field label={t("wo.technician")} error={msg("technicianId")} htmlFor="technicianId">
        <Select id="technicianId" {...register("technicianId")}>
          <option value="">{t("wo.unassigned")}</option>
          {technicians.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </Select>
      </Field>
      <div className="sm:col-span-2"><Field label={t("wo.title")} error={msg("title")} htmlFor="title"><Input id="title" {...register("title")} /></Field></div>
      <div className="sm:col-span-2"><Field label={t("wo.reportedIssue")} error={msg("reportedIssue")} htmlFor="reportedIssue"><Textarea id="reportedIssue" {...register("reportedIssue")} /></Field></div>

      {mode === "edit" && (
        <>
          <div className="sm:col-span-2"><Field label={t("wo.diagnosis")} htmlFor="diagnosis"><Textarea id="diagnosis" {...register("diagnosis")} /></Field></div>
          <div className="sm:col-span-2"><Field label={t("wo.workPerformed")} htmlFor="workPerformed"><Textarea id="workPerformed" {...register("workPerformed")} /></Field></div>
          <div className="sm:col-span-2"><Field label={t("wo.partsUsed")} htmlFor="partsUsed"><Textarea id="partsUsed" {...register("partsUsed")} /></Field></div>
        </>
      )}

      <Field label={t("wo.priority")} error={msg("priority")} htmlFor="priority">
        <Select id="priority" {...register("priority")}>{PRIORITIES.map((p) => <option key={p} value={p}>{t(`priority.${p}`)}</option>)}</Select>
      </Field>
      <Field label={t("wo.agreedRupees")} error={msg("agreedAmount")} htmlFor="agreedAmount"><Input id="agreedAmount" inputMode="decimal" {...register("agreedAmount")} /></Field>
      <Field label={t("wo.scheduled")} error={msg("scheduledAt")} htmlFor="scheduledAt"><Input id="scheduledAt" type="date" {...register("scheduledAt")} /></Field>
      <Field label={t("wo.expected")} error={msg("expectedCompletionAt")} htmlFor="expectedCompletionAt"><Input id="expectedCompletionAt" type="date" {...register("expectedCompletionAt")} /></Field>
      <Field label={t("wo.language")} htmlFor="language">
        <Select id="language" {...register("language")}>{LANGUAGES.map((l) => <option key={l} value={l}>{l.toUpperCase()}</option>)}</Select>
      </Field>

      {mode === "create" && (
        <>
          <div className="sm:col-span-2 border-t border-slate-200 pt-4"><p className="text-sm font-semibold">{t("wo.assetSection")} ({template})</p></div>
          <Field label={t("wo.assetKind")} htmlFor="assetKind">
            <Select id="assetKind" {...register("assetKind")}>{ASSET_KINDS.map((k) => <option key={k} value={k}>{k}</option>)}</Select>
          </Field>
          <Field label={t("wo.assetBrand")} htmlFor="assetBrand"><Input id="assetBrand" {...register("assetBrand")} /></Field>
          <Field label={t("wo.assetModel")} htmlFor="assetModel"><Input id="assetModel" {...register("assetModel")} /></Field>
          <Field label={t("wo.assetSerial")} htmlFor="assetSerial"><Input id="assetSerial" {...register("assetSerial")} /></Field>
          <div className="sm:col-span-2"><Field label={t("wo.siteAddress")} hint={t("wo.siteHint")} htmlFor="siteAddress"><Input id="siteAddress" {...register("siteAddress")} /></Field></div>
          <Field label={t("wo.ticketOptional")} hint={t("wo.ticketHint")} error={msg("ticketNumber")} htmlFor="ticketNumber"><Input id="ticketNumber" {...register("ticketNumber")} /></Field>
        </>
      )}

      <div className="space-y-3 sm:col-span-2">
        <FormMessage error={error} />
        <Button type="submit" disabled={pending}>{pending ? t("common.saving") : t("common.save")}</Button>
      </div>
    </form>
    </div>
  );
}
