import type { Metadata } from "next";
import Calculator from "./calculator";

export const metadata: Metadata = {
  title: "江桥8.3亩7片网球场 · Bilingual Profit Calculator",
  description: "中英文测算江桥8.3亩、6片半室内＋1片室外网球场的投资、运营预算与回本周期。",
};

export default function Home() {
  return <Calculator />;
}
