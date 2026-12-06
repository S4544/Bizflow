import type { MetadataRoute } from "next";

const BASE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://bizflow.app").replace(/\/$/, "");

export default function sitemap(): MetadataRoute.Sitemap {
  const publicPaths = [
    "",
    "/features",
    "/solutions",
    "/solutions/repair-centers",
    "/solutions/home-services",
    "/solutions/salons",
    "/solutions/coaching",
    "/solutions/retail",
    "/solutions/agencies",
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
    "/login",
    "/register",
  ];

  const now = new Date();
  return publicPaths.map((p) => ({
    url: `${BASE_URL}${p}`,
    lastModified: now,
    changeFrequency: p === "" ? "weekly" : "monthly",
    priority: p === "" ? 1.0 : p.startsWith("/solutions") || p === "/pricing" ? 0.9 : 0.7,
  }));
}
