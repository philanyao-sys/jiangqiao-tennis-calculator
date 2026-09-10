import type { Metadata } from "next";
import Calculator from "./calculator";

export const metadata: Metadata = {
  title: "华漕四片室内网球场 · Bilingual Profit Calculator",
  description: "中英文测算华漕华夏路2,900㎡候选场地的工程投入、月度现金流与回本周期。",
};

export default function Home() {
  return <Calculator />;
}
