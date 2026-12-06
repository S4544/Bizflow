import { cn } from "@/lib/cn";
import type { ReactNode } from "react";

export function Card({ className, children, ...rest }: { className?: string; children: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-lg border border-[#E6E4DD] bg-white p-4 shadow-[0_1px_2px_rgba(20,20,19,0.04)] sm:p-5",
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

export function CardTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3.5 flex items-center justify-between gap-2 border-b border-[#F3F1EC] pb-2.5">
      <h2 className="text-sm font-semibold tracking-tight text-[#141413]">{children}</h2>
      {action}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  tone?: "default" | "warn" | "good" | "bad";
}) {
  const tones = {
    default: "text-[#141413]",
    warn: "text-[#92400E]",
    good: "text-[#166534]",
    bad: "text-[#991B1B]",
  };
  const accents = {
    default: "border-l-2 border-l-[#CFCBC0]",
    warn: "border-l-2 border-l-[#D97706]",
    good: "border-l-2 border-l-[#1B4332]",
    bad: "border-l-2 border-l-[#991B1B]",
  };
  return (
    <Card className={cn("py-3.5 sm:py-4", accents[tone])}>
      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6E6C65]">{label}</p>
      <p className={cn("mt-1.5 text-2xl font-semibold tracking-tight tabular-nums", tones[tone])}>{value}</p>
      {hint && <p className="mt-1 text-xs text-[#6E6C65]">{hint}</p>}
    </Card>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 border-b border-[#E6E4DD] pb-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h1 className="truncate text-xl font-semibold tracking-tight text-[#141413] sm:text-2xl">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-[#6E6C65]">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-[#CFCBC0] bg-[#FAF8F5] p-6 text-center text-sm text-[#6E6C65]">
      {children}
    </div>
  );
}

const badgeTones = {
  gray: "bg-[#F3F1EC] text-[#3D3C38] border border-[#E6E4DD]",
  blue: "bg-brand-50 text-brand-900 border border-brand-200",
  green: "bg-[#DCFCE7] text-[#166534] border border-[#BBF7D0]",
  amber: "bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A]",
  red: "bg-[#FEE2E2] text-[#991B1B] border border-[#FECACA]",
};
export function Badge({ tone = "gray", children }: { tone?: keyof typeof badgeTones; children: ReactNode }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium", badgeTones[tone])}>
      {children}
    </span>
  );
}

export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-[#E6E4DD] bg-white">
      <table className="w-full min-w-[560px] border-collapse text-left text-sm">{children}</table>
    </div>
  );
}
export const Th = ({ children, className }: { children?: ReactNode; className?: string }) => (
  <th
    scope="col"
    className={cn(
      "whitespace-nowrap bg-[#F3F1EC] px-3.5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#6E6C65]",
      className,
    )}
  >
    {children}
  </th>
);
export const Td = ({ children, className, colSpan }: { children?: ReactNode; className?: string; colSpan?: number }) => (
  <td colSpan={colSpan} className={cn("border-t border-[#E6E4DD] px-3.5 py-2.5 align-top text-[#141413] tabular-nums", className)}>
    {children}
  </td>
);
