import type { Metadata } from "next";
import Calculator from "./calculator";

export const metadata: Metadata = {
  title: "江桥8亩网球场（7网球＋1匹克）· Bilingual Profit Calculator",
  description: "中英文测算江桥8亩、6片半室内＋1片室外中央网球场＋1片匹克球场的投资、运营预算、72个月现金流与回本周期。",
};

export default function Home() {
  return <Calculator />;
}
