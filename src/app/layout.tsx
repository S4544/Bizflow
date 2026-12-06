import type { Metadata } from "next";
import "./globals.css";
import { getServerI18n } from "@/i18n/server";
import { I18nProvider } from "@/i18n/client";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL?.trim() || "https://bizflow.app";

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: "BizFlow — Work. Trust. Achieve. | All-in-One Business Operations SaaS",
    template: "%s | BizFlow",
  },
  description:
    "All-in-one multi-tenant business management platform with 6 dedicated industry suites, MoneyGuard integer-paise ledgers, and PostgreSQL Row-Level Security. Work. Trust. Achieve.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    siteName: "BizFlow",
    title: "BizFlow — Work. Trust. Achieve.",
    description:
      "Replace fragile spreadsheets with 6 industry operation suites, integer-paise MoneyGuard accounting, partner ledgers, and tenant-isolated PostgreSQL security.",
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: "BizFlow — Work. Trust. Achieve.",
    description:
      "All-in-one operations, invoicing, inventory, and cash accountability platform for small and growing businesses.",
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { lang, messages } = await getServerI18n();
  return (
    <html lang={lang}>
      <body>
        <I18nProvider messages={messages}>{children}</I18nProvider>
      </body>
    </html>
  );
}
