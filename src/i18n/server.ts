import "server-only";
import { cookies } from "next/headers";
import { LANG_COOKIE, getMessages, normalizeLanguage, translate } from "./index";

export async function getServerI18n() {
  const store = await cookies();
  const lang = normalizeLanguage(store.get(LANG_COOKIE)?.value);
  const messages = getMessages(lang);
  const t = (key: string, vars?: Record<string, string | number>) => translate(messages, key, vars);
  return { lang, messages, t };
}
