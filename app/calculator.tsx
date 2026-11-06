"use client";

import { useMemo, useState } from "react";

type Language = "zh" | "en";
type ScenarioId = "confirmed";
type Scenario = { id: ScenarioId; number: string; name: string; nameEn: string; short: string; shortEn: string; halfCourts: number; outdoorCourts: number; landRatio: number };
type ModelInputs = {
  landMu: number; rentPerMuYear: number; halfCourtBuild: number; outdoorTotalBuild: number; publicAreaBuild: number; rentCashMonths: number;
  companySetup: number; openingSetup: number; operatingReserve: number; refundReserve: number;
  foreignHours: number; foreignPay: number; chineseHours: number; chinesePay: number; courseRevenuePerHour: number;
  operatingDays: number; weekendDays: number; rentalHoursPerCourtDay: number; eveningShare: number;
  semiWeekdayDay: number; semiWeekdayEvening: number; semiWeekendDay: number; semiWeekendEvening: number;
  outdoorWeekdayDay: number; outdoorWeekdayEvening: number; outdoorWeekendDay: number; outdoorWeekendEvening: number;
  paymentFeeRate: number; frontDeskOps: number; storeManager: number; cleaner: number;
  equipmentAnnual: number; maintenanceAnnual: number; marketingAnnual: number; eventsAnnual: number;
  lampsPerCourt: number; lampPowerWatts: number; lightHoursPerDay: number; electricityRate: number; otherElectricityMonthly: number;
};

const SCENARIOS: Scenario[] = [
  { id: "confirmed", number: "CONFIRMED", name: "8.3亩·7片场", nameEn: "8.3 mu · 7 courts", short: "已明确方案", shortEn: "Confirmed plan", halfCourts: 6, outdoorCourts: 1, landRatio: 1 },
];

const DEFAULTS: ModelInputs = {
  landMu: 8.3, rentPerMuYear: 80_000, halfCourtBuild: 450_000, outdoorTotalBuild: 100_000, publicAreaBuild: 600_000, rentCashMonths: 6,
  companySetup: 37_000, openingSetup: 40_000, operatingReserve: 1_400_000, refundReserve: 100_000,
  foreignHours: 150, foreignPay: 250, chineseHours: 60, chinesePay: 220, courseRevenuePerHour: 700,
  operatingDays: 30, weekendDays: 8, rentalHoursPerCourtDay: 6, eveningShare: 50,
  semiWeekdayDay: 90, semiWeekdayEvening: 130, semiWeekendDay: 130, semiWeekendEvening: 200,
  outdoorWeekdayDay: 60, outdoorWeekdayEvening: 100, outdoorWeekendDay: 100, outdoorWeekendEvening: 150,
  paymentFeeRate: 0.6, frontDeskOps: 8_500, storeManager: 10_000, cleaner: 5_000,
  equipmentAnnual: 175_000, maintenanceAnnual: 100_000, marketingAnnual: 65_000, eventsAnnual: 125_000,
  lampsPerCourt: 8, lampPowerWatts: 200, lightHoursPerDay: 5, electricityRate: 1.2, otherElectricityMonthly: 1_000,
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
  const [activeId, setActiveId] = useState<ScenarioId>("confirmed");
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
    const courtConstruction = scenario.halfCourts * inputs.halfCourtBuild + (scenario.outdoorCourts > 0 ? inputs.outdoorTotalBuild : 0);
    const construction = courtConstruction + inputs.publicAreaBuild;
    const personnelOverhead = inputs.frontDeskOps + inputs.storeManager + inputs.cleaner;
    const annualOperatingBudget = inputs.equipmentAnnual + inputs.maintenanceAnnual + inputs.marketingAnnual + inputs.eventsAnnual;
    const lightingKwh = courtCount * inputs.lampsPerCourt * inputs.lampPowerWatts / 1_000 * inputs.lightHoursPerDay * inputs.operatingDays * 1.05;
    const lightingElectricityCost = lightingKwh * inputs.electricityRate;
    const electricityMonthly = lightingElectricityCost + inputs.otherElectricityMonthly;
    const operatingOverhead = personnelOverhead + annualOperatingBudget / 12 + electricityMonthly;
    const paymentFee = revenue * inputs.paymentFeeRate / 100;
    const preBonusSurplus = revenue - monthlyRent - coachCost - operatingOverhead - paymentFee;
    const coachBonus = calculateCoachBonus(preBonusSurplus);
    const net = preBonusSurplus - coachBonus;
    // The operating reserve is an editable plan-level input.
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
    return { ...scenario, courtCount, chineseCoachCount, coachingHours, coachCost, courseRevenue, semiRentalHours, outdoorRentalHours, semiRentalRevenue, outdoorRentalRevenue, rentalRevenue, revenue, annualRent, monthlyRent, courtConstruction, construction, personnelOverhead, annualOperatingBudget, lightingKwh, lightingElectricityCost, electricityMonthly, operatingOverhead, paymentFee, coachBonus, net, rentCash, scenarioOperatingReserve, nonConstructionStartup, initialInvestment, staticPayback, practicalPayback, cashAt36, margin: revenue > 0 ? net / revenue * 100 : 0 };
  }), [inputs, deductCoaching]);

  const active = models.find((model) => model.id === activeId) ?? models[0];
  const reset = () => { setInputs({ ...DEFAULTS }); setActiveId("confirmed"); setDeductCoaching(true); };

  return <main lang={lang === "zh" ? "zh-CN" : "en"}>
    <header className="topbar"><a className="brand" href="#top"><span className="brand-mark"/>JIANGQIAO <em>COURTS</em></a><div className="topbar-actions"><div className="language-toggle"><button className={lang === "zh" ? "active" : ""} onClick={() => setLang("zh")} type="button">中文</button><button className={lang === "en" ? "active" : ""} onClick={() => setLang("en")} type="button">English</button></div><button className="reset-button" onClick={reset} type="button">↻ {t("恢复默认", "Reset")}</button></div></header>

    <section className="hero" id="top"><div className="eyebrow"><span/> {t("上海江桥 · 已明确建设方案", "JIANGQIAO, SHANGHAI · CONFIRMED PLAN")}</div><h1>{t("8.3亩·7片场，", "8.3 mu · 7 courts,")}<br/><em>{t("运营预算已纳入。", "operating budget included.")}</em></h1><p>{t("6片半室内＋1片全室外的单一方案模型。运营方人员、器材、维护、推广、活动及暂估电费均已拆成可修改参数。", "A single-plan model for six semi-indoor and one outdoor court. Operator staffing, equipment, maintenance, marketing, events and provisional electricity are all editable.")}</p><div className="hero-facts"><span><b>{number.format(inputs.landMu)} {t("亩", "mu")}</b>{t("完整用地", "site area")}</span><span><b>{active.courtCount} {t("片", "courts")}</b>{t("6半室内＋1室外", "6 semi + 1 outdoor")}</span><span><b>{yuan(active.annualRent)}</b>{t("年租金", "annual rent")}</span><span><b>{yuan(active.construction)}</b>{t("总建造投入", "total construction")}</span></div></section>

    <section className="scenario-picker"><div className="section-heading"><div><span>01</span><h2>{t("已明确方案", "Confirmed plan")}</h2></div><p>{t("6片半室内＋1片全室外", "Six semi-indoor + one outdoor court")}</p></div><div className="scenario-cards single">{models.map((model) => <button className="active" key={model.id} type="button"><div className="scenario-top"><span>{model.number}</span><small>{t(model.short, model.shortEn)}</small></div><h3>{t(model.name, model.nameEn)}</h3><div className="court-icons">{Array.from({ length: model.halfCourts }).map((_, i) => <i className="semi" key={`s${i}`}/>)}{Array.from({ length: model.outdoorCourts }).map((_, i) => <i className="outdoor" key={`o${i}`}/>)}</div><dl><div><dt>{t("总启动资金", "Total start-up")}</dt><dd>{wan(model.initialInvestment, lang)}</dd></div><div><dt>{t("成熟月现金流", "Mature cash flow")}</dt><dd>{yuan(model.net)}</dd></div></dl><strong>{t("预计实际回本", "Practical payback")} · {months(model.practicalPayback, lang)}</strong></button>)}</div></section>

    <section className="results-workspace"><div className="result-hero"><div className="result-head"><span>{t(active.name, active.nameEn)}</span><i><b/>{t("实时计算", "LIVE MODEL")}</i></div><p>{t("预计实际回本周期 · 含6个月爬坡", "Estimated practical payback · six-month ramp included")}</p><h2>{months(active.practicalPayback, lang)}</h2><div className="primary-metric"><span>{t("成熟月经营现金流", "Mature monthly operating cash flow")}</span><strong>{active.net >= 0 ? "+" : "−"}{yuan(Math.abs(active.net))}</strong><small>{t("经营利润率", "Operating margin")} {number.format(active.margin)}%</small></div><div className="result-grid"><div><span>{t("总启动资金", "Total start-up")}</span><b>{wan(active.initialInvestment, lang)}</b></div><div><span>{t("成熟月收入", "Mature revenue")}</span><b>{yuan(active.revenue)}</b></div><div><span>{t("成熟期静态回本", "Static payback")}</span><b>{months(active.staticPayback, lang)}</b></div><div><span>{t("36个月累计现金", "Cash at month 36")}</span><b className={active.cashAt36 < 0 ? "negative" : ""}>{yuan(active.cashAt36)}</b></div></div></div>
      <div className="cash-waterfall"><div className="section-heading light"><div><span>02</span><h2>{t("成熟月现金流", "Mature monthly cash flow")}</h2></div></div><div className="waterfall-row positive"><span>{t("课程收入", "Coaching revenue")}</span><b>+{yuan(active.courseRevenue)}</b><small>{number.format(active.coachingHours)}h × {yuan(inputs.courseRevenuePerHour)}</small></div><div className="waterfall-row positive"><span>{t("订场收入", "Court rental revenue")}</span><b>+{yuan(active.rentalRevenue)}</b><small>{t("按场型与时段价格", "By court type and time band")}</small></div><div className="waterfall-row"><span>{t("土地月租", "Monthly land rent")}</span><b>−{yuan(active.monthlyRent)}</b><small>{number.format(inputs.landMu * active.landRatio)} {t("亩", "mu")}</small></div><div className="waterfall-row"><span>{t("教练课时成本", "Coach session pay")}</span><b>−{yuan(active.coachCost)}</b><small>1 {t("外教", "foreign")} + {active.chineseCoachCount} {t("中教", "Chinese")}</small></div><div className="waterfall-row"><span>{t("其他运营成本", "Other operating costs")}</span><b>−{yuan(active.operatingOverhead)}</b><small>{t("人员、保洁、维护、水电", "Staff, cleaning, maintenance, utilities")}</small></div><div className="waterfall-row"><span>{t("收款手续费", "Payment fee")}</span><b>−{yuan(active.paymentFee)}</b><small>{number.format(inputs.paymentFeeRate)}%</small></div><div className="waterfall-row"><span>{t("经营结余奖", "Operating surplus bonus")}</span><b>−{yuan(active.coachBonus)}</b><small>{t("5.4万元起算，5%/7%/10%", "5%/7%/10% above RMB 54k")}</small></div><div className="waterfall-total"><span>{t("月净现金流", "Monthly net cash")}</span><strong>{yuan(active.net)}</strong></div></div></section>

    <section className="inputs-section"><div className="section-heading"><div><span>03</span><h2>{t("教练与课程参数", "Coaching & course inputs")}</h2></div><p>{t("默认1名外教＋6名中教", "Default: one foreign + six Chinese coaches")}</p></div><div className="input-grid"><NumericField hint={t("目前唯一外教；当前方案固定配置", "The current plan includes one foreign coach")} label={t("外教月课时", "Foreign coach hours/month")} onChange={(v) => update("foreignHours", v)} step={10} suffix="h" value={inputs.foreignHours}/><NumericField hint={t("外教实际课时成本", "Foreign coach session cost")} label={t("外教课时费", "Foreign coach pay")} onChange={(v) => update("foreignPay", v)} step={10} suffix={t("元/h", "RMB/h")} value={inputs.foreignPay}/><NumericField hint={t("6名中教，每人默认60小时", "Six Chinese coaches, 60 hours each by default")} label={t("每名中教月课时", "Hours per Chinese coach")} onChange={(v) => update("chineseHours", v)} step={10} suffix="h" value={inputs.chineseHours}/><NumericField hint={t("区别于外教250元/小时", "Different from foreign coach at RMB 250/h")} label={t("中教课时费", "Chinese coach pay")} onChange={(v) => update("chinesePay", v)} step={10} suffix={t("元/h", "RMB/h")} value={inputs.chinesePay}/><NumericField hint={t("默认：50%私教500元/h＋50%六人团课900元/h", "Default: 50% private at 500/h + 50% group at 900/h")} label={t("平均课程实收", "Average coaching receipts")} onChange={(v) => update("courseRevenuePerHour", v)} step={10} suffix={t("元/教练h", "RMB/coach-h")} value={inputs.courseRevenuePerHour}/><NumericField hint={t("全部收入统一扫码入账", "All receipts through the payment account")} label={t("收钱吧手续费率", "Payment fee rate")} max={5} onChange={(v) => update("paymentFeeRate", v)} step={0.1} suffix="%" value={inputs.paymentFeeRate}/></div><div className="coach-summary"><div><span>{t("当前方案教练", "Plan coaches")}</span><strong>1 {t("外教", "foreign")} + {active.chineseCoachCount} {t("中教", "Chinese")}</strong></div><div><span>{t("成熟月总课时", "Mature coach-hours")}</span><strong>{number.format(active.coachingHours)}h</strong></div><div><span>{t("教练月成本", "Monthly coach pay")}</span><strong>{yuan(active.coachCost)}</strong></div><div><span>{t("课程月收入", "Monthly coaching revenue")}</span><strong>{yuan(active.courseRevenue)}</strong></div></div></section>

    <section className="rental-section"><div className="section-heading"><div><span>04</span><h2>{t("订场收入模型", "Court rental model")}</h2></div><p>{t("工作日22天、周末8天为默认值", "Default: 22 weekdays and 8 weekend days")}</p></div><div className="rental-controls"><NumericField hint={t("半室内与室外使用同一目标时长", "Same target across court types")} label={t("每片日均订场/占用", "Hours per court/day")} max={24} onChange={(v) => update("rentalHoursPerCourtDay", v)} step={0.5} suffix="h" value={inputs.rentalHoursPerCourtDay}/><NumericField hint={t("区分白天与17点后价格", "Splits daytime and after-5pm pricing")} label={t("晚间时段占比", "Evening share")} max={100} onChange={(v) => update("eveningShare", v)} suffix="%" value={inputs.eveningShare}/><NumericField hint={t("默认自然月30天", "Default calendar month: 30 days")} label={t("每月营业天数", "Operating days/month")} max={31} onChange={(v) => update("operatingDays", v)} suffix={t("天", "days")} value={inputs.operatingDays}/><NumericField hint={t("其余自动作为工作日", "Remaining days are weekdays")} label={t("其中周末天数", "Weekend days/month")} max={31} onChange={(v) => update("weekendDays", v)} suffix={t("天", "days")} value={inputs.weekendDays}/></div><div className="occupancy-switch"><div><strong>{t("6小时口径", "Meaning of the 6-hour input")}</strong><p>{t("默认先从可售时长中扣除上课时间，避免重复计算。", "Coaching hours are deducted from rentable hours by default.")}</p></div><div><button className={deductCoaching ? "active" : ""} onClick={() => setDeductCoaching(true)} type="button">{t("总占用6h：扣课时", "6h total: deduct coaching")}</button><button className={!deductCoaching ? "active" : ""} onClick={() => setDeductCoaching(false)} type="button">{t("净订场6h：不扣课时", "6h net rental: no deduction")}</button></div></div><div className="price-matrix"><div className="price-group"><div className="price-title"><span className="court-type semi"/><strong>{t("半室内", "Semi-indoor")}</strong></div><PriceField label={t("工作日白天", "Weekday daytime")} onChange={(v) => update("semiWeekdayDay", v)} value={inputs.semiWeekdayDay}/><PriceField label={t("工作日17点后", "Weekday after 5pm")} onChange={(v) => update("semiWeekdayEvening", v)} value={inputs.semiWeekdayEvening}/><PriceField label={t("周末白天", "Weekend daytime")} onChange={(v) => update("semiWeekendDay", v)} value={inputs.semiWeekendDay}/><PriceField label={t("周末17点后", "Weekend after 5pm")} onChange={(v) => update("semiWeekendEvening", v)} value={inputs.semiWeekendEvening}/></div><div className="price-group"><div className="price-title"><span className="court-type outdoor"/><strong>{t("室外", "Outdoor")}</strong></div><PriceField label={t("工作日白天", "Weekday daytime")} onChange={(v) => update("outdoorWeekdayDay", v)} value={inputs.outdoorWeekdayDay}/><PriceField label={t("工作日17点后", "Weekday after 5pm")} onChange={(v) => update("outdoorWeekdayEvening", v)} value={inputs.outdoorWeekdayEvening}/><PriceField label={t("周末白天", "Weekend daytime")} onChange={(v) => update("outdoorWeekendDay", v)} value={inputs.outdoorWeekendDay}/><PriceField label={t("周末17点后", "Weekend after 5pm")} onChange={(v) => update("outdoorWeekendEvening", v)} value={inputs.outdoorWeekendEvening}/></div></div><div className="rental-result"><div><span>{t("半室内可售订场", "Semi-indoor rental")}</span><strong>{number.format(active.semiRentalHours)}h · {yuan(active.semiRentalRevenue)}</strong></div><div><span>{t("室外可售订场", "Outdoor rental")}</span><strong>{number.format(active.outdoorRentalHours)}h · {yuan(active.outdoorRentalRevenue)}</strong></div><div><span>{t("订场收入合计", "Total rental revenue")}</span><strong>{yuan(active.rentalRevenue)}</strong></div></div></section>

    <section className="budget-section"><div className="section-heading"><div><span>05</span><h2>{t("建造、租金与启动资金", "Build, rent & start-up capital")}</h2></div><p>{t("所有金额均可修改", "Every amount is editable")}</p></div><div className="input-grid budget-inputs"><NumericField hint={t("当前已明确使用8.3亩", "Confirmed site area: 8.3 mu")} label={t("用地面积", "Site area")} onChange={(v) => update("landMu", v)} step={0.1} suffix={t("亩", "mu")} value={inputs.landMu}/><NumericField hint={t("当前江桥报价", "Current Jiangqiao quote")} label={t("每亩年租金", "Annual rent per mu")} onChange={(v) => update("rentPerMuYear", v)} step={1_000} suffix={t("元", "RMB")} value={inputs.rentPerMuYear}/><NumericField hint={t("6片半室内；每片45万元", "Six semi-indoor courts; RMB 450k each")} label={t("半室内单片建造", "Semi-indoor build/court")} onChange={(v) => update("halfCourtBuild", v)} step={10_000} suffix={t("元", "RMB")} value={inputs.halfCourtBuild}/><NumericField hint={t("沿用原3片30万元的单片口径，可修改", "One-court allowance derived from the prior RMB 300k/3 quote")} label={t("1片室外总造价", "One outdoor court total")} onChange={(v) => update("outdoorTotalBuild", v)} step={10_000} suffix={t("元", "RMB")} value={inputs.outdoorTotalBuild}/><NumericField hint={t("公共区域、接待、更衣及配套的建造预留", "Allowance for reception, changing and shared facilities")} label={t("公共区域建造", "Public-area construction")} onChange={(v) => update("publicAreaBuild", v)} step={10_000} suffix={t("元", "RMB")} value={inputs.publicAreaBuild}/><NumericField hint={t("押金＋预付租金占用月数", "Deposit and prepaid-rent months")} label={t("租金资金占用", "Rent cash months")} max={24} onChange={(v) => update("rentCashMonths", v)} suffix={t("个月", "months")} value={inputs.rentCashMonths}/><NumericField hint={t("公司、合同与外教手续", "Company, contracts and foreign-coach procedures")} label={t("公司及手续", "Company & procedures")} onChange={(v) => update("companySetup", v)} step={1_000} suffix={t("元", "RMB")} value={inputs.companySetup}/><NumericField hint={t("筹备人员、耗材及机动金", "Setup staff, stock and contingency")} label={t("开业筹备", "Opening setup")} onChange={(v) => update("openingSetup", v)} step={1_000} suffix={t("元", "RMB")} value={inputs.openingSetup}/><NumericField hint={t("沿用每片20万元比例：7片×20万元", "Carried forward at RMB 200k per court: 7 × RMB 200k")} label={t("运营资金储备", "Operating reserve")} onChange={(v) => update("operatingReserve", v)} step={10_000} suffix={t("元", "RMB")} value={inputs.operatingReserve}/><NumericField hint={t("会员退款与退出准备", "Member refund and exit reserve")} label={t("退款准备金", "Refund reserve")} onChange={(v) => update("refundReserve", v)} step={10_000} suffix={t("元", "RMB")} value={inputs.refundReserve}/></div><div className="budget-breakdown"><div><span>{t("球场建造", "Court construction")}</span><strong>{yuan(active.courtConstruction)}</strong><small>{active.halfCourts} × {yuan(inputs.halfCourtBuild)} + {yuan(inputs.outdoorTotalBuild)}</small></div><div><span>{t("公共区域建造", "Public-area construction")}</span><strong>{yuan(inputs.publicAreaBuild)}</strong><small>{t("当前预设60万元，可修改", "Default RMB 600k; editable")}</small></div><div><span>{t("租金资金占用", "Rent cash tied up")}</span><strong>{yuan(active.rentCash)}</strong><small>{yuan(active.monthlyRent)} × {inputs.rentCashMonths}</small></div><div><span>{t("公司、开业与两项储备", "Company, opening & reserves")}</span><strong>{yuan(active.nonConstructionStartup)}</strong><small>{t(`其中运营储备${wan(active.scenarioOperatingReserve, lang)}`, `Including operating reserve of ${wan(active.scenarioOperatingReserve, lang)}`)}</small></div><div className="total"><span>{t("总启动资金", "Total start-up capital")}</span><strong>{yuan(active.initialInvestment)}</strong><small>{t("按投资资金全部收回计算回本", "Payback recovers all invested capital")}</small></div></div></section>

    <section className="ops-section"><div className="section-heading"><div><span>06</span><h2>{t("运营方预算", "Operator budget")}</h2></div><p>{t("电费按灯具负荷自动计算", "Power cost calculated from lighting load")}</p></div><div className="input-grid"><NumericField hint={t("报价8,500元/月，注明含社保；需确认是否为企业总成本", "Quoted at RMB 8,500/mo including social insurance; confirm total employer cost")} label={t("运营（含前台）", "Operations / front desk")} onChange={(v) => update("frontDeskOps", v)} step={500} suffix={t("元/月", "RMB/mo")} value={inputs.frontDeskOps}/><NumericField hint={t("报价10,000元/月，注明含社保；与股东负责运营可能重叠", "Quoted at RMB 10,000/mo including social insurance; may overlap with shareholder management")} label={t("运营（含店长）", "Operations / manager")} onChange={(v) => update("storeManager", v)} step={500} suffix={t("元/月", "RMB/mo")} value={inputs.storeManager}/><NumericField hint={t("退休人员5,000元/月；另需确认意外险和替班", "Retiree at RMB 5,000/mo; accident cover and relief shifts not included")} label={t("全职保洁", "Full-time cleaner")} onChange={(v) => update("cleaner", v)} step={500} suffix={t("元/月", "RMB/mo")} value={inputs.cleaner}/><NumericField hint={t("15–20万元/年取中值；应拆分球车、球、器材和保险", "Midpoint of RMB 150–200k/year; split carts, balls, equipment and insurance")} label={t("器材及场地保险", "Equipment & venue insurance")} onChange={(v) => update("equipmentAnnual", v)} step={5_000} suffix={t("元/年", "RMB/year")} value={inputs.equipmentAnnual}/><NumericField hint={t("运营方报价10万元/年；约占总建造投入2.9%", "Operator quote: RMB 100k/year; about 2.9% of construction")} label={t("场地及顶棚维护", "Court & roof maintenance")} onChange={(v) => update("maintenanceAnnual", v)} step={5_000} suffix={t("元/年", "RMB/year")} value={inputs.maintenanceAnnual}/><NumericField hint={t("5–8万元/年取中值", "Midpoint of RMB 50–80k/year")} label={t("线上线下推广", "Online/offline marketing")} onChange={(v) => update("marketingAnnual", v)} step={5_000} suffix={t("元/年", "RMB/year")} value={inputs.marketingAnnual}/><NumericField hint={t("10–15万元/年取中值；若活动收费，应按净成本填入", "Midpoint of RMB 100–150k/year; use net cost if events earn revenue")} label={t("赛事活动及物料", "Events & materials")} onChange={(v) => update("eventsAnnual", v)} step={5_000} suffix={t("元/年", "RMB/year")} value={inputs.eventsAnnual}/><NumericField hint={t("常规训练/商业订场按每片8盏LED", "Standard training/commercial default: 8 LED fixtures per court")} label={t("每片灯具数量", "Fixtures per court")} onChange={(v) => update("lampsPerCourt", v)} step={1} suffix={t("盏", "fixtures")} value={inputs.lampsPerCourt}/><NumericField hint={t("默认采用200W LED球场灯", "Default 200W LED sports fixture")} label={t("单灯额定功率", "Power per fixture")} onChange={(v) => update("lampPowerWatts", v)} step={10} suffix="W" value={inputs.lampPowerWatts}/><NumericField hint={t("按你的最新口径：每天开灯5小时", "Latest confirmed assumption: five lighting hours per day")} label={t("每天开灯时长", "Lighting hours/day")} max={24} onChange={(v) => update("lightHoursPerDay", v)} step={0.5} suffix={t("小时", "hours")} value={inputs.lightHoursPerDay}/><NumericField hint={t("考虑球场主要在峰时段开灯，暂按综合1.20元/度", "Provisional all-in rate of RMB 1.20/kWh for mostly peak-hour use")} label={t("工商业综合电价", "Commercial electricity rate")} onChange={(v) => update("electricityRate", v)} step={0.05} suffix={t("元/度", "RMB/kWh")} value={inputs.electricityRate}/><NumericField hint={t("前台、网络、热水及其他设备暂列1,000元/月", "Front desk, network, hot water and other equipment provision")} label={t("公共及设备电费", "Other electricity")} onChange={(v) => update("otherElectricityMonthly", v)} step={100} suffix={t("元/月", "RMB/mo")} value={inputs.otherElectricityMonthly}/></div><div className="ops-formula"><span>{t("人员", "Personnel")} <b>{yuan(active.personnelOverhead)}</b></span><i>＋</i><span>{t("年度预算月均", "Annual budget / 12")} <b>{yuan(active.annualOperatingBudget / 12)}</b></span><i>＋</i><span>{t("电费", "Power")} <b>{number.format(active.lightingKwh)} kWh · {yuan(active.electricityMonthly)}</b></span><i>＝</i><strong>{yuan(active.operatingOverhead)}</strong></div></section>

    <section className="assumptions-section"><div><b>01</b><strong>{t("1片室外暂按10万元", "Outdoor court provision: RMB 100k")}</strong><p>{t("由原“3片室外合计30万元”折算；真实报价可在启动资金区直接修改。", "Derived from the prior RMB 300k quote for three courts; replace with the actual quote.")}</p></div><div><b>02</b><strong>{t("运营预算替换旧杂费", "Operator budget replaces old overhead")}</strong><p>{t("人员、保洁、维护、推广和物料不再与旧版共同固定运营费重复叠加。", "Staff, cleaning, maintenance, marketing and materials are not double-counted with the old overhead allowance.")}</p></div><div><b>03</b><strong>{t("灯光电费按负荷计算", "Lighting cost uses connected load")}</strong><p>{t("默认7片×8盏×200W×5小时×30天，并加5%驱动损耗；综合电价暂按1.20元/度。", "Default: 7 courts × 8 fixtures × 200W × 5h × 30 days, plus 5% driver loss; provisional all-in rate RMB 1.20/kWh.")}</p></div><div><b>04</b><strong>{t("默认扣除上课占场", "Coaching occupancy deducted")}</strong><p>{t("510个教练小时不会再次计算订场收入。课程平均实收仍按700元/教练小时，可修改。", "The 510 coach-hours cannot also earn rental revenue. Average coaching receipts remain editable at RMB 700/coach-hour.")}</p></div></section>
    <footer><p>{t("江桥8.3亩、7片场方案：6片半室内＋1片室外。运营方预算按区间中值并入；灯光电费现按灯具数量、功率、每天5小时和工商业综合电价计算。", "Confirmed 8.3-mu Jiangqiao plan: six semi-indoor plus one outdoor court. Operator ranges use midpoints; lighting electricity now derives from fixture count, wattage, five hours per day and the commercial tariff.")}</p><span>JIANGQIAO 7-COURT MODEL · 2026</span></footer>
  </main>;
}
