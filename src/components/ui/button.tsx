import { cn } from "@/lib/cn";
import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "danger" | "ghost";
const variants: Record<Variant, string> = {
  primary: "bg-brand-600 text-white hover:bg-brand-700 disabled:bg-brand-200 shadow-[0_1px_2px_rgba(11,31,23,0.12)]",
  secondary: "bg-white text-[#141413] border border-[#CFCBC0] hover:bg-[#F3F1EC] disabled:text-[#6E6C65]",
  danger: "bg-[#991B1B] text-white hover:bg-[#7F1D1D] disabled:bg-red-200",
  ghost: "text-[#3D3C38] hover:bg-[#F3F1EC] hover:text-[#141413]",
};
const base =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition-colors disabled:cursor-not-allowed";

export function Button({ variant = "primary", className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button className={cn(base, variants[variant], className)} {...p} />;
}

export function LinkButton({ href, variant = "primary", className, children }: { href: string; variant?: Variant; className?: string; children: ReactNode }) {
  return (
    <Link href={href} className={cn(base, variants[variant], className)}>
      {children}
    </Link>
  );
}
