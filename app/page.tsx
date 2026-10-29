import type { Metadata } from "next";
import Calculator from "./calculator";

export const metadata: Metadata = {
  title: "江桥网球场三方案 · Bilingual Profit Calculator",
  description: "中英文对比江桥4.5亩候选场地的三种建场投资与回本周期。",
};

export default function Home() {
  return <Calculator />;
}
