import type { Metadata } from "next";
import "./globals.css";

const siteOrigin = "https://court2-profit-calculator.philanyao.chatgpt.site";

export const metadata: Metadata = {
  title: "华漕四片室内网球场 · Bilingual Profit Calculator",
  description: "中英文测算华漕华夏路2,900㎡候选场地的工程投入、月度现金流与回本周期。",
  openGraph: {
    title: "华漕四片室内网球场",
    description: "投入 · 现金流 · 回本周期",
    images: [{ url: `${siteOrigin}/og.png`, width: 1200, height: 630, alt: "华漕四片室内网球场投入与回本测算" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "华漕四片室内网球场",
    description: "投入 · 现金流 · 回本周期",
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
