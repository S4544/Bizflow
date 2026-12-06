import type { MetadataRoute } from "next";

const BASE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://bizflow.app").replace(/\/$/, "");

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/features",
          "/solutions",
          "/pricing",
          "/security",
          "/faq",
          "/support",
          "/help",
          "/about",
          "/contact",
          "/privacy",
          "/terms",
          "/refund-policy",
          "/cookies",
        ],
        disallow: [
          "/dashboard",
          "/command-centre",
          "/work-orders",
          "/customers",
          "/invoices",
          "/money-guard",
          "/inventory",
          "/partners",
          "/early-warnings",
          "/voice-desk",
          "/staff",
          "/reports",
          "/billing",
          "/settings",
          "/profile",
          "/workspaces",
          "/verticals",
          "/onboarding",
          "/invite",
          "/api/",
        ],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
  };
}
