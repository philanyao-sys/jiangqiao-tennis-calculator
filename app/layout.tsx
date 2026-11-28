import type { Metadata } from "next";
import "./globals.css";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

export const metadata: Metadata = {
  ...(siteUrl ? { metadataBase: new URL(siteUrl) } : {}),
  title: "江桥8亩网球场（7网球＋1匹克）· Bilingual Profit Calculator",
  description: "中英文测算江桥8亩、6片半室内＋1片室外中央网球场＋1片匹克球场的投入、运营预算、72个月现金流与回本周期。",
  icons: {
    icon: `${basePath}/favicon.svg`,
  },
  openGraph: {
    title: "江桥8亩网球场（7网球＋1匹克）· 投入与回本测算",
    description: "6片半室内＋1片中央球场＋1片匹克球 · 实盘120/230定价 · 72个月现金流 · 敏感度矩阵",
    images: [
      {
        url: `${basePath}/og.png`,
        width: 1200,
        height: 630,
        alt: "江桥8亩网球场投入与回本测算",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "江桥8亩网球场（7网球＋1匹克）· 投入与回本测算",
    description: "6片半室内＋1片中央球场＋1片匹克球 · 实盘120/230定价 · 72个月现金流 · 敏感度矩阵",
    images: [`${basePath}/og.png`],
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
