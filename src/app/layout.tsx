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
    "All-in-one business management platform tailored to your industry, with MoneyGuard accurate payment tracking, private workspaces, and BizFlow AI Assistant. Work. Trust. Achieve.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    siteName: "BizFlow",
    title: "BizFlow — Work. Trust. Achieve.",
    description:
      "Replace fragile spreadsheets with an industry-tailored business workspace, accurate MoneyGuard accounting, partner ledgers, and private cloud security.",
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
