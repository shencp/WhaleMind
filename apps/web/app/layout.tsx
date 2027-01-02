import type { Metadata } from "next";
import "./globals.css";
import { htmlLang } from "@/lib/i18n/config";
import { getDictionaryForRequest } from "@/lib/i18n/server";
import { getNavMode } from "@/lib/nav/server";
import { getTheme } from "@/lib/theme/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionaryForRequest();
  return {
    title: t.meta.title,
    description: t.meta.description
  };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { locale } = await getDictionaryForRequest();
  const theme = await getTheme();
  const navMode = await getNavMode();
  return (
    <html lang={htmlLang(locale)} data-theme={theme} data-nav={navMode} data-drawer="closed">
      <body>{children}</body>
    </html>
  );
}
