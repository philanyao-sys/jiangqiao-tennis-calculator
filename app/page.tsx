import type { Metadata } from "next";
import Calculator from "./calculator";

export const metadata: Metadata = {
  title: "两片室内网球场 · 盈亏计算器",
  description: "输入房租、其他月成本和成熟月收入，快速测算月利润与投资回本周期。",
};

export default function Home() {
  return <Calculator />;
}
