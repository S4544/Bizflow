import Link from "next/link";
import { getServerI18n } from "@/i18n/server";

export async function MoneyNav({ active }: { active: "overview" | "ledger" | "settlements" }) {
  const { t } = await getServerI18n();
  const items = [
    { id: "overview", href: "/money-guard", label: t("mg.overview") },
    { id: "ledger", href: "/money-guard/ledger", label: t("mg.ledger") },
    { id: "settlements", href: "/money-guard/settlements", label: t("mg.settlements") },
  ];
  return (
    <nav aria-label="MoneyGuard" className="mb-4 flex gap-1 overflow-x-auto border-b border-slate-200">
      {items.map((i) => (
        <Link key={i.id} href={i.href} aria-current={active === i.id ? "page" : undefined}
          className={`whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium ${active === i.id ? "border-brand-600 text-brand-700" : "border-transparent text-slate-600 hover:text-slate-900"}`}>
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
