"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { acknowledgeAction, addCorrectionAction, addEvidenceAction, addNoteAction, changeStatusAction, respondApprovalAction } from "@/server/actions";
import { Field, FormMessage, Input, Select } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n/client";
import { EVIDENCE_TYPES } from "@/domain/models/constants";
import { getTemplate } from "@/templates";
import { MAX_UPLOAD_BYTES } from "@/lib/uploads";

export function StatusChanger({ workOrderId, template, current }: { workOrderId: string; template: string; current: string }) {
  const t = useT();
  const router = useRouter();
  const [status, setStatus] = useState(current);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const tpl = getTemplate(template);
  return (
    <div className="space-y-2">
      <Field label={t("wo.changeStatus")} htmlFor="status-select">
        <Select id="status-select" value={status} onChange={(e) => setStatus(e.target.value)}>
          {tpl.statuses.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </Select>
      </Field>
      <Input aria-label={t("wo.statusNote")} placeholder={t("wo.statusNote")} value={note} onChange={(e) => setNote(e.target.value)} />
      <FormMessage error={error} />
      <Button
        disabled={pending || status === current}
        onClick={() => start(async () => {
          setError(null);
          const res = await changeStatusAction(workOrderId, { status, note });
          if (!res.ok) return setError(res.error);
          setNote("");
          router.refresh();
        })}
      >
        {t("wo.updateStatus")}
      </Button>
    </div>
  );
}

export function ApprovalButtons({ workOrderId }: { workOrderId: string }) {
  const t = useT();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const respond = (approved: boolean) =>
    start(async () => {
      const res = await respondApprovalAction(workOrderId, approved);
      if (!res.ok) return setError(res.error);
      router.refresh();
    });
  return (
    <div className="space-y-2">
      <p className="text-sm text-amber-800">{t("wo.approvalPending")}</p>
      <div className="flex flex-wrap gap-2">
        <Button disabled={pending} onClick={() => respond(true)}>{t("wo.recordApproved")}</Button>
        <Button variant="secondary" disabled={pending} onClick={() => respond(false)}>{t("wo.recordRejected")}</Button>
      </div>
      <FormMessage error={error} />
    </div>
  );
}

export function NoteForm({ workOrderId }: { workOrderId: string }) {
  const t = useT();
  const router = useRouter();
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      className="flex flex-col gap-2 sm:flex-row"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await addNoteAction(workOrderId, { note });
          if (!res.ok) return setError(res.fieldErrors?.note?.[0] ?? res.error);
          setError(null);
          setNote("");
          router.refresh();
        });
      }}
    >
      <div className="flex-1">
        <Input aria-label={t("wo.addNote")} placeholder={t("wo.addNote")} value={note} onChange={(e) => setNote(e.target.value)} />
        <FormMessage error={error} />
      </div>
      <Button type="submit" disabled={pending}>{t("wo.addNote")}</Button>
    </form>
  );
}

export function AcknowledgeButton({ workOrderId }: { workOrderId: string }) {
  const t = useT();
  const router = useRouter();
  const [pending, start] = useTransition();
  return <Button variant="secondary" disabled={pending} onClick={() => start(async () => { await acknowledgeAction(workOrderId); router.refresh(); })}>{t("wo.recordAck")}</Button>;
}

export function CorrectionForm({ workOrderId, eventId }: { workOrderId: string; eventId: string }) {
  const t = useT();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (!open) return <button className="text-xs text-brand-700 underline" onClick={() => setOpen(true)}>{t("passport.addCorrection")}</button>;
  return (
    <div className="mt-2 space-y-2">
      <Input aria-label={t("passport.addCorrection")} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("passport.correctionPlaceholder")} />
      <FormMessage error={error} />
      <div className="flex gap-2">
        <Button className="min-h-8 px-3 text-xs" disabled={pending} onClick={() => start(async () => {
          const res = await addCorrectionAction(workOrderId, eventId, { note });
          if (!res.ok) return setError(res.fieldErrors?.note?.[0] ?? res.error);
          setOpen(false); setNote(""); router.refresh();
        })}>{t("common.save")}</Button>
        <Button variant="secondary" className="min-h-8 px-3 text-xs" onClick={() => setOpen(false)}>{t("common.cancel")}</Button>
      </div>
    </div>
  );
}

export function EvidenceForm({ workOrderId }: { workOrderId: string }) {
  const t = useT();
  const router = useRouter();
  const [type, setType] = useState<string>("BEFORE_PHOTO");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      aria-label={t("evidence.add")}
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const fd = new FormData(form);
        const file = fd.get("file");
        if (file instanceof File && file.size > MAX_UPLOAD_BYTES) return setError("validation.fileTooLarge");
        start(async () => {
          setError(null);
          const res = await addEvidenceAction(fd);
          if (!res.ok) return setError(res.error);
          form.reset();
          router.refresh();
        });
      }}
    >
      <input type="hidden" name="workOrderId" value={workOrderId} />
      <Field label={t("evidence.type")} htmlFor="ev-type">
        <Select id="ev-type" name="type" value={type} onChange={(e) => setType(e.target.value)}>
          {EVIDENCE_TYPES.map((x) => <option key={x} value={x}>{t(`evidence.${x}`)}</option>)}
        </Select>
      </Field>
      {type !== "WORK_NOTE" && type !== "LOCATION" && (
        <Field label={t("evidence.file")} hint={t("evidence.fileHint")} htmlFor="ev-file">
          <input id="ev-file" name="file" type="file" accept=".jpg,.jpeg,.png,.webp,.pdf,.txt" className="block w-full text-sm" />
        </Field>
      )}
      {type === "LOCATION" && (
        <>
          <Field label={t("evidence.latitude")} htmlFor="ev-lat"><Input id="ev-lat" name="latitude" inputMode="decimal" /></Field>
          <Field label={t("evidence.longitude")} htmlFor="ev-lng"><Input id="ev-lng" name="longitude" inputMode="decimal" /></Field>
        </>
      )}
      <div className="sm:col-span-2"><Field label={t("evidence.note")} htmlFor="ev-note"><Input id="ev-note" name="note" /></Field></div>
      <div className="space-y-2 sm:col-span-2">
        <FormMessage error={error} />
        <Button type="submit" disabled={pending}>{t("evidence.add")}</Button>
        <p className="text-xs text-slate-500">{t("evidence.localOnly")}</p>
      </div>
    </form>
  );
}
