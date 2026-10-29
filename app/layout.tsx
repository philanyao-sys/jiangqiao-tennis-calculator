import type { Metadata } from "next";
import "./globals.css";

const siteOrigin = "https://jiangqiao-tennis-payback.sionberg-5917.chatgpt.site";

export const metadata: Metadata = {
  title: "江桥网球场三方案 · Bilingual Profit Calculator",
  description: "中英文对比江桥4.5亩候选场地的四片半室内、两片半室内及室内外混合方案。",
  openGraph: {
    title: "江桥网球场三方案",
    description: "三种建场方案 · 投入 · 现金流 · 回本周期",
    images: [{ url: `${siteOrigin}/og.png`, width: 1200, height: 630, alt: "江桥网球场三方案投入与回本测算" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "江桥网球场三方案",
    description: "三种建场方案 · 投入 · 现金流 · 回本周期",
    images: [`${siteOrigin}/og.png`],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
