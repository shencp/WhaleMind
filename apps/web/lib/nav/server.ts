import { cookies } from "next/headers";
import { parseNavMode, NAV_COOKIE, type NavMode } from "./config";

export async function getNavMode(): Promise<NavMode> {
  const store = await cookies();
  return parseNavMode(store.get(NAV_COOKIE)?.value);
}
