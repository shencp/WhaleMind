export const navModes = ["expanded", "collapsed"] as const;
export type NavMode = (typeof navModes)[number];

export const defaultNavMode: NavMode = "expanded";
export const NAV_COOKIE = "jingmoto_nav";

export function parseNavMode(value: string | undefined): NavMode {
  return value === "collapsed" ? "collapsed" : defaultNavMode;
}
