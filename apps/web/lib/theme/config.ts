export const themes = ["citrus", "mint", "lime"] as const;
export type Theme = (typeof themes)[number];

export const defaultTheme: Theme = "citrus";
export const THEME_COOKIE = "jingmoto_theme";

export function isTheme(value: string | undefined): value is Theme {
  return Boolean(value && (themes as readonly string[]).includes(value));
}

export function parseTheme(value: string | undefined): Theme {
  return isTheme(value) ? value : defaultTheme;
}

export function nextTheme(current: Theme): Theme {
  const index = themes.indexOf(current);
  return themes[(index + 1) % themes.length];
}
