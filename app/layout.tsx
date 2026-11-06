import type { Metadata } from "next";
import "./globals.css";

const siteOrigin = "https://jiangqiao-tennis-payback.sionberg-5917.chatgpt.site";

export const metadata: Metadata = {
  title: "江桥8.3亩7片网球场 · Bilingual Profit Calculator",
  description: "中英文测算江桥8.3亩、6片半室内＋1片室外网球场的投入、运营预算、现金流与回本周期。",
  openGraph: {
    title: "江桥8.3亩7片网球场",
    description: "6片半室内＋1片室外 · 运营预算 · 现金流 · 回本周期",
    images: [{ url: `${siteOrigin}/og.png`, width: 1200, height: 630, alt: "江桥8.3亩7片网球场投入与回本测算" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "江桥8.3亩7片网球场",
    description: "6片半室内＋1片室外 · 运营预算 · 现金流 · 回本周期",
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
