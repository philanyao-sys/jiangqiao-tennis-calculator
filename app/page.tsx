import type { Metadata } from "next";
import Calculator from "./calculator";

export const metadata: Metadata = {
  title: "江桥8亩7片网球场 · Bilingual Profit Calculator",
  description: "中英文测算江桥8亩、4片半室内＋3片室外网球场的投资与回本周期。",
};

export default function Home() {
  return <Calculator />;
}
