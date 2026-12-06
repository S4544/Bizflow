"use server";

import { cookies } from "next/headers";
import { LANG_COOKIE, normalizeLanguage } from "@/i18n";

/** Non-sensitive UI preference stored in a cookie. */
export async function setLanguageAction(lang: string) {
  const store = await cookies();
  store.set(LANG_COOKIE, normalizeLanguage(lang), { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
}
