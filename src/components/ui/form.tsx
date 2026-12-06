"use client";

import { forwardRef, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";
import { useT } from "@/i18n/client";

const control =
  "block w-full min-h-10 rounded-md border border-[#CFCBC0] bg-white px-3 py-2 text-sm text-[#141413] placeholder:text-[#8C8980] focus:border-brand-600 disabled:bg-[#F3F1EC]";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...p }, ref) {
  return <input ref={ref} className={cn(control, className)} {...p} />;
});
export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select({ className, ...p }, ref) {
  return <select ref={ref} className={cn(control, className)} {...p} />;
});
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea({ className, ...p }, ref) {
  return <textarea ref={ref} rows={3} className={cn(control, className)} {...p} />;
});

/** Label + control + translated error message. `error` is a translation key or raw message. */
export function Field({ label, error, hint, children, htmlFor }: { label: string; error?: string; hint?: string; children: ReactNode; htmlFor?: string }) {
  const t = useT();
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-xs font-semibold uppercase tracking-wider text-[#3D3C38]">
        {label}
      </label>
      {children}
      {hint && !error && <p className="text-xs text-[#6E6C65]">{hint}</p>}
      {error && (
        <p role="alert" className="text-xs font-medium text-[#991B1B]">
          {t(error)}
        </p>
      )}
    </div>
  );
}

export function FormMessage({ error, success }: { error?: string | null; success?: string | null }) {
  const t = useT();
  if (error) {
    return (
      <p role="alert" className="rounded-md border border-[#FECACA] bg-[#FEE2E2] px-3 py-2 text-sm text-[#991B1B]">
        {t(error)}
      </p>
    );
  }
  if (success) {
    return (
      <p role="status" className="rounded-md border border-[#BBF7D0] bg-[#DCFCE7] px-3 py-2 text-sm text-[#166534]">
        {success}
      </p>
    );
  }
  return null;
}
