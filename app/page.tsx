import type { Metadata } from "next";
import Calculator from "./calculator";

export const metadata: Metadata = {
  title: "华漕四片室内网球场 · 盈亏计算器",
  description: "基于华漕华夏路2900㎡候选场地，测算四片网球场的工程投入、月度现金流与回本周期。",
};

export default function Home() {
  return <Calculator />;
}
