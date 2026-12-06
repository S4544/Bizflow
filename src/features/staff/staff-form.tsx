"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveStaffAction } from "@/server/actions";
import { staffSchema } from "@/server/validation/schemas";
import { Button } from "@/components/ui/button";
import { Field, FormMessage, Input, Select } from "@/components/ui/form";
import { Card, CardTitle } from "@/components/ui/card";
import { useT } from "@/i18n/client";
import { STAFF_ROLES } from "@/domain/models/constants";

export function StaffFormModal({ onDone }: { onDone: () => void }) {
  const t = useT();
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<string>("TECHNICIAN");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const handleSave = () => {
    start(async () => {
      setError(null);
      const parsed = staffSchema.safeParse({ name, phone, role, active: true });
      if (!parsed.success) return setError(parsed.error.issues[0].message);
      const res = await saveStaffAction(null, { name, phone, role, active: true });
      if (!res.ok) return setError(res.error);
      onDone();
      router.refresh();
    });
  };

  return (
    <Card className="mb-6 border-brand-200 bg-brand-50/50">
      <CardTitle>{t("staff.add")}</CardTitle>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={t("staff.name")} htmlFor="st-name">
          <Input id="st-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" />
        </Field>
        <Field label={t("staff.phone")} htmlFor="st-phone">
          <Input id="st-phone" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone" />
        </Field>
        <Field label={t("staff.role")} htmlFor="st-role">
          <Select id="st-role" value={role} onChange={(e) => setRole(e.target.value)}>
            {STAFF_ROLES.map((r) => (
              <option key={r} value={r}>{t(`staff.role.${r}`)}</option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="mt-4 flex items-center gap-3">
        <Button onClick={handleSave} disabled={pending}>{pending ? t("common.saving") : t("common.save")}</Button>
        <Button variant="secondary" onClick={onDone}>{t("common.cancel")}</Button>
        <FormMessage error={error} />
      </div>
    </Card>
  );
}

export function StaffHeaderAction() {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <div>
      {!open ? (
        <Button onClick={() => setOpen(true)}>{t("staff.add")}</Button>
      ) : (
        <StaffFormModal onDone={() => setOpen(false)} />
      )}
    </div>
  );
}

export function StaffRowActions({
  member,
}: {
  member: { id: string; name: string; phone: string; role: string; active: boolean };
}) {
  const t = useT();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(member.name);
  const [phone, setPhone] = useState(member.phone);
  const [role, setRole] = useState(member.role);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const toggleActive = () => {
    start(async () => {
      setError(null);
      const res = await saveStaffAction(member.id, {
        name: member.name,
        phone: member.phone,
        role: member.role,
        active: !member.active,
      });
      if (!res.ok) return setError(res.error);
      router.refresh();
    });
  };

  const saveEdit = () => {
    start(async () => {
      setError(null);
      const parsed = staffSchema.safeParse({ name, phone, role, active: member.active });
      if (!parsed.success) return setError(parsed.error.issues[0].message);
      const res = await saveStaffAction(member.id, { name, phone, role, active: member.active });
      if (!res.ok) return setError(res.error);
      setEditing(false);
      router.refresh();
    });
  };

  if (editing) {
    return (
      <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-2">
        <div className="grid gap-2 sm:grid-cols-3">
          <Input aria-label={t("staff.name")} value={name} onChange={(e) => setName(e.target.value)} />
          <Input aria-label={t("staff.phone")} value={phone} onChange={(e) => setPhone(e.target.value)} />
          <Select aria-label={t("staff.role")} value={role} onChange={(e) => setRole(e.target.value)}>
            {STAFF_ROLES.map((r) => (
              <option key={r} value={r}>{t(`staff.role.${r}`)}</option>
            ))}
          </Select>
        </div>
        <FormMessage error={error} />
        <div className="flex gap-2">
          <Button className="min-h-8 px-2 text-xs" onClick={saveEdit} disabled={pending}>{t("common.save")}</Button>
          <Button variant="secondary" className="min-h-8 px-2 text-xs" onClick={() => setEditing(false)}>{t("common.cancel")}</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="ghost" className="min-h-8 px-2 text-xs" onClick={() => setEditing(true)} disabled={pending}>
        {t("common.edit")}
      </Button>
      <Button variant="secondary" className="min-h-8 px-2 text-xs" onClick={toggleActive} disabled={pending}>
        {member.active ? t("staff.deactivate") : t("staff.activate")}
      </Button>
      <FormMessage error={error} />
    </div>
  );
}
