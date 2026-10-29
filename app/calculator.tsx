"use client";

import { useMemo, useState } from "react";

type Language = "zh" | "en";
type ScenarioId = "fourSemi" | "twoSemi" | "mixed";
type Scenario = { id: ScenarioId; number: string; name: string; nameEn: string; short: string; shortEn: string; halfCourts: number; outdoorCourts: number; landRatio: number };
type ModelInputs = {
  landMu: number; rentPerMuYear: number; halfCourtBuild: number; outdoorPairBuild: number; rentCashMonths: number;
  companySetup: number; openingSetup: number; operatingReserve: number; refundReserve: number;
  foreignHours: number; foreignPay: number; chineseHours: number; chinesePay: number; courseRevenuePerHour: number;
  operatingDays: number; weekendDays: number; rentalHoursPerCourtDay: number; eveningShare: number;
  semiWeekdayDay: number; semiWeekdayEvening: number; semiWeekendDay: number; semiWeekendEvening: number;
  outdoorWeekdayDay: number; outdoorWeekdayEvening: number; outdoorWeekendDay: number; outdoorWeekendEvening: number;
  paymentFeeRate: number; commonOps: number; cleaningPerCourt: number; maintenancePerCourt: number; semiUtilitiesPerCourt: number; outdoorUtilitiesPerCourt: number;
};

const SCENARIOS: Scenario[] = [
  { id: "fourSemi", number: "01", name: "4片半室内", nameEn: "4 semi-indoor courts", short: "满配方案", shortEn: "Full build", halfCourts: 4, outdoorCourts: 0, landRatio: 1 },
  { id: "twoSemi", number: "02", name: "2片半室内", nameEn: "2 semi-indoor courts", short: "轻资产方案", shortEn: "Lean build", halfCourts: 2, outdoorCourts: 0, landRatio: 0.5 },
  { id: "mixed", number: "03", name: "2片半室内＋2片室外", nameEn: "2 semi-indoor + 2 outdoor", short: "混合方案", shortEn: "Hybrid build", halfCourts: 2, outdoorCourts: 2, landRatio: 1 },
];

const DEFAULTS: ModelInputs = {
  landMu: 4.5, rentPerMuYear: 80_000, halfCourtBuild: 510_000, outdoorPairBuild: 200_000, rentCashMonths: 6,
  companySetup: 37_000, openingSetup: 40_000, operatingReserve: 800_000, refundReserve: 100_000,
  foreignHours: 150, foreignPay: 250, chineseHours: 60, chinesePay: 220, courseRevenuePerHour: 700,
  operatingDays: 30, weekendDays: 8, rentalHoursPerCourtDay: 6, eveningShare: 50,
  semiWeekdayDay: 90, semiWeekdayEvening: 130, semiWeekendDay: 130, semiWeekendEvening: 200,
  outdoorWeekdayDay: 60, outdoorWeekdayEvening: 100, outdoorWeekendDay: 100, outdoorWeekendEvening: 150,
  paymentFeeRate: 0.6, commonOps: 23_300, cleaningPerCourt: 1_000, maintenancePerCourt: 750, semiUtilitiesPerCourt: 600, outdoorUtilitiesPerCourt: 400,
};

const RAMP_FACTORS = [0.4, 0.55, 0.7, 0.8, 0.9, 1];
const SURPLUS_FLOOR = 54_000;
const money = new Intl.NumberFormat("zh-CN", { style: "currency", currency: "CNY", maximumFractionDigits: 0 });
const number = new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 1 });
const yuan = (value: number) => money.format(Math.round(value)).replace("CN¥", "¥");
const wan = (value: number, lang: Language) => lang === "zh" ? `${number.format(value / 10_000)}万元` : `RMB ${number.format(value / 1_000)}k`;
function months(value: number, lang: Language) {
  if (!Number.isFinite(value) || value > 240) return lang === "zh" ? "20年内无法回本" : "No payback within 20 years";
  const rounded = Math.ceil(value * 10) / 10;
  if (lang === "en") return `${number.format(rounded)} months`;
  const years = Math.floor(rounded / 12), rest = Math.round((rounded - years * 12) * 10) / 10;
  return rounded < 12 ? `${number.format(rounded)}个月` : `${number.format(rounded)}个月（约${years}年${rest ? `${number.format(rest)}个月` : ""}）`;
}
function calculateCoachBonus(preBonusSurplus: number) {
  const eligible = Math.max(0, preBonusSurplus - SURPLUS_FLOOR);
  return Math.round(Math.min(eligible, 20_000) * 0.05 + Math.min(Math.max(0, eligible - 20_000), 30_000) * 0.07 + Math.max(0, eligible - 50_000) * 0.1);
}

function NumericField({ label, hint, suffix, value, onChange, step = 1, max }: { label: string; hint: string; suffix: string; value: number; onChange: (value: number) => void; step?: number; max?: number }) {
  return <label className="input-card"><span>{label}</span><div><input aria-label={label} max={max} min="0" step={step} type="number" value={value} onChange={(e) => onChange(Math.max(0, Math.min(max ?? Infinity, Number(e.target.value) || 0)))}/><b>{suffix}</b></div><small>{hint}</small></label>;
}
function PriceField({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return <label className="price-field"><span>{label}</span><div>¥ <input aria-label={label} min="0" step="10" type="number" value={value} onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))}/><small>/h</small></div></label>;
}

export default function Calculator() {
  const [lang, setLang] = useState<Language>("zh");
  const [activeId, setActiveId] = useState<ScenarioId>("mixed");
  const [inputs, setInputs] = useState<ModelInputs>({ ...DEFAULTS });
  const [deductCoaching, setDeductCoaching] = useState(true);
  const t = (zh: string, en: string) => lang === "zh" ? zh : en;
  const update = (key: keyof ModelInputs, value: number) => setInputs((current) => ({ ...current, [key]: value }));

  const models = useMemo(() => SCENARIOS.map((scenario) => {
    const courtCount = scenario.halfCourts + scenario.outdoorCourts;
    const chineseCoachCount = Math.max(0, courtCount - 1);
    const foreignHours = inputs.foreignHours;
    const chineseHoursTotal = chineseCoachCount * inputs.chineseHours;
    const coachingHours = foreignHours + chineseHoursTotal;
    const halfCoachingHours = foreignHours + Math.max(0, scenario.halfCourts - 1) * inputs.chineseHours;
    const outdoorCoachingHours = scenario.outdoorCourts * inputs.chineseHours;
    const coachCost = foreignHours * inputs.foreignPay + chineseHoursTotal * inputs.chinesePay;
    const courseRevenue = coachingHours * inputs.courseRevenuePerHour;
    const weekendDays = Math.min(inputs.weekendDays, inputs.operatingDays);
    const weekdayDays = Math.max(0, inputs.operatingDays - weekendDays);
    const eveningRatio = Math.min(100, inputs.eveningShare) / 100;
    const semiWeekdayRate = inputs.semiWeekdayDay * (1 - eveningRatio) + inputs.semiWeekdayEvening * eveningRatio;
    const semiWeekendRate = inputs.semiWeekendDay * (1 - eveningRatio) + inputs.semiWeekendEvening * eveningRatio;
    const outdoorWeekdayRate = inputs.outdoorWeekdayDay * (1 - eveningRatio) + inputs.outdoorWeekdayEvening * eveningRatio;
    const outdoorWeekendRate = inputs.outdoorWeekendDay * (1 - eveningRatio) + inputs.outdoorWeekendEvening * eveningRatio;
    const monthlyHoursPerCourt = inputs.operatingDays * inputs.rentalHoursPerCourtDay;
    const semiGrossPerCourt = inputs.rentalHoursPerCourtDay * (weekdayDays * semiWeekdayRate + weekendDays * semiWeekendRate);
    const outdoorGrossPerCourt = inputs.rentalHoursPerCourtDay * (weekdayDays * outdoorWeekdayRate + weekendDays * outdoorWeekendRate);
    const semiAverageRate = monthlyHoursPerCourt > 0 ? semiGrossPerCourt / monthlyHoursPerCourt : 0;
    const outdoorAverageRate = monthlyHoursPerCourt > 0 ? outdoorGrossPerCourt / monthlyHoursPerCourt : 0;
    const semiRentalHours = Math.max(0, scenario.halfCourts * monthlyHoursPerCourt - (deductCoaching ? halfCoachingHours : 0));
    const outdoorRentalHours = Math.max(0, scenario.outdoorCourts * monthlyHoursPerCourt - (deductCoaching ? outdoorCoachingHours : 0));
    const semiRentalRevenue = semiRentalHours * semiAverageRate;
    const outdoorRentalRevenue = outdoorRentalHours * outdoorAverageRate;
    const rentalRevenue = semiRentalRevenue + outdoorRentalRevenue;
    const revenue = courseRevenue + rentalRevenue;
    const annualRent = inputs.landMu * scenario.landRatio * inputs.rentPerMuYear;
    const monthlyRent = annualRent / 12;
    const construction = scenario.halfCourts * inputs.halfCourtBuild + (scenario.outdoorCourts > 0 ? inputs.outdoorPairBuild : 0);
    const operatingOverhead = inputs.commonOps + courtCount * (inputs.cleaningPerCourt + inputs.maintenancePerCourt) + scenario.halfCourts * inputs.semiUtilitiesPerCourt + scenario.outdoorCourts * inputs.outdoorUtilitiesPerCourt;
    const paymentFee = revenue * inputs.paymentFeeRate / 100;
    const preBonusSurplus = revenue - monthlyRent - coachCost - operatingOverhead - paymentFee;
    const coachBonus = calculateCoachBonus(preBonusSurplus);
    const net = preBonusSurplus - coachBonus;
    // The two-court option uses half the land, rent and operating reserve.
    // Company/opening/refund allowances remain fixed unless the user edits them.
    const scenarioOperatingReserve = inputs.operatingReserve * scenario.landRatio;
    const nonConstructionStartup = inputs.companySetup + inputs.openingSetup + scenarioOperatingReserve + inputs.refundReserve;
    const rentCash = monthlyRent * inputs.rentCashMonths;
    const initialInvestment = construction + rentCash + nonConstructionStartup;
    const staticPayback = net > 0 ? initialInvestment / net : Infinity;
    let balance = -initialInvestment, practicalPayback = Infinity, cashAt36 = balance;
    for (let month = 1; month <= 240; month++) {
      const factor = RAMP_FACTORS[month - 1] ?? 1;
      const monthRevenue = revenue * factor;
      const monthPreBonus = monthRevenue - monthlyRent - operatingOverhead - coachCost * factor - monthRevenue * inputs.paymentFeeRate / 100;
      const monthCash = monthPreBonus - calculateCoachBonus(monthPreBonus);
      const previous = balance;
      balance += monthCash;
      if (month === 36) cashAt36 = balance;
      if (!Number.isFinite(practicalPayback) && balance >= 0 && monthCash > 0) practicalPayback = month - 1 + Math.abs(previous) / monthCash;
    }
    return { ...scenario, courtCount, chineseCoachCount, coachingHours, coachCost, courseRevenue, semiRentalHours, outdoorRentalHours, semiRentalRevenue, outdoorRentalRevenue, rentalRevenue, revenue, annualRent, monthlyRent, construction, operatingOverhead, paymentFee, coachBonus, net, rentCash, scenarioOperatingReserve, nonConstructionStartup, initialInvestment, staticPayback, practicalPayback, cashAt36, margin: revenue > 0 ? net / revenue * 100 : 0 };
  }), [inputs, deductCoaching]);

  const active = models.find((model) => model.id === activeId) ?? models[0];
  const reset = () => { setInputs({ ...DEFAULTS }); setActiveId("mixed"); setDeductCoaching(true); };

  return <main lang={lang === "zh" ? "zh-CN" : "en"}>
    <header className="topbar"><a className="brand" href="#top"><span className="brand-mark"/>JIANGQIAO <em>COURTS</em></a><div className="topbar-actions"><div className="language-toggle"><button className={lang === "zh" ? "active" : ""} onClick={() => setLang("zh")} type="button">中文</button><button className={lang === "en" ? "active" : ""} onClick={() => setLang("en")} type="button">English</button></div><button className="reset-button" onClick={reset} type="button">↻ {t("恢复默认", "Reset")}</button></div></header>

    <section className="hero" id="top"><div className="eyebrow"><span/> {t("上海江桥 · 4.5亩候选场地", "JIANGQIAO, SHANGHAI · 4.5-MU SITE")}</div><h1>{t("三种建场方案，", "Three build options,")}<br/><em>{t("一眼看清回本。", "one clear payback view.")}</em></h1><p>{t("半室内、轻资产与室内外混合方案使用同一组价格和课时假设，修改任何蓝色输入框，三套结果同步更新。", "Semi-indoor, lean and hybrid options share one operating model. Change any blue input and all three results update together.")}</p><div className="hero-facts"><span><b>4.5 {t("亩", "mu")}</b>{t("完整用地", "full site")}</span><span><b>¥80,000</b>{t("每亩/年", "per mu/year")}</span><span><b>6h</b>{t("每片日均订场", "rental hours/court/day")}</span><span><b>50%</b>{t("晚间占比", "evening share")}</span></div></section>

    <section className="scenario-picker"><div className="section-heading"><div><span>01</span><h2>{t("选择方案", "Choose a scenario")}</h2></div><p>{t("点击卡片查看详细现金流", "Select a card for detailed cash flow")}</p></div><div className="scenario-cards">{models.map((model) => <button className={model.id === activeId ? "active" : ""} key={model.id} onClick={() => setActiveId(model.id)} type="button"><div className="scenario-top"><span>{model.number}</span><small>{t(model.short, model.shortEn)}</small></div><h3>{t(model.name, model.nameEn)}</h3><div className="court-icons">{Array.from({ length: model.halfCourts }).map((_, i) => <i className="semi" key={`s${i}`}/>)}{Array.from({ length: model.outdoorCourts }).map((_, i) => <i className="outdoor" key={`o${i}`}/>)}</div><dl><div><dt>{t("启动资金", "Start-up capital")}</dt><dd>{wan(model.initialInvestment, lang)}</dd></div><div><dt>{t("成熟月现金流", "Mature cash flow")}</dt><dd>{yuan(model.net)}</dd></div></dl><strong>{t("预计实际回本", "Practical payback")} · {months(model.practicalPayback, lang)}</strong></button>)}</div></section>

    <section className="results-workspace"><div className="result-hero"><div className="result-head"><span>{t(active.name, active.nameEn)}</span><i><b/>{t("实时计算", "LIVE MODEL")}</i></div><p>{t("预计实际回本周期 · 含6个月爬坡", "Estimated practical payback · six-month ramp included")}</p><h2>{months(active.practicalPayback, lang)}</h2><div className="primary-metric"><span>{t("成熟月经营现金流", "Mature monthly operating cash flow")}</span><strong>{active.net >= 0 ? "+" : "−"}{yuan(Math.abs(active.net))}</strong><small>{t("经营利润率", "Operating margin")} {number.format(active.margin)}%</small></div><div className="result-grid"><div><span>{t("总启动资金", "Total start-up")}</span><b>{wan(active.initialInvestment, lang)}</b></div><div><span>{t("成熟月收入", "Mature revenue")}</span><b>{yuan(active.revenue)}</b></div><div><span>{t("成熟期静态回本", "Static payback")}</span><b>{months(active.staticPayback, lang)}</b></div><div><span>{t("36个月累计现金", "Cash at month 36")}</span><b className={active.cashAt36 < 0 ? "negative" : ""}>{yuan(active.cashAt36)}</b></div></div></div>
      <div className="cash-waterfall"><div className="section-heading light"><div><span>02</span><h2>{t("成熟月现金流", "Mature monthly cash flow")}</h2></div></div><div className="waterfall-row positive"><span>{t("课程收入", "Coaching revenue")}</span><b>+{yuan(active.courseRevenue)}</b><small>{number.format(active.coachingHours)}h × {yuan(inputs.courseRevenuePerHour)}</small></div><div className="waterfall-row positive"><span>{t("订场收入", "Court rental revenue")}</span><b>+{yuan(active.rentalRevenue)}</b><small>{t("按场型与时段价格", "By court type and time band")}</small></div><div className="waterfall-row"><span>{t("土地月租", "Monthly land rent")}</span><b>−{yuan(active.monthlyRent)}</b><small>{number.format(inputs.landMu * active.landRatio)} {t("亩", "mu")}</small></div><div className="waterfall-row"><span>{t("教练课时成本", "Coach session pay")}</span><b>−{yuan(active.coachCost)}</b><small>1 {t("外教", "foreign")} + {active.chineseCoachCount} {t("中教", "Chinese")}</small></div><div className="waterfall-row"><span>{t("其他运营成本", "Other operating costs")}</span><b>−{yuan(active.operatingOverhead)}</b><small>{t("人员、保洁、维护、水电", "Staff, cleaning, maintenance, utilities")}</small></div><div className="waterfall-row"><span>{t("收款手续费", "Payment fee")}</span><b>−{yuan(active.paymentFee)}</b><small>{number.format(inputs.paymentFeeRate)}%</small></div><div className="waterfall-row"><span>{t("经营结余奖", "Operating surplus bonus")}</span><b>−{yuan(active.coachBonus)}</b><small>{t("5.4万元起算，5%/7%/10%", "5%/7%/10% above RMB 54k")}</small></div><div className="waterfall-total"><span>{t("月净现金流", "Monthly net cash")}</span><strong>{yuan(active.net)}</strong></div></div></section>

    <section className="inputs-section"><div className="section-heading"><div><span>03</span><h2>{t("教练与课程参数", "Coaching & course inputs")}</h2></div><p>{t("新增一片场＝默认新增一名中教", "Each additional court adds one Chinese coach")}</p></div><div className="input-grid"><NumericField hint={t("目前唯一外教；所有方案均保留", "Only current foreign coach; included in all options")} label={t("外教月课时", "Foreign coach hours/month")} onChange={(v) => update("foreignHours", v)} step={10} suffix="h" value={inputs.foreignHours}/><NumericField hint={t("外教实际课时成本", "Foreign coach session cost")} label={t("外教课时费", "Foreign coach pay")} onChange={(v) => update("foreignPay", v)} step={10} suffix={t("元/h", "RMB/h")} value={inputs.foreignPay}/><NumericField hint={t("每增加一片场配置一名中教", "Per coach added with each extra court")} label={t("每名中教月课时", "Hours per Chinese coach")} onChange={(v) => update("chineseHours", v)} step={10} suffix="h" value={inputs.chineseHours}/><NumericField hint={t("区别于外教250元/小时", "Different from foreign coach at RMB 250/h")} label={t("中教课时费", "Chinese coach pay")} onChange={(v) => update("chinesePay", v)} step={10} suffix={t("元/h", "RMB/h")} value={inputs.chinesePay}/><NumericField hint={t("默认：50%私教500元/h＋50%六人团课900元/h", "Default: 50% private at 500/h + 50% group at 900/h")} label={t("平均课程实收", "Average coaching receipts")} onChange={(v) => update("courseRevenuePerHour", v)} step={10} suffix={t("元/教练h", "RMB/coach-h")} value={inputs.courseRevenuePerHour}/><NumericField hint={t("全部收入统一扫码入账", "All receipts through the payment account")} label={t("收钱吧手续费率", "Payment fee rate")} max={5} onChange={(v) => update("paymentFeeRate", v)} step={0.1} suffix="%" value={inputs.paymentFeeRate}/></div><div className="coach-summary"><div><span>{t("当前方案教练", "Selected-scenario coaches")}</span><strong>1 {t("外教", "foreign")} + {active.chineseCoachCount} {t("中教", "Chinese")}</strong></div><div><span>{t("成熟月总课时", "Mature coach-hours")}</span><strong>{number.format(active.coachingHours)}h</strong></div><div><span>{t("教练月成本", "Monthly coach pay")}</span><strong>{yuan(active.coachCost)}</strong></div><div><span>{t("课程月收入", "Monthly coaching revenue")}</span><strong>{yuan(active.courseRevenue)}</strong></div></div></section>

    <section className="rental-section"><div className="section-heading"><div><span>04</span><h2>{t("订场收入模型", "Court rental model")}</h2></div><p>{t("工作日22天、周末8天为默认值", "Default: 22 weekdays and 8 weekend days")}</p></div><div className="rental-controls"><NumericField hint={t("半室内与室外使用同一目标时长", "Same target across court types")} label={t("每片日均订场/占用", "Hours per court/day")} max={24} onChange={(v) => update("rentalHoursPerCourtDay", v)} step={0.5} suffix="h" value={inputs.rentalHoursPerCourtDay}/><NumericField hint={t("区分白天与17点后价格", "Splits daytime and after-5pm pricing")} label={t("晚间时段占比", "Evening share")} max={100} onChange={(v) => update("eveningShare", v)} suffix="%" value={inputs.eveningShare}/><NumericField hint={t("默认自然月30天", "Default calendar month: 30 days")} label={t("每月营业天数", "Operating days/month")} max={31} onChange={(v) => update("operatingDays", v)} suffix={t("天", "days")} value={inputs.operatingDays}/><NumericField hint={t("其余自动作为工作日", "Remaining days are weekdays")} label={t("其中周末天数", "Weekend days/month")} max={31} onChange={(v) => update("weekendDays", v)} suffix={t("天", "days")} value={inputs.weekendDays}/></div><div className="occupancy-switch"><div><strong>{t("6小时口径", "Meaning of the 6-hour input")}</strong><p>{t("默认先从可售时长中扣除上课时间，避免重复计算。", "Coaching hours are deducted from rentable hours by default.")}</p></div><div><button className={deductCoaching ? "active" : ""} onClick={() => setDeductCoaching(true)} type="button">{t("总占用6h：扣课时", "6h total: deduct coaching")}</button><button className={!deductCoaching ? "active" : ""} onClick={() => setDeductCoaching(false)} type="button">{t("净订场6h：不扣课时", "6h net rental: no deduction")}</button></div></div><div className="price-matrix"><div className="price-group"><div className="price-title"><span className="court-type semi"/><strong>{t("半室内", "Semi-indoor")}</strong></div><PriceField label={t("工作日白天", "Weekday daytime")} onChange={(v) => update("semiWeekdayDay", v)} value={inputs.semiWeekdayDay}/><PriceField label={t("工作日17点后", "Weekday after 5pm")} onChange={(v) => update("semiWeekdayEvening", v)} value={inputs.semiWeekdayEvening}/><PriceField label={t("周末白天", "Weekend daytime")} onChange={(v) => update("semiWeekendDay", v)} value={inputs.semiWeekendDay}/><PriceField label={t("周末17点后", "Weekend after 5pm")} onChange={(v) => update("semiWeekendEvening", v)} value={inputs.semiWeekendEvening}/></div><div className="price-group"><div className="price-title"><span className="court-type outdoor"/><strong>{t("室外", "Outdoor")}</strong></div><PriceField label={t("工作日白天", "Weekday daytime")} onChange={(v) => update("outdoorWeekdayDay", v)} value={inputs.outdoorWeekdayDay}/><PriceField label={t("工作日17点后", "Weekday after 5pm")} onChange={(v) => update("outdoorWeekdayEvening", v)} value={inputs.outdoorWeekdayEvening}/><PriceField label={t("周末白天", "Weekend daytime")} onChange={(v) => update("outdoorWeekendDay", v)} value={inputs.outdoorWeekendDay}/><PriceField label={t("周末17点后", "Weekend after 5pm")} onChange={(v) => update("outdoorWeekendEvening", v)} value={inputs.outdoorWeekendEvening}/></div></div><div className="rental-result"><div><span>{t("半室内可售订场", "Semi-indoor rental")}</span><strong>{number.format(active.semiRentalHours)}h · {yuan(active.semiRentalRevenue)}</strong></div><div><span>{t("室外可售订场", "Outdoor rental")}</span><strong>{number.format(active.outdoorRentalHours)}h · {yuan(active.outdoorRentalRevenue)}</strong></div><div><span>{t("订场收入合计", "Total rental revenue")}</span><strong>{yuan(active.rentalRevenue)}</strong></div></div></section>

    <section className="budget-section"><div className="section-heading"><div><span>05</span><h2>{t("建造、租金与启动资金", "Build, rent & start-up capital")}</h2></div><p>{t("所有金额均可修改", "Every amount is editable")}</p></div><div className="input-grid budget-inputs"><NumericField hint={t("完整场地；方案2只使用50%", "Full site; option 2 uses 50%")} label={t("完整用地面积", "Full site area")} onChange={(v) => update("landMu", v)} step={0.1} suffix={t("亩", "mu")} value={inputs.landMu}/><NumericField hint={t("当前江桥报价", "Current Jiangqiao quote")} label={t("每亩年租金", "Annual rent per mu")} onChange={(v) => update("rentPerMuYear", v)} step={1_000} suffix={t("元", "RMB")} value={inputs.rentPerMuYear}/><NumericField hint={t("包含灯光；按片计算", "Lighting included; per court")} label={t("半室内单片建造", "Semi-indoor build/court")} onChange={(v) => update("halfCourtBuild", v)} step={10_000} suffix={t("元", "RMB")} value={inputs.halfCourtBuild}/><NumericField hint={t("两片合计，仅围网与灯光", "Total for two courts; fencing and lighting")} label={t("两片室外建造", "Two outdoor courts build")} onChange={(v) => update("outdoorPairBuild", v)} step={10_000} suffix={t("元", "RMB")} value={inputs.outdoorPairBuild}/><NumericField hint={t("押金＋预付租金占用月数", "Deposit and prepaid-rent months")} label={t("租金资金占用", "Rent cash months")} max={24} onChange={(v) => update("rentCashMonths", v)} suffix={t("个月", "months")} value={inputs.rentCashMonths}/><NumericField hint={t("公司、合同与外教手续", "Company, contracts and foreign-coach procedures")} label={t("公司及手续", "Company & procedures")} onChange={(v) => update("companySetup", v)} step={1_000} suffix={t("元", "RMB")} value={inputs.companySetup}/><NumericField hint={t("筹备人员、耗材及机动金", "Setup staff, stock and contingency")} label={t("开业筹备", "Opening setup")} onChange={(v) => update("openingSetup", v)} step={1_000} suffix={t("元", "RMB")} value={inputs.openingSetup}/><NumericField hint={t("完整4.5亩基准80万元；两片方案自动减半为40万元", "RMB 800k for the full site; automatically halved to RMB 400k for the two-court option")} label={t("完整场地运营储备", "Full-site operating reserve")} onChange={(v) => update("operatingReserve", v)} step={10_000} suffix={t("元", "RMB")} value={inputs.operatingReserve}/><NumericField hint={t("会员退款与退出准备", "Member refund and exit reserve")} label={t("退款准备金", "Refund reserve")} onChange={(v) => update("refundReserve", v)} step={10_000} suffix={t("元", "RMB")} value={inputs.refundReserve}/></div><div className="budget-breakdown"><div><span>{t("工程建造", "Construction")}</span><strong>{yuan(active.construction)}</strong><small>{active.halfCourts} × {yuan(inputs.halfCourtBuild)}{active.outdoorCourts ? ` + ${yuan(inputs.outdoorPairBuild)}` : ""}</small></div><div><span>{t("租金资金占用", "Rent cash tied up")}</span><strong>{yuan(active.rentCash)}</strong><small>{yuan(active.monthlyRent)} × {inputs.rentCashMonths}</small></div><div><span>{t("公司、开业与两项储备", "Company, opening & reserves")}</span><strong>{yuan(active.nonConstructionStartup)}</strong><small>{t(`当前方案运营储备${wan(active.scenarioOperatingReserve, lang)}；两片方案按50%联动`, `Operating reserve ${wan(active.scenarioOperatingReserve, lang)}; the two-court option scales to 50%`)}</small></div><div className="total"><span>{t("总启动资金", "Total start-up capital")}</span><strong>{yuan(active.initialInvestment)}</strong><small>{t("按投资资金全部收回计算回本", "Payback recovers all invested capital")}</small></div></div></section>

    <section className="ops-section"><div className="section-heading"><div><span>06</span><h2>{t("其他月成本", "Other monthly costs")}</h2></div><p>{t("与场地数量自动联动", "Scales with court count")}</p></div><div className="input-grid"><NumericField hint={t("值班5,000＋兼职6,000＋营销6,000＋系统1,000＋耗材3,000＋财税/保险/行政2,300", "Duty 5k + part-time 6k + marketing 6k + systems 1k + supplies 3k + admin 2.3k")} label={t("共同固定运营费", "Common fixed overhead")} onChange={(v) => update("commonOps", v)} step={500} suffix={t("元/月", "RMB/mo")} value={inputs.commonOps}/><NumericField hint={t("按实际场地数联动", "Scales with court count")} label={t("每片保洁", "Cleaning per court")} onChange={(v) => update("cleaningPerCourt", v)} step={100} suffix={t("元/月", "RMB/mo")} value={inputs.cleaningPerCourt}/><NumericField hint={t("场地、灯光、围网小修", "Court, lighting and fencing repairs")} label={t("每片维护准备", "Maintenance per court")} onChange={(v) => update("maintenancePerCourt", v)} step={100} suffix={t("元/月", "RMB/mo")} value={inputs.maintenancePerCourt}/><NumericField hint={t("灯光与公共用电，待电表验证", "Lighting/common power pending meter data")} label={t("半室内每片水电", "Utilities/semi-indoor court")} onChange={(v) => update("semiUtilitiesPerCourt", v)} step={100} suffix={t("元/月", "RMB/mo")} value={inputs.semiUtilitiesPerCourt}/><NumericField hint={t("室外灯光用电暂估", "Outdoor lighting allowance")} label={t("室外每片水电", "Utilities/outdoor court")} onChange={(v) => update("outdoorUtilitiesPerCourt", v)} step={100} suffix={t("元/月", "RMB/mo")} value={inputs.outdoorUtilitiesPerCourt}/></div><div className="ops-formula"><span>{t("共同固定运营", "Common overhead")} <b>{yuan(inputs.commonOps)}</b></span><i>＋</i><span>{t("保洁维护", "Cleaning & maintenance")} <b>{yuan(active.courtCount * (inputs.cleaningPerCourt + inputs.maintenancePerCourt))}</b></span><i>＋</i><span>{t("场地水电", "Court utilities")} <b>{yuan(active.halfCourts * inputs.semiUtilitiesPerCourt + active.outdoorCourts * inputs.outdoorUtilitiesPerCourt)}</b></span><i>＝</i><strong>{yuan(active.operatingOverhead)}</strong></div></section>

    <section className="comparison-section"><div className="section-heading"><div><span>07</span><h2>{t("三方案对比", "Three-option comparison")}</h2></div><p>{t("同一组输入、同一爬坡假设", "Same inputs and ramp assumptions")}</p></div><div className="comparison-table"><div className="comparison-row header"><span>{t("方案", "Option")}</span><span>{t("总启动资金", "Start-up")}</span><span>{t("成熟月收入", "Revenue")}</span><span>{t("成熟月现金流", "Net cash")}</span><span>{t("实际回本", "Practical payback")}</span></div>{models.map((model) => <button className={`comparison-row ${model.id === activeId ? "active" : ""}`} key={model.id} onClick={() => setActiveId(model.id)} type="button"><span><b>{model.number}</b>{t(model.name, model.nameEn)}</span><span>{yuan(model.initialInvestment)}</span><span>{yuan(model.revenue)}</span><span className={model.net < 0 ? "negative" : "positive-text"}>{yuan(model.net)}</span><span><strong>{months(model.practicalPayback, lang)}</strong></span></button>)}</div></section>

    <section className="assumptions-section"><div><b>01</b><strong>{t("两片方案按50%联动", "Two-court option scales to 50%")}</strong><p>{t("方案2使用2.25亩：年租18万元、月租1.5万元、6个月租金占用9万元；运营储备由80万元降为40万元。", "Option 2 uses 2.25 mu: RMB 180k annual rent, RMB 15k monthly rent, RMB 90k for six rent-cash months, and a RMB 400k operating reserve.")}</p></div><div><b>02</b><strong>{t("60节按60小时处理", "60 sessions treated as 60 hours")}</strong><p>{t("目前将每名中教“60节/月”按每节1小时处理；如果实际每节2小时，请改为120小时。", "Each Chinese coach's 60 sessions are treated as 60 one-hour sessions. If sessions last two hours, change this to 120.")}</p></div><div><b>03</b><strong>{t("课程平均实收700元", "Average coaching receipt: RMB 700")}</strong><p>{t("沿用旧模型：50%私教500元/小时＋50%六人团课900元/小时。可直接修改。", "Carried from the prior model: 50% private at RMB 500/h + 50% six-player group at RMB 900/h. Editable.")}</p></div><div><b>04</b><strong>{t("默认扣除上课占场", "Coaching occupancy deducted")}</strong><p>{t("课程与订场不会使用同一小时两次。若6小时本来就是纯订场，请切换为不扣课时。", "The same hour cannot earn both coaching and rental revenue. If six hours already means net rentals, switch off the deduction.")}</p></div></section>
    <footer><p>{t("江桥4.5亩候选场地方案筛选模型。建造范围、室外20万元报价、租赁付款条件、课程实收及订场利用率均需书面报价或真实流水验证。", "Screening model for the 4.5-mu Jiangqiao site. Build scope, the RMB 200k outdoor quote, lease terms, coaching receipts and rental utilisation require written quotes or real data.")}</p><span>JIANGQIAO MODEL · 2026</span></footer>
  </main>;
}
