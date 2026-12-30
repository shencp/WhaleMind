import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "鲸贸通 · 一人外贸公司的 AI 经营容器",
  description: "Context, not Control. 本体为底，云端 24/7 Brain，一人外贸公司经营容器。"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
