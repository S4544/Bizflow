import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabasePublicConfig, isSupabaseConfigured } from "./config";

const PUBLIC_PATHS = new Set([
  "/",
  "/features",
  "/solutions",
  "/solutions/repair-centers",
  "/solutions/home-services",
  "/solutions/salons",
  "/solutions/coaching",
  "/solutions/retail",
  "/solutions/agencies",
  "/pricing",
  "/about",
  "/contact",
  "/help",
  "/faq",
  "/security",
  "/support",
  "/privacy",
  "/terms",
  "/refund-policy",
  "/cookies",
  "/robots.txt",
  "/sitemap.xml",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/invite",
  "/auth/callback",
  "/api/health",
  "/api/webhooks/whatsapp",
  "/api/webhooks/razorpay",
]);

function isPublicPath(pathname: string): boolean {
  if (PUBLIC_PATHS.has(pathname)) return true;
  if (pathname.startsWith("/_next") || pathname.startsWith("/favicon")) return true;
  return false;
}

export async function updateSession(request: NextRequest) {
  // Before Supabase credentials are configured in .env, keep local demo accessible.
  if (!isSupabaseConfigured()) {
    return NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });
  const { url, anonKey } = getSupabasePublicConfig();

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  if (!user && !isPublicPath(pathname)) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (user && (pathname === "/login" || pathname === "/register")) {
    const dashUrl = request.nextUrl.clone();
    dashUrl.pathname = "/dashboard";
    dashUrl.search = "";
    return NextResponse.redirect(dashUrl);
  }

  return response;
}
