import { cookies } from "next/headers";
import { parseTheme, THEME_COOKIE } from "./config";

export async function getTheme(): Promise<ReturnType<typeof parseTheme>> {
  const store = await cookies();
  return parseTheme(store.get(THEME_COOKIE)?.value);
}
