import type { Metadata } from "next";
import "./globals.css";
import { htmlLang } from "@/lib/i18n/config";
import { getDictionaryForRequest } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionaryForRequest();
  return {
    title: t.meta.title,
    description: t.meta.description
  };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { locale } = await getDictionaryForRequest();
  return (
    <html lang={htmlLang(locale)}>
      <body>{children}</body>
    </html>
  );
}
