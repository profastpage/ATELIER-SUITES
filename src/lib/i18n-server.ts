import { cookies } from "next/headers";
import { toLang, type Lang } from "./i18n";

/** Idioma actual desde la cookie `lang` (por defecto español). */
export async function getLang(): Promise<Lang> {
  const store = await cookies();
  return toLang(store.get("lang")?.value);
}
