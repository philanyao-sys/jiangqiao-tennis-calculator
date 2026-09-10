"use client";

import { useState } from "react";

const DEFAULTS = {
  rent: 145_544,
  otherCosts: 201_817,
  rentCashMonths: 6,
  operatingReserve: 800_000,
  refundReserve: 100_000,
  coachingHours: 600,
  courseRate: 500,
  coachHourlyPay: 250,
  groupClassShare: 50,
  groupStudentPrice: 300,
  groupSize: 6,
  groupSessionHours: 2,
  paymentFeeRate: 0.6,
  surplusFloor: 54_000,
  operatingDays: 30,
  openingHours: 14,
  courtCount: 4,
  courtDayRevenue: 1_050,
  redundancyRate: 10,
};

const BASE_CONSTRUCTION_ROWS = [
  { item: "清场、垃圾外运", itemEn: "Site clearing and waste removal", basis: "已获报价", basisEn: "Quoted amount", cost: 30_000 },
  { item: "测量排布、地面及机电检测", itemEn: "Layout, floor and MEP surveys", basis: "签约前尽调；待检测报价", basisEn: "Pre-lease due diligence; quote pending", cost: 30_000 },
  { item: "基层打磨、裂缝修补、局部找平", itemEn: "Floor grinding, crack repair and local levelling", basis: "现有地坪通过检测", basisEn: "If the existing slab passes inspection", cost: 60_000, floor: true },
  { item: "四片场丙烯酸面层", itemEn: "Acrylic surfacing for four courts", basis: "2,400㎡ × 50元", basisEn: "2,400 sqm × RMB 50", cost: 120_000 },
  { item: "网球专项灯具", itemEn: "Tennis-specific lighting", basis: "已获6万元报价；确认线缆/高空安装边界", basisEn: "RMB 60k quote; confirm cabling/high-access scope", cost: 60_000 },
  { item: "8台10匹空调", itemEn: "Eight 10-HP air-conditioning units", basis: "按批注25万减9万；16万元为目标价，待设备及安装报价", basisEn: "RMB 250k less RMB 90k per markup; RMB 160k target pending equipment and installation quote", cost: 160_000 },
  { item: "球网柱、隔网、背景网及柱体软包", itemEn: "Nets, posts, dividers, backdrops and column padding", basis: "按批注7万减2万；四片场目标配置", basisEn: "RMB 70k less RMB 20k per markup; target four-court package", cost: 50_000 },
  { item: "主干配电、线缆及冷凝水补充", itemEn: "Supplementary main power, cabling and condensate drainage", basis: "按批注8万减2万；仅计灯光/空调报价未覆盖部分", basisEn: "RMB 80k less RMB 20k per markup; only scope excluded from lighting/AC quotes", cost: 60_000 },
  { item: "循环风扇、屋面热气分层与遮光", itemEn: "Circulation fans, heat stratification and shading", basis: "高挑空厂房必要项", basisEn: "Required for a high-bay warehouse", cost: 75_000 },
  { item: "500㎡公共区轻装修", itemEn: "Light fit-out of 500 sqm common area", basis: "按批注23.5万减5万；按平面图列工程量报价", basisEn: "RMB 235k less RMB 50k per markup; obtain quantity-based quote from plan", cost: 185_000 },
  { item: "消防、疏散、应急照明局部整改", itemEn: "Local fire, egress and emergency lighting works", basis: "暂估；先取得消防现状意见", basisEn: "Allowance; obtain existing fire-status review first", cost: 80_000 },
  { item: "监控、门禁、网络、音响", itemEn: "CCTV, access control, network and audio", basis: "暂估；按设备清单询价", basisEn: "Allowance; quote against an equipment schedule", cost: 30_000 },
  { item: "施工设计及项目协调", itemEn: "Construction design and project coordination", basis: "施工阶段服务，不重复签约前检测", basisEn: "Delivery-stage service; separate from due diligence", cost: 20_000 },
  { item: "工程预备金", itemEn: "Construction contingency", basis: "按批注11万减1万；风险准备，不是必然支出", basisEn: "RMB 110k less RMB 10k per markup; risk reserve, not committed spend", cost: 100_000 },
];

const MONTHLY_COST_GROUPS = [
  {
    group: "教练团队", groupEn: "Coaching team",
    subtotal: 158_060,
    rows: [
      { item: "4名教练课时结算", itemEn: "Session pay for four coaches", basis: "600小时 × 已沟通250元；不含底薪", basisEn: "600 hours × discussed RMB 250; no base salary", status: "已沟通待签约", statusEn: "DISCUSSED; CONTRACT PENDING", cost: 150_000 },
      { item: "教练经营结余奖", itemEn: "Coach operating-surplus bonus", basis: "超过5.4万元最低盈余线后按5%/7%/10%累进", basisEn: "Progressive 5%/7%/10% above the RMB 54k retained-surplus floor", status: "公式联动", statusEn: "AUTO FORMULA", cost: 0 },
    ],
  },
  {
    group: "水电与制冷", groupEn: "Utilities and cooling",
    subtotal: 9_500,
    rows: [
      { item: "空调电费（全年均摊）", itemEn: "AC electricity (annualised)", basis: "暂按8–10月各1.8万元÷12", basisEn: "Provisional: RMB 18k in Aug–Oct ÷ 12", status: "待功率实测", statusEn: "METER TEST", cost: 4_500 },
      { item: "四片场灯光电费", itemEn: "Four-court lighting electricity", basis: "暂按灯具功率与营业时长预留", basisEn: "Allowance pending fixture load and hours", status: "待灯具清单", statusEn: "FIXTURE LIST", cost: 3_000 },
      { item: "公共区、水费及循环风扇", itemEn: "Common area, water and circulation fans", basis: "暂估，不再另列基础电费", basisEn: "Allowance; no separate base-power buffer", status: "待物业账单", statusEn: "UTILITY BILL", cost: 2_000 },
    ],
  },
  {
    group: "现场运营人员", groupEn: "On-site operations",
    subtotal: 16_000,
    rows: [
      { item: "股东运营值班补贴", itemEn: "Shareholder operations allowance", basis: "用户确认上限5,000元/月", basisEn: "User-confirmed cap of RMB 5,000/month", status: "已确认上限", statusEn: "CONFIRMED CAP", cost: 5_000 },
      { item: "兼职销售、客服及高峰支援", itemEn: "Part-time sales, service and peak support", basis: "合并原高峰支援，避免重复计人", basisEn: "Peak support merged to avoid double-counting", status: "待排班报价", statusEn: "STAFF QUOTE", cost: 6_000 },
      { item: "日常保洁", itemEn: "Routine cleaning", basis: "球场及500㎡公共区", basisEn: "Courts and 500 sqm common area", status: "待保洁报价", statusEn: "CLEANING QUOTE", cost: 5_000 },
    ],
  },
  {
    group: "获客与销售", groupEn: "Marketing and sales",
    subtotal: 6_000,
    rows: [
      { item: "线上投放与内容制作", itemEn: "Online ads and content production", basis: "成熟期月度控制额；不含开业推广", basisEn: "Mature-month cap; excludes launch campaign", status: "待获客验证", statusEn: "CAC TEST", cost: 3_000 },
      { item: "转介绍、公开课与活动", itemEn: "Referrals, open classes and events", basis: "成熟期活动预算", basisEn: "Mature-month activity allowance", status: "待获客验证", statusEn: "CAC TEST", cost: 3_000 },
    ],
  },
  {
    group: "系统与收款", groupEn: "Systems and payments",
    subtotal: 3_957,
    rows: [
      { item: "韵动吧、会员与通信工具", itemEn: "Yundongba, membership and communication tools", basis: "暂留1,000元；以平台合同替换", basisEn: "RMB 1,000 allowance; replace with contract", status: "待平台报价", statusEn: "PLATFORM QUOTE", cost: 1_000 },
      { item: "收钱吧扫码手续费", itemEn: "Shouqianba QR payment fee", basis: "全部收入 × 可修改手续费率", basisEn: "All revenue × editable processing rate", status: "公式联动", statusEn: "AUTO FORMULA", cost: 0 },
    ],
  },
  {
    group: "耗材与维护", groupEn: "Consumables and maintenance",
    subtotal: 6_000,
    rows: [
      { item: "训练球及日常耗材", itemEn: "Training balls and daily supplies", basis: "暂留3,000元；按首月领用核销", basisEn: "RMB 3,000 allowance; verify from month-one usage", status: "待领用数据", statusEn: "USAGE DATA", cost: 3_000 },
      { item: "场地、灯光、空调维护金", itemEn: "Court, lighting and AC maintenance reserve", basis: "月度维修准备，不与施工预备金重复", basisEn: "Operating repairs; separate from construction contingency", status: "暂估准备金", statusEn: "RESERVE", cost: 3_000 },
    ],
  },
  {
    group: "行政与风险", groupEn: "Administration and risk",
    subtotal: 6_100,
    rows: [
      { item: "代理记账与申报", itemEn: "Bookkeeping and tax filing", basis: "暂留800元；以服务合同替换", basisEn: "RMB 800 allowance; replace with contract", status: "待财税报价", statusEn: "ACCOUNTING QUOTE", cost: 800 },
      { item: "公众责任险及财产险摊销", itemEn: "Public liability and property insurance", basis: "暂按1.2万元/年", basisEn: "Provisional RMB 12k/year", status: "待保单报价", statusEn: "INSURANCE QUOTE", cost: 1_000 },
      { item: "办公、银行及行政杂费", itemEn: "Office, banking and admin expenses", basis: "仅保留必要杂费", basisEn: "Essential overhead only", status: "暂估", statusEn: "ALLOWANCE", cost: 500 },
      { item: "税费模型预留", itemEn: "Tax provision in model", basis: "按用户当前测算口径设为0；实际申报另行处理", basisEn: "Set to zero under the current user model; actual filings handled separately", status: "用户指定为0", statusEn: "USER-SET ZERO", cost: 0 },
    ],
  },
];

const INITIAL_MONTHLY_COSTS = Object.fromEntries(
  MONTHLY_COST_GROUPS.flatMap((group) => group.rows.map((row) => [row.item, row.cost])),
) as Record<string, number>;

const STARTUP_COST_GROUPS = [
  {
    id: "company",
    title: "公司、合同及人员手续",
    titleEn: "Company, contracts and personnel",
    rows: [
      { id: "company_setup", item: "公司注册、刻章、银行及账户开通", itemEn: "Company registration, chops, banking and account setup", basis: "一次性行政预算；待服务报价", basisEn: "One-off admin allowance; service quote pending", cost: 5_000 },
      { id: "shareholder_docs", item: "AI起草中英股东协议、章程、归属、回购及控制权文件", itemEn: "AI-drafted bilingual shareholder agreement, articles, vesting, buyback and control documents", basis: "AI完成初稿；仅预留一次定向律师复核", basisEn: "AI prepares the first draft; allowance only for one targeted legal review", cost: 5_000 },
      { id: "employment_ip", item: "AI起草劳动/合作、薪酬、IP、肖像及客户归属文件", itemEn: "AI-drafted employment/cooperation, pay, IP, image and client-ownership documents", basis: "使用精简模板；仅预留关键条款复核", basisEn: "Lean templates; allowance only for review of key clauses", cost: 2_000 },
      { id: "foreign_coach_review", item: "外教工作许可、居留及任职合规核查/代办", itemEn: "Foreign-coach work permit, residence and role compliance review/agency", basis: "外教已在沪工作；先核实现有许可是否需变更", basisEn: "Coach already works in Shanghai; first confirm whether current permits require changes", cost: 15_000 },
      { id: "conditional_documents", item: "翻译、公证、健康检查等条件性材料", itemEn: "Conditional translation, notarisation and health-check documents", basis: "仅在主管部门或变更手续要求时发生", basisEn: "Only incurred if required by authorities or a permit change", cost: 10_000 },
    ],
  },
  {
    id: "opening",
    title: "开业筹备与获客",
    titleEn: "Opening preparation and acquisition",
    rows: [
      { id: "launch_content", item: "开业摄影、短视频、物料及内容制作", itemEn: "Launch photography, short video, materials and content", basis: "用户决定取消；由团队和AI自行完成", basisEn: "Removed by user; produced in-house with AI", cost: 0 },
      { id: "trial_events", item: "试营业、公开课及开业活动", itemEn: "Soft opening, open classes and launch events", basis: "用户决定取消专项预算", basisEn: "Dedicated budget removed by user", cost: 0 },
      { id: "presale_incentives", item: "早鸟、转介绍及首批会员获客补贴", itemEn: "Early-bird, referral and first-member acquisition incentives", basis: "用户决定取消现金获客补贴", basisEn: "Cash acquisition incentives removed by user", cost: 0 },
      { id: "team_onboarding", item: "招聘、入职培训、排班及服装", itemEn: "Recruitment, onboarding, scheduling and uniforms", basis: "股东负责运营；仅计一线人员筹备", basisEn: "Shareholder-led operations; frontline setup only", cost: 10_000 },
      { id: "opening_stock", item: "首批训练球、清洁及运营耗材", itemEn: "Initial training balls, cleaning and operating supplies", basis: "首批库存；月度补充另计", basisEn: "Opening stock; monthly replenishment is separate", cost: 10_000 },
      { id: "launch_contingency", item: "开业筹备机动金", itemEn: "Opening preparation contingency", basis: "未发生不支出；取得方案后下调", basisEn: "Do not spend if unused; reduce after launch plan is quoted", cost: 20_000 },
    ],
  },
];

const INITIAL_STARTUP_COSTS = Object.fromEntries(
  STARTUP_COST_GROUPS.flatMap((group) => group.rows.map((row) => [row.id, row.cost])),
) as Record<string, number>;

const RAMP_FACTORS = [0.4, 0.55, 0.7, 0.8, 0.9, 1];

const money = new Intl.NumberFormat("zh-CN", { style: "currency", currency: "CNY", maximumFractionDigits: 0 });
const number = new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 1 });
type Language = "zh" | "en";
const formatWan = (value: number, lang: Language) => lang === "zh" ? `${number.format(value / 10_000)} 万元` : `RMB ${number.format(value / 1_000)}k`;

function formatMonths(value: number, lang: Language) {
  if (!Number.isFinite(value)) return lang === "zh" ? "240个月内无法回本" : "No payback within 20 years";
  const rounded = Math.ceil(value * 10) / 10;
  if (lang === "en") return `${number.format(rounded)} months`;
  if (rounded < 12) return `${number.format(rounded)} 个月`;
  const years = Math.floor(rounded / 12);
  const months = Math.round((rounded - years * 12) * 10) / 10;
  return months ? `${number.format(rounded)} 个月（约 ${years} 年 ${number.format(months)} 个月）` : `${number.format(rounded)} 个月（约 ${years} 年）`;
}

function calculateCoachBonus(preBonusSurplus: number) {
  const eligible = Math.max(0, preBonusSurplus - DEFAULTS.surplusFloor);
  const firstTier = Math.min(eligible, 20_000) * 0.05;
  const secondTier = Math.min(Math.max(0, eligible - 20_000), 30_000) * 0.07;
  const thirdTier = Math.max(0, eligible - 50_000) * 0.1;
  return Math.round(firstTier + secondTier + thirdTier);
}

function simulatePayback(initial: number, rent: number, otherCostsBeforeBonus: number, revenue: number, coachSettlement: number, paymentFee: number) {
  const fixedOtherCosts = Math.max(0, otherCostsBeforeBonus - coachSettlement - paymentFee);
  let balance = -initial;
  let cashAt36 = balance;
  let payback = Number.POSITIVE_INFINITY;
  for (let month = 1; month <= 240; month++) {
    const factor = RAMP_FACTORS[month - 1] ?? 1;
    const monthRevenue = revenue * factor;
    const monthOtherBeforeBonus = fixedOtherCosts + (coachSettlement + paymentFee) * factor;
    const preBonusSurplus = monthRevenue - monthOtherBeforeBonus - rent;
    const cash = preBonusSurplus - calculateCoachBonus(preBonusSurplus);
    const previous = balance;
    balance += cash;
    if (month === 36) cashAt36 = balance;
    if (!Number.isFinite(payback) && balance >= 0 && cash > 0) payback = month - 1 + Math.abs(previous) / cash;
  }
  return { payback, cashAt36 };
}

type FieldProps = { label: string; hint: string; period: string; value: number; onChange: (value: number) => void; max: number; step: number; accent: string; lang: Language };

function MoneyField({ label, hint, period, value, onChange, max, step, accent, lang }: FieldProps) {
  return (
    <div className="field-card" style={{ "--accent": accent } as React.CSSProperties}>
      <div className="field-heading"><div><label>{label}</label><p>{hint}</p></div><span className="field-pill">{period}</span></div>
      <div className="money-input"><span>¥</span><input aria-label={label} min="0" step={step} type="number" value={value} onChange={(event) => onChange(Math.max(0, Number(event.target.value) || 0))}/></div>
      <div className="field-footer"><input aria-label={`${label} ${lang === "zh" ? "滑块" : "slider"}`} className="range" max={max} min="0" step={step} type="range" value={Math.min(value, max)} onChange={(event) => onChange(Number(event.target.value))}/><strong>{formatWan(value, lang)}</strong></div>
    </div>
  );
}

type MiniFieldProps = { id?: string; label: string; hint: string; suffix: string; value: number; step?: number; max?: number; onChange: (value: number) => void };

function MiniField({ id, label, hint, suffix, value, step = 1, max, onChange }: MiniFieldProps) {
  return <label className="mini-field" id={id}><span>{label}</span><div><input aria-label={label} max={max} min="0" step={step} type="number" value={value} onChange={(event) => onChange(Math.max(0, Math.min(max ?? Number.POSITIVE_INFINITY, Number(event.target.value) || 0)))}/><b>{suffix}</b></div><small>{hint}</small></label>;
}

export default function Calculator() {
  const [lang, setLang] = useState<Language>("zh");
  const [rent, setRent] = useState(DEFAULTS.rent);
  const [costInputs, setCostInputs] = useState<Record<string, number>>(() => ({ ...INITIAL_MONTHLY_COSTS }));
  const [coachingHours, setCoachingHours] = useState(DEFAULTS.coachingHours);
  const [courseRate, setCourseRate] = useState(DEFAULTS.courseRate);
  const [coachHourlyPay, setCoachHourlyPay] = useState(DEFAULTS.coachHourlyPay);
  const [groupClassShare, setGroupClassShare] = useState(DEFAULTS.groupClassShare);
  const [groupStudentPrice, setGroupStudentPrice] = useState(DEFAULTS.groupStudentPrice);
  const [groupSize, setGroupSize] = useState(DEFAULTS.groupSize);
  const [groupSessionHours, setGroupSessionHours] = useState(DEFAULTS.groupSessionHours);
  const [paymentFeeRate, setPaymentFeeRate] = useState(DEFAULTS.paymentFeeRate);
  const [operatingDays, setOperatingDays] = useState(DEFAULTS.operatingDays);
  const [courtDayRevenue, setCourtDayRevenue] = useState(DEFAULTS.courtDayRevenue);
  const [redundancyRate, setRedundancyRate] = useState(DEFAULTS.redundancyRate);
  const [startupInputs, setStartupInputs] = useState<Record<string, number>>(() => ({ ...INITIAL_STARTUP_COSTS }));
  const [operatingReserve, setOperatingReserve] = useState(DEFAULTS.operatingReserve);
  const [slabRequired, setSlabRequired] = useState(false);
  const [constructionBudget, setConstructionBudget] = useState(1_060_000);

  const t = (zh: string, en: string) => lang === "zh" ? zh : en;
  const constructionRows = BASE_CONSTRUCTION_ROWS.map((row) => row.floor && slabRequired
    ? { ...row, item: "混凝土地基、找平及面层前处理", itemEn: "New concrete base, levelling and surface preparation", basis: "2,400㎡ × 70元 + 养护处理", basisEn: "2,400 sqm × RMB 70 plus curing/preparation", cost: 198_000 }
    : row);
  const recommendedConstruction = constructionRows.reduce((sum, row) => sum + row.cost, 0);
  const coachSettlement = coachingHours * coachHourlyPay;
  const totalCourtHours = DEFAULTS.courtCount * DEFAULTS.openingHours * operatingDays;
  const availableCourtHours = Math.max(0, totalCourtHours - coachingHours);
  const availableCourtRatio = totalCourtHours > 0 ? availableCourtHours / totalCourtHours : 0;
  const rentalRevenueBeforeBuffer = courtDayRevenue * DEFAULTS.courtCount * operatingDays * availableCourtRatio;
  const rentalRevenue = Math.round(rentalRevenueBeforeBuffer * (1 - Math.min(100, redundancyRate) / 100));
  const groupHours = coachingHours * Math.min(100, groupClassShare) / 100;
  const privateHours = Math.max(0, coachingHours - groupHours);
  const groupSessions = groupSessionHours > 0 ? groupHours / groupSessionHours : 0;
  const privateRevenue = privateHours * courseRate;
  const groupRevenue = groupSessions * groupStudentPrice * groupSize;
  const courseRevenue = privateRevenue + groupRevenue;
  const revenue = courseRevenue + rentalRevenue;
  const paymentFee = Math.round(revenue * Math.min(100, paymentFeeRate) / 100);
  const monthlyCostBeforeBonusFor = (item: string) => item === "4名教练课时结算" ? coachSettlement : item === "收钱吧扫码手续费" ? paymentFee : item === "教练经营结余奖" ? 0 : (costInputs[item] ?? 0);
  const otherCostsBeforeBonus = Object.keys(costInputs).reduce((sum, item) => sum + monthlyCostBeforeBonusFor(item), 0);
  const preBonusSurplus = revenue - rent - otherCostsBeforeBonus;
  const coachOperatingBonus = calculateCoachBonus(preBonusSurplus);
  const monthlyCostFor = (item: string) => item === "教练经营结余奖" ? coachOperatingBonus : monthlyCostBeforeBonusFor(item);
  const otherCosts = otherCostsBeforeBonus + coachOperatingBonus;
  const updateCostInput = (item: string, value: number) => setCostInputs((current) => ({ ...current, [item]: Math.max(0, value || 0) }));
  const companySetupTotal = STARTUP_COST_GROUPS[0].rows.reduce((sum, row) => sum + (startupInputs[row.id] ?? 0), 0);
  const openingTotal = STARTUP_COST_GROUPS[1].rows.reduce((sum, row) => sum + (startupInputs[row.id] ?? 0), 0);
  const nonConstructionStartup = companySetupTotal + openingTotal + operatingReserve + DEFAULTS.refundReserve;
  const updateStartupInput = (id: string, value: number) => setStartupInputs((current) => ({ ...current, [id]: Math.max(0, value || 0) }));

  const results = (() => {
    const totalCosts = rent + otherCosts;
    const net = revenue - totalCosts;
    const initialInvestment = constructionBudget + rent * DEFAULTS.rentCashMonths + nonConstructionStartup;
    const staticPayback = net > 0 ? initialInvestment / net : Number.POSITIVE_INFINITY;
    const practical = simulatePayback(initialInvestment, rent, otherCostsBeforeBonus, revenue, coachSettlement, paymentFee);
    return { totalCosts, net, initialInvestment, staticPayback, practicalPayback: practical.payback, cashAfter36Months: practical.cashAt36, annualNet: net * 12, margin: revenue > 0 ? net / revenue * 100 : 0 };
  })();

  const scenarios = [{ label: "保守", labelEn: "Conservative", factor: .8 }, { label: "当前", labelEn: "Base", factor: 1 }, { label: "积极", labelEn: "Upside", factor: 1.2 }].map((scenario) => {
    const scenarioRevenue = revenue * scenario.factor;
    const scenarioPreBonusNet = scenarioRevenue - rent - otherCostsBeforeBonus;
    const scenarioBonus = calculateCoachBonus(scenarioPreBonusNet);
    const scenarioNet = scenarioPreBonusNet - scenarioBonus;
    return { ...scenario, revenue: scenarioRevenue, net: scenarioNet, payback: scenarioNet > 0 ? results.initialInvestment / scenarioNet : Number.POSITIVE_INFINITY };
  });

  const reset = () => { setRent(DEFAULTS.rent); setCostInputs({ ...INITIAL_MONTHLY_COSTS }); setCoachingHours(DEFAULTS.coachingHours); setCourseRate(DEFAULTS.courseRate); setCoachHourlyPay(DEFAULTS.coachHourlyPay); setGroupClassShare(DEFAULTS.groupClassShare); setGroupStudentPrice(DEFAULTS.groupStudentPrice); setGroupSize(DEFAULTS.groupSize); setGroupSessionHours(DEFAULTS.groupSessionHours); setPaymentFeeRate(DEFAULTS.paymentFeeRate); setOperatingDays(DEFAULTS.operatingDays); setCourtDayRevenue(DEFAULTS.courtDayRevenue); setRedundancyRate(DEFAULTS.redundancyRate); setStartupInputs({ ...INITIAL_STARTUP_COSTS }); setOperatingReserve(DEFAULTS.operatingReserve); setSlabRequired(false); setConstructionBudget(1_060_000); };
  const setFloorMode = (required: boolean) => { setSlabRequired(required); setConstructionBudget(required ? 1_198_000 : 1_060_000); };
  const costShare = revenue > 0 ? Math.min(100, results.totalCosts / revenue * 100) : 100;
  const knownSubtotal = slabRequired ? 538_000 : 370_000;
  const monthlyBaseline = DEFAULTS.otherCosts;
  const fixedOtherCosts = Math.max(0, otherCostsBeforeBonus - coachSettlement - paymentFee);
  const modeledRampDeficit = RAMP_FACTORS.reduce((sum, factor) => {
    const monthPreBonus = revenue * factor - rent - fixedOtherCosts - (coachSettlement + paymentFee) * factor;
    const monthCash = monthPreBonus - calculateCoachBonus(monthPreBonus);
    return sum + Math.max(0, -monthCash);
  }, 0);
  const fullCostReserveMonths = results.totalCosts > 0 ? operatingReserve / results.totalCosts : 0;
  const fixedMonthlyBurn = rent + fixedOtherCosts;
  const fixedCostReserveMonths = fixedMonthlyBurn > 0 ? operatingReserve / fixedMonthlyBurn : 0;

  return (
    <main lang={lang === "zh" ? "zh-CN" : "en"}>
      <header className="topbar">
        <a className="brand" href="#top" aria-label={t("返回顶部", "Back to top")}><span className="brand-mark" aria-hidden="true"/><span>COURT<span className="brand-accent">4</span></span></a>
        <div className="topbar-actions">
          <div className="language-toggle" role="group" aria-label="Language / 语言"><button className={lang === "zh" ? "active" : ""} onClick={() => setLang("zh")} type="button">中文</button><button className={lang === "en" ? "active" : ""} onClick={() => setLang("en")} type="button">English</button></div>
          <button className="reset-button" onClick={reset} type="button"><span aria-hidden="true">↻</span>{t("恢复默认值", "Reset")}</button>
        </div>
      </header>

      <section className="hero" id="top">
        <div className="eyebrow"><span/> {t("华漕华夏路 · 四片室内网球场", "HUAXIA ROAD, HUACAO · FOUR INDOOR COURTS")}</div>
        <h1>{t("投入与回本", "Investment & Payback")}<br/><em>{t("重新算清。", "Made Clear.")}</em></h1>
        <p>{t("基于现场视频、总面积2,900㎡、四片场及500㎡公共区域建立的投资模型。", "An investment model based on the site video, 2,900 sqm total area, four courts and a 500 sqm common area.")}</p>
        <div className="site-facts"><span><b>2,900㎡</b> {t("总面积", "TOTAL AREA")}</span><span><b>¥1.65</b> {t("每㎡/天租金", "PER SQM / DAY")}</span><span><b>¥145,544</b> {t("平均月租", "AVG. MONTHLY RENT")}</span><span><b>4</b> {t("名教练", "COACHES")}</span><a href="#coach-hours"><b>{number.format(coachingHours)}h</b> {t("月授课 · 可修改", "COACHING / MONTH · EDITABLE")}</a></div>
      </section>

      <section className="video-audit">
        <div className="audit-heading"><span>{t("现场判断", "SITE REVIEW")}</span><strong>{t("现有地面值得先检测，不建议直接重做。", "Test the existing floor before deciding to rebuild it.")}</strong></div>
        <div className="audit-grid">
          <div><b>{t("地面", "FLOOR")}</b><p>{t("视频中地坪连续、平整且有明显反光，像已做过密封或树脂面层。先做平整度、含水率、裂缝及拉拔测试；即使不重浇，也需打磨和修补。", "The floor appears continuous, level and reflective, suggesting a sealed or resin finish. Test flatness, moisture, cracks and adhesion first; grinding and repairs are still required even if no new slab is poured.")}</p></div>
          <div><b>{t("空间", "SPACE")}</b><p>{t("高挑空条件较好，但中间柱列与斜撑必须落到CAD图。四片场区仅约600㎡/片，属于紧凑排布，柱体不能进入安全缓冲区。", "The high ceiling is favourable, but columns and diagonal braces must be plotted in CAD. At about 600 sqm per court, the layout is tight and no column may intrude into the safety run-off zone.")}</p></div>
          <div><b>{t("热环境", "THERMAL ENVIRONMENT")}</b><p>{t("钢板屋面带采光带，夏季热负荷和眩光会很明显。8台10匹更适合作为分区送风，必须配合循环风扇、遮光和屋面热气分层处理。", "The metal roof and skylights create summer heat and glare. Eight 10-HP units are better treated as zoned cooling and should be paired with circulation fans, shading and heat-stratification control.")}</p></div>
        </div>
      </section>

      <section className="workspace">
        <div className="inputs-panel">
          <div className="section-title"><div><span>01</span><h2>{t("输入经营参数", "Operating Inputs")}</h2></div><p>{t("平均月租按2,900㎡ × 1.65元 × 365÷12", "Average rent: 2,900 sqm × RMB 1.65 × 365÷12")}</p></div>
          <div className="fields">
            <MoneyField accent="#ff5a36" hint={t("按365天折算；30天月份为143,550元", "365-day average; a 30-day month is RMB 143,550")} label={t("每月房租", "Monthly rent")} lang={lang} max={250_000} onChange={setRent} period={t("每月", "MONTHLY")} step={50} value={rent}/>
            <div className="field-card auto-total-card" style={{ "--accent": "#2c91ff" } as React.CSSProperties}>
              <div className="field-heading"><div><label>{t("其他月成本", "Other monthly costs")}</label><p>{t("14项可填金额＋3项联动公式＋1项已确认费用", "14 editable amounts + three linked formulas + one confirmed item")}</p></div><span className="field-pill">{t("自动汇总", "AUTO TOTAL")}</span></div>
              <div className="auto-total-value">{money.format(otherCosts).replace("CN¥", "¥")}</div>
              <a href="#monthly-costs">{t("前往填写月成本明细 ↓", "Edit monthly cost details below ↓")}</a>
            </div>
            <div className="field-card auto-total-card" style={{ "--accent": "#97d700" } as React.CSSProperties}>
              <div className="field-heading"><div><label>{t("成熟月收入", "Mature monthly revenue")}</label><p>{t("课程收入＋扣除上课占用及冗余后的场租收入", "Coaching plus rental revenue after class-time and redundancy deductions")}</p></div><span className="field-pill">{t("自动汇总", "AUTO TOTAL")}</span></div>
              <div className="auto-total-value">{money.format(revenue).replace("CN¥", "¥")}</div>
              <a href="#rental-revenue">{t("调整收入模型 ↓", "Edit revenue model below ↓")}</a>
            </div>
          </div>
          <aside className="cost-note"><div className="note-icon">i</div><div><strong>{t("成熟收入默认构成", "DEFAULT MATURE REVENUE")}</strong><p>{t(`私教 ${formatWan(privateRevenue, lang)}＋团课 ${formatWan(groupRevenue, lang)}＋场租 ${formatWan(rentalRevenue, lang)}＝${formatWan(revenue, lang)}。场租已经扣除全部${number.format(coachingHours)}个上课小时，并预留${number.format(redundancyRate)}%冗余。`, `Private coaching ${formatWan(privateRevenue, lang)} + group classes ${formatWan(groupRevenue, lang)} + rental ${formatWan(rentalRevenue, lang)} = ${formatWan(revenue, lang)}. Rental revenue deducts all ${number.format(coachingHours)} coaching hours and a ${number.format(redundancyRate)}% redundancy buffer.`)}</p></div></aside>
        </div>

        <aside className={`results-panel ${results.net <= 0 ? "is-loss" : ""}`}>
          <div className="results-head"><span>HUACAO MODEL</span><i><b/>{t("实时计算", "LIVE")}</i></div>
          <p className="result-label">{t("预计实际回本周期 · 含6个月爬坡", "Estimated payback · including six-month ramp")}</p>
          <div className="payback">{formatMonths(results.practicalPayback, lang)}</div>
          <p className="payback-note">{t("爬坡收入按40%→55%→70%→80%→90%→100%；教练结算、收钱吧手续费及经营结余奖同步联动。", "Revenue ramps 40%→55%→70%→80%→90%→100%; coach pay, Shouqianba fees and the surplus bonus scale dynamically.")}</p>
          <div className="hero-metric"><span>{t("成熟月经营现金流", "MATURE MONTHLY OPERATING CASH FLOW")}</span><strong>{results.net >= 0 ? "+" : "−"}{money.format(Math.abs(results.net)).replace("CN¥", "¥")}</strong><small>{t("经营利润率", "Operating margin")} {number.format(results.margin)}%</small></div>
          <div className="metric-grid">
            <div><span>{t("项目总启动资金", "TOTAL START-UP CAPITAL")}</span><strong>{formatWan(results.initialInvestment, lang)}</strong></div>
            <div><span>{t("成熟月盈亏平衡", "MONTHLY BREAK-EVEN REVENUE")}</span><strong>{formatWan(results.totalCosts, lang)}</strong></div>
            <div><span>{t("成熟期静态回本", "STATIC PAYBACK")}</span><strong>{formatMonths(results.staticPayback, lang)}</strong></div>
            <div><span>{t("36个月累计现金", "CUMULATIVE CASH AT MONTH 36")}</span><strong className={results.cashAfter36Months < 0 ? "negative" : ""}>{formatWan(results.cashAfter36Months, lang)}</strong></div>
          </div>
          <div className="income-bar-wrap"><div className="bar-label"><span>{t("成熟月成本占收入", "Costs as % of mature revenue")}</span><b>{number.format(revenue > 0 ? results.totalCosts / revenue * 100 : 0)}%</b></div><div className="income-bar"><span style={{ width: `${costShare}%` }}/></div><div className="bar-scale"><span>{t("成本", "Costs")} {formatWan(results.totalCosts, lang)}</span><span>{t("收入", "Revenue")} {formatWan(revenue, lang)}</span></div></div>
          {results.net <= 0 && <div className="warning">{t(`当前收入不足以覆盖月成本；至少还需增加 ${formatWan(Math.abs(results.net), lang)}/月。`, `Revenue does not cover monthly costs; at least ${formatWan(Math.abs(results.net), lang)} more is needed per month.`)}</div>}
          {results.net > 0 && results.margin < 5 && <div className="warning">{t("当前成熟月利润率不足5%，回本仍超过20年，不具备正常投资回报空间。", "The mature-month margin is below 5% and payback still exceeds 20 years, leaving no normal investment return.")}</div>}
        </aside>
      </section>

      <section className="rental-section" id="rental-revenue">
        <div className="section-title"><div><span>02</span><h2>{t("课程与场租收入模型", "Coaching & Court-rental Revenue Model")}</h2></div><p>{t("先扣除上课占用，再计算场租", "Coaching time is deducted before rental revenue")}</p></div>
        <div className="benchmark-switch" role="group" aria-label={t("场租收入参考", "Court-rental revenue benchmark")}>
          <button className={courtDayRevenue === 900 ? "active" : ""} onClick={() => setCourtDayRevenue(900)} type="button"><span>{t("MJ Tennis参考", "MJ Tennis reference")}</span><strong>¥900 / {t("片·天", "court-day")}</strong><small>{t("按两片合计1,800元/天折算", "RMB 1,800/day across two courts")}</small></button>
          <button className={courtDayRevenue === 1_050 ? "active" : ""} onClick={() => setCourtDayRevenue(1_050)} type="button"><span>{t("混合基准", "Blended base")}</span><strong>¥1,050 / {t("片·天", "court-day")}</strong><small>{t("两项观察值的中位口径", "Midpoint of the two observations")}</small></button>
          <button className={courtDayRevenue === 1_200 ? "active" : ""} onClick={() => setCourtDayRevenue(1_200)} type="button"><span>{t("畅打参考", "Unlimited-play reference")}</span><strong>¥1,200 / {t("片·天", "court-day")}</strong><small>{t("80元/人/2小时的观察结果", "Observed at RMB 80/person/2 hours")}</small></button>
        </div>
        <div className="revenue-input-grid">
          <MiniField id="coach-hours" hint={t("4名教练合计；确认后直接替换600", "Total for four coaches; replace 600 after confirmation")} label={t("教练月总课时（可修改）", "Total coach-hours/month (editable)")} max={totalCourtHours} onChange={setCoachingHours} step={10} suffix={t("小时", "hours")} value={coachingHours}/>
          <MiniField hint={t("已和教练团队沟通的常规水平", "Typical rate discussed with the coach team")} label={t("教练课时结算单价", "Coach settlement rate")} onChange={setCoachHourlyPay} step={10} suffix={t("元/小时", "RMB/hour")} value={coachHourlyPay}/>
          <MiniField hint={t("默认600小时中的一半为团课", "Half of the 600 hours are group classes by default")} label={t("团课课时占比", "Group-class share of hours")} max={100} onChange={setGroupClassShare} suffix="%" value={groupClassShare}/>
          <MiniField hint={t("非团课部分按每小时收费", "Hourly price for non-group lessons")} label={t("私教收费", "Private coaching rate")} onChange={setCourseRate} step={10} suffix={t("元/小时", "RMB/hour")} value={courseRate}/>
          <MiniField hint={t("每名学员每次2小时团课", "Per player for one two-hour group session")} label={t("团课每人收费", "Group price per player")} onChange={setGroupStudentPrice} step={10} suffix={t("元/人", "RMB/player")} value={groupStudentPrice}/>
          <MiniField hint={t("每次团课实际上课人数", "Players attending each group session")} label={t("团课人数", "Players per group")} max={20} onChange={setGroupSize} suffix={t("人", "players")} value={groupSize}/>
          <MiniField hint={t("团课每节占用场地和教练时间", "Court and coach time used per group session")} label={t("每节团课时长", "Group session duration")} max={8} onChange={setGroupSessionHours} step={0.5} suffix={t("小时", "hours")} value={groupSessionHours}/>
          <MiniField hint={t("全部收入通过收钱吧；待合同费率替换", "All receipts via Shouqianba; replace with contracted rate")} label={t("收钱吧手续费率", "Shouqianba fee rate")} max={5} onChange={setPaymentFeeRate} step={0.1} suffix="%" value={paymentFeeRate}/>
          <MiniField hint={t("可直接替换为实收数据", "Replace with actual receipts")} label={t("满日单片收入", "Revenue per full court-day")} onChange={setCourtDayRevenue} step={50} suffix={t("元", "RMB")} value={courtDayRevenue}/>
          <MiniField hint={t("维修、活动、排期碎片及空置", "Maintenance, events, schedule gaps and vacancy")} label={t("冗余折减", "Redundancy haircut")} max={100} onChange={setRedundancyRate} suffix="%" value={redundancyRate}/>
          <MiniField hint={t("默认按自然月30天", "Default: 30-day month")} label={t("每月营业天数", "Operating days/month")} max={31} onChange={setOperatingDays} suffix={t("天", "days")} value={operatingDays}/>
        </div>
        <div className="class-revenue-grid">
          <div><span>{t("私教收入", "PRIVATE COACHING")}</span><strong>{formatWan(privateRevenue, lang)}</strong><small>{number.format(privateHours)}h × {number.format(courseRate)}元</small></div>
          <div><span>{t("团课收入", "GROUP CLASSES")}</span><strong>{formatWan(groupRevenue, lang)}</strong><small>{number.format(groupSessions)}节 × {number.format(groupSize)}人 × {number.format(groupStudentPrice)}元</small></div>
          <div className="active"><span>{t("课程总收入", "TOTAL COACHING REVENUE")}</span><strong>{formatWan(courseRevenue, lang)}</strong><small>{t(`${number.format(privateHours)}h私教＋${number.format(groupHours)}h团课`, `${number.format(privateHours)}h private + ${number.format(groupHours)}h group`)}</small></div>
        </div>
        <div className="rental-formula">
          <div><span>{t("理论月容量", "THEORETICAL CAPACITY")}</span><strong>{number.format(totalCourtHours)}h</strong><small>{t(`4片 × 14小时 × ${operatingDays}天`, `4 courts × 14 hours × ${operatingDays} days`)}</small></div>
          <b>−</b><div><span>{t("教练占用", "COACHING USE")}</span><strong>{number.format(coachingHours)}h</strong><small>{t(`课程收入 ${formatWan(courseRevenue, lang)}`, `Coaching revenue ${formatWan(courseRevenue, lang)}`)}</small></div>
          <b>=</b><div><span>{t("剩余可售时段", "REMAINING CAPACITY")}</span><strong>{number.format(availableCourtHours)}h</strong><small>{number.format(availableCourtRatio * 100)}% {t("容量可用于场租", "of capacity remains for rental")}</small></div>
        </div>
        <div className="revenue-result-grid">
          <div><span>{t("未折减场租", "RENTAL BEFORE HAIRCUT")}</span><strong>{formatWan(rentalRevenueBeforeBuffer, lang)}</strong><small>{number.format(courtDayRevenue)} × 4 × {operatingDays} × {number.format(availableCourtRatio * 100)}%</small></div>
          <div><span>{t(`扣除${redundancyRate}%冗余后场租`, `RENTAL AFTER ${redundancyRate}% HAIRCUT`)}</span><strong>{formatWan(rentalRevenue, lang)}</strong><small>{t("已去除上课时间，不重复计算", "Coaching time removed; no double-counting")}</small></div>
          <div className="active"><span>{t("成熟月总收入", "TOTAL MATURE REVENUE")}</span><strong>{formatWan(revenue, lang)}</strong><small>{formatWan(courseRevenue, lang)} + {formatWan(rentalRevenue, lang)}</small></div>
        </div>
        <div className="cost-audit-callout revenue-warning"><strong>{t("MJ Tennis数据口径仍需确认", "MJ TENNIS FIGURE STILL NEEDS RECONCILIATION")}</strong><p>{t("若两片场真的在8:00–22:00按200元/小时全部订满，理论收入应为5,600元/天；1,800元/天只相当于9个付费场地小时、利用率约32%。为避免虚高，本模型把你提供的实际观察值按900元/片/天录入，而没有按“全部订满”的理论值计算。", "If two courts were genuinely full from 08:00–22:00 at RMB 200/hour, theoretical revenue would be RMB 5,600/day. RMB 1,800/day represents only nine paid court-hours, or about 32% utilisation. To avoid overstating revenue, this model records your observed figure as RMB 900 per court-day instead of using the theoretical full-booking figure.")}</p></div>
        <p className="cost-disclaimer">{t("计算口径：满日单片收入 × 4片 × 营业天数 ×（剩余场地小时÷理论场地小时）×（1－冗余折减）。这是将市场观察值按可出租时间同比缩减的规划模型；正式决策前仍应取得连续四周的韵动吧订单或场馆流水。", "Formula: revenue per full court-day × four courts × operating days × (remaining court-hours ÷ theoretical court-hours) × (1 − redundancy haircut). This scales observed market revenue by rentable time; obtain four consecutive weeks of Yundongba bookings or venue receipts before making the final decision.")}</p>
      </section>

      <section className="monthly-cost-section" id="monthly-costs">
        <div className="section-title"><div><span>03</span><h2>{t("其他月成本明细", "Detailed Monthly Operating Costs")}</h2></div><p>{t(`当前合计 ${formatWan(otherCosts, lang)}；默认 ${formatWan(monthlyBaseline, lang)}`, `Current total ${formatWan(otherCosts, lang)}; default ${formatWan(monthlyBaseline, lang)}`)}</p></div>
        <div className="coach-strip">
          <div><span>{t("教练人数", "COACHES")}</span><strong>{t("4名", "4")}</strong></div><div><span>{t("人均月课时", "HOURS PER COACH")}</span><strong>{number.format(coachingHours / 4)}{t("小时", " hours")}</strong></div><div><span>{t("课程综合时收入", "BLENDED REVENUE / COACH-HOUR")}</span><strong>{number.format(coachingHours > 0 ? courseRevenue / coachingHours : 0)}{t("元/小时", " RMB/hour")}</strong></div><div><span>{t("教练结算", "COACH SESSION PAY")}</span><strong>{number.format(coachHourlyPay)}{t("元/小时", " RMB/hour")}</strong></div>
        </div>
        <div className="cost-audit-callout"><strong>{t("本轮已按最新沟通口径联动", "LATEST DISCUSSION TERMS NOW LINKED")}</strong><p>{t(`教练结算改为${number.format(coachHourlyPay)}元/小时；收钱吧手续费按全部收入×${number.format(paymentFeeRate)}%自动计算；税费模型预留按用户要求设为0。经营结余奖仅对奖金前盈余超过5.4万元的增量部分，依次按5%/7%/10%累进，当前为${formatWan(coachOperatingBonus, lang)}。`, `Coach settlement is now RMB ${number.format(coachHourlyPay)}/hour; the Shouqianba fee calculates automatically as all revenue × ${number.format(paymentFeeRate)}%; the tax provision is set to zero under the user's model. The surplus bonus applies progressively at 5%/7%/10% only to pre-bonus surplus above RMB 54k and currently equals ${formatWan(coachOperatingBonus, lang)}.`)}</p></div>
        <div className="monthly-cost-table">
          <div className="monthly-cost-row monthly-cost-header"><span>{t("类别 / 支出项目", "CATEGORY / COST ITEM")}</span><span>{t("测算依据", "BASIS")}</span><span>{t("验证状态", "STATUS")}</span><span>{t("月金额", "MONTHLY")}</span></div>
          {MONTHLY_COST_GROUPS.map((group) => {
            const subtotal = group.rows.reduce((sum, row) => sum + monthlyCostFor(row.item), 0);
            return <div className="monthly-cost-group" key={group.group}><div className="monthly-cost-group-title"><strong>{lang === "zh" ? group.group : group.groupEn}</strong><span>{t("小计", "Subtotal")} {formatWan(subtotal, lang)}</span></div>{group.rows.map((row) => {
              const isFixed = row.status === "已确认上限";
              const isCoachFormula = row.item === "4名教练课时结算";
              const isPaymentFormula = row.item === "收钱吧扫码手续费";
              const isBonusFormula = row.item === "教练经营结余奖";
              const isFormula = isCoachFormula || isPaymentFormula || isBonusFormula;
              const basis = isCoachFormula
                ? t(`${number.format(coachingHours)}小时 × ${number.format(coachHourlyPay)}元/小时`, `${number.format(coachingHours)} hours × RMB ${number.format(coachHourlyPay)}/hour`)
                : isPaymentFormula
                  ? t(`${formatWan(revenue, lang)} × ${number.format(paymentFeeRate)}%`, `${formatWan(revenue, lang)} × ${number.format(paymentFeeRate)}%`)
                  : isBonusFormula
                    ? t(`奖金前盈余${formatWan(preBonusSurplus, lang)}；保留5.4万元后累进`, `Pre-bonus surplus ${formatWan(preBonusSurplus, lang)}; progressive above RMB 54k`)
                    : (lang === "zh" ? row.basis : row.basisEn);
              const status = isFormula ? t("公式联动", "AUTO FORMULA") : (lang === "zh" ? row.status : row.statusEn);
              return <div className={`monthly-cost-row ${isFixed ? "fixed-cost-row" : isFormula ? "formula-cost-row" : "editable-cost-row"}`} key={row.item}><span>{lang === "zh" ? row.item : row.itemEn}</span><span>{basis}</span><span className="status-tag">{status}</span>{isFixed || isFormula ? <strong className="fixed-cost-value">{money.format(monthlyCostFor(row.item)).replace("CN¥", "¥")}<small>{isFormula ? t("自动计算", "AUTO") : t("固定", "FIXED")}</small></strong> : <label className="line-cost-input"><span>¥</span><input aria-label={t(`${row.item}月金额`, `${row.itemEn} monthly amount`)} min="0" step="100" type="number" value={costInputs[row.item]} onChange={(event) => updateCostInput(row.item, Number(event.target.value))}/></label>}</div>;
            })}</div>;
          })}
          <div className="monthly-cost-row monthly-cost-total"><span>{t("其他月成本工作预算", "WORKING OTHER-COST BUDGET")}</span><span>{t("不是已签约成本；待验证后替换", "Not contracted; replace as evidence arrives")}</span><span className="status-tag">{t("工作预算", "WORKING BUDGET")}</span><strong>{formatWan(otherCosts, lang)}</strong></div>
        </div>
        <p className="cost-disclaimer">{t("教练课时结算、收钱吧手续费和经营结余奖均为自动公式；其他浅蓝色金额框可直接填写。当前投资模型按用户要求不计企业所得税及其他税费，只扣收钱吧手续费；这属于投资测算口径，不替代公司实际申报。手续费率仍须用收钱吧合同替换。外教个税/社保尚未计入。", "Coach settlement, Shouqianba processing fees and the operating-surplus bonus are automatic formulas; other pale-blue amounts remain editable. At the user's direction, this investment model excludes corporate income tax and other taxes and deducts only the Shouqianba fee. This is a modelling convention and does not replace actual company filings. Replace the fee rate with the Shouqianba contract rate. Foreign-coach individual tax/social insurance remains excluded.")}</p>
      </section>

      <section className="construction-section">
        <div className="section-title"><div><span>04</span><h2>{t("工程预算复核", "Construction Budget Review")}</h2></div><p>{t("含税落地暂估，签约前需三家报价", "Tax-inclusive estimates; obtain three quotes")}</p></div>
        <div className="budget-verdict"><div><span>{t("原提出总预算", "ORIGINAL BUDGET")}</span><strong>{formatWan(800_000, lang)}</strong></div><div className="verdict-arrow">→</div><div><span>{t("批注后控制数", "CONTROL AFTER MARKUP")}</span><strong>{formatWan(recommendedConstruction, lang)}</strong></div><p>{t(`本轮按图片批注共调减19万元，现有地面可用时由125万元降至106万元；其中已知或目标报价项目小计约${formatWan(knownSubtotal, lang)}。所有调减数仍需供应商书面报价验证。`, `The image markup reduces the budget by RMB 190k, from RMB 1.25m to RMB 1.06m when the existing slab is reusable. Known or target-priced items total about ${formatWan(knownSubtotal, lang)}. Every reduction still needs a written supplier quote.`)}</p></div>
        <div className="cost-audit-callout"><strong>{t("调减后的目标价与报价边界", "REVISED TARGETS AND QUOTATION BOUNDARIES")}</strong><p>{t("本轮调整为：空调16万元、球网及软包5万元、补充配电6万元、公共区18.5万元、预备金10万元。灯光6万元、空调16万元与补充配电6万元仍可能交叉；总包清单必须写明线缆、高空安装、铜管、吊装、配电柜和冷凝水由谁承担，已包含内容应从补充预算中扣除。", "This revision sets targets of RMB 160k for AC, RMB 50k for nets/padding, RMB 60k for supplementary electrical work, RMB 185k for the common area and RMB 100k contingency. The RMB 60k lighting, RMB 160k AC and RMB 60k supplementary electrical scopes may still overlap; the bill of quantities must allocate cabling, high-access work, pipework, lifting, switchboards and condensate drainage, with included work deducted from the supplementary allowance.")}</p></div>
        <div className="floor-toggle" role="group" aria-label={t("地面施工方案", "Floor construction option")}><button className={!slabRequired ? "active" : ""} onClick={() => setFloorMode(false)} type="button"><b>{t("现有混凝土地面可用", "Existing slab is reusable")}</b><span>{t("检测、打磨和局部修补", "Testing, grinding and local repair")}</span></button><button className={slabRequired ? "active" : ""} onClick={() => setFloorMode(true)} type="button"><b>{t("需要新做混凝土基层", "New concrete base required")}</b><span>{t("按2,400㎡ × 70元并计养护处理", "2,400 sqm × RMB 70 plus curing")}</span></button></div>
        <div className="cost-table"><div className="cost-row cost-header"><span>{t("项目", "ITEM")}</span><span>{t("测算依据", "BASIS")}</span><span>{t("金额", "AMOUNT")}</span></div>{constructionRows.map((row) => <div className="cost-row" key={row.item}><span>{lang === "zh" ? row.item : row.itemEn}</span><span>{lang === "zh" ? row.basis : row.basisEn}</span><strong>{formatWan(row.cost, lang)}</strong></div>)}<div className="cost-row cost-total"><span>{t("建议工程控制总额", "RECOMMENDED CONSTRUCTION CONTROL")}</span><span>{t("不含租金、运营储备", "Excludes rent and operating reserve")}</span><strong>{formatWan(recommendedConstruction, lang)}</strong></div></div>
        <div className="budget-input-card"><div><label htmlFor="construction-budget">{t("用于回本计算的工程预算", "Construction budget used for payback")}</label><p>{t("可输入施工方最终总包报价；默认使用上述建议值。", "Enter the contractor's final quote; the recommended figure is the default.")}</p></div><div className="money-input compact"><span>¥</span><input id="construction-budget" min="0" step="10000" type="number" value={constructionBudget} onChange={(event) => setConstructionBudget(Math.max(0, Number(event.target.value) || 0))}/></div></div>
      </section>

      <section className="investment-section">
        <div className="section-title"><div><span>05</span><h2>{t("总启动资金构成", "Total Start-up Capital")}</h2></div><p>{t("当前合计", "Current total")} {formatWan(results.initialInvestment, lang)}</p></div>
        <div className="investment-cards"><div><span>{t("工程改造", "Construction")}</span><strong>{formatWan(constructionBudget, lang)}</strong></div><div><span>{t("押金及预付租金", "Deposit and prepaid rent")}</span><strong>{formatWan(rent * 6, lang)}</strong><small>{t("按6个月租金占用", "Six months of rent cash usage")}</small></div><div><span>{t("公司、合同及人员手续", "Company, contracts and personnel")}</span><strong>{formatWan(companySetupTotal, lang)}</strong><small>{t("下方逐项可修改", "Editable line by line below")}</small></div><div><span>{t("开业筹备与获客", "Opening and acquisition")}</span><strong>{formatWan(openingTotal, lang)}</strong><small>{t("下方逐项可修改", "Editable line by line below")}</small></div><div><span>{t("运营资金储备", "Operating reserve")}</span><strong>{formatWan(operatingReserve, lang)}</strong><small>{t("备用金，不是预计必然支出", "Reserve, not expected committed spend")}</small></div><div><span>{t("会员退款准备", "Member refund reserve")}</span><strong>{formatWan(DEFAULTS.refundReserve, lang)}</strong></div></div>

        <div className="startup-detail-grid">
          {STARTUP_COST_GROUPS.map((group) => {
            const subtotal = group.rows.reduce((sum, row) => sum + (startupInputs[row.id] ?? 0), 0);
            return <div className="startup-breakdown" key={group.id}><div className="startup-breakdown-head"><div><span>{group.id === "company" ? "01" : "02"}</span><strong>{lang === "zh" ? group.title : group.titleEn}</strong></div><b>{formatWan(subtotal, lang)}</b></div>{group.rows.map((row) => <div className="startup-detail-row" key={row.id}><div><strong>{lang === "zh" ? row.item : row.itemEn}</strong><small>{lang === "zh" ? row.basis : row.basisEn}</small></div><label className="line-cost-input"><span>¥</span><input aria-label={t(`${row.item}金额`, `${row.itemEn} amount`)} min="0" step="1000" type="number" value={startupInputs[row.id]} onChange={(event) => updateStartupInput(row.id, Number(event.target.value))}/></label></div>)}</div>;
          })}
        </div>
        <p className="cost-disclaimer startup-legal-note">{t("AI可以完成中英文初稿、条款清单和版本对照，因此无需购买完整律师起草服务；但外教实际取得公司股权属于外商投资，公司章程也依法具有约束力，技术入股、30%–40%回本后分红股、归属、回购和控制权之间容易冲突，因此仍保留7,000元用于一次定向复核。该金额可继续修改为实际报价。", "AI can prepare bilingual first drafts, clause checklists and version comparisons, so a full legal drafting engagement is unnecessary. However, a foreign coach acquiring equity is foreign investment and the articles of association are legally binding. Technical equity, the proposed 30%–40% post-payback dividend interest, vesting, buyback and control provisions can conflict, so RMB 7,000 remains for one targeted review. Replace it with the actual quote when available.")} <a href="https://www.samr.gov.cn/xyjgs/flfg/art/2024/art_d4e84936a8a744f8928ac7aec7594345.html" rel="noreferrer" target="_blank">{t("《公司法》", "Company Law")}</a> · <a href="https://www.samr.gov.cn/zw/zfxxgk/fdzdgknr/fgs/art/2023/art_b8551debdf8a4ddd91a9cb1bdb80dd9e.html" rel="noreferrer" target="_blank">{t("《外商投资法》", "Foreign Investment Law")}</a></p>

        <div className="reserve-explainer">
          <div className="reserve-head"><div><span>03</span><strong>{t("80万元运营资金储备如何理解", "How to Read the RMB 800k Operating Reserve")}</strong><p>{t("这是一笔隔离的安全资金，不应视为开业当天必然花掉的成本。金额可修改，并会自动进入总启动资金。", "This is ring-fenced safety cash, not a cost expected to be spent on opening day. It is editable and flows directly into total start-up capital.")}</p></div><div className="money-input compact"><span>¥</span><input aria-label={t("运营资金储备", "Operating reserve")} min="0" step="10000" type="number" value={operatingReserve} onChange={(event) => setOperatingReserve(Math.max(0, Number(event.target.value) || 0))}/></div></div>
          <div className="reserve-metrics">
            <div><span>{t("覆盖当前全部月成本", "FULL-COST COVERAGE")}</span><strong>{number.format(fullCostReserveMonths)} {t("个月", "months")}</strong><small>{formatWan(operatingReserve, lang)} ÷ {formatWan(results.totalCosts, lang)}</small></div>
            <div><span>{t("零课时固定开支覆盖", "ZERO-CLASS FIXED-COST COVERAGE")}</span><strong>{number.format(fixedCostReserveMonths)} {t("个月", "months")}</strong><small>{t("假设无课时则不产生教练课时结算", "Assumes no session pay when there are no classes")}</small></div>
            <div><span>{t("模型前期现金缺口", "MODELLED EARLY CASH GAP")}</span><strong>{formatWan(modeledRampDeficit, lang)}</strong><small>{t("收入40%→100%的负现金月份合计", "Sum of negative-cash months during the 40%→100% ramp")}</small></div>
            <div><span>{t("模型缺口之外的风险垫", "CUSHION ABOVE MODELLED GAP")}</span><strong>{formatWan(Math.max(0, operatingReserve - modeledRampDeficit), lang)}</strong><small>{t("用于延期、低于预期、维修或收款错配", "For delays, underperformance, repairs or collection timing")}</small></div>
          </div>
          <p>{t(`按当前成本，80万元并不是“6个月全部成本”：它只覆盖约${number.format(fullCostReserveMonths)}个月的完整开支；若要覆盖6个月完整成本，应准备约${formatWan(results.totalCosts * 6, lang)}。但启动资金中已另列6个月租金占用，因此80万元可作为爬坡缺口加额外风险缓冲，而不是再重复预付6个月租金。`, `At current costs, RMB 800k is not six months of all expenses: it covers about ${number.format(fullCostReserveMonths)} months of full outgoings. Six full months would require about ${formatWan(results.totalCosts * 6, lang)}. Because six months of rent cash usage is already listed separately, the RMB 800k can serve as ramp-gap and additional risk protection without duplicating another six months of rent.`)}</p>
        </div>
      </section>

      <section className="scenario-section"><div className="section-title scenario-title"><div><span>06</span><h2>{t("成熟收入敏感性", "Mature Revenue Sensitivity")}</h2></div><p>{t("仅调整收入，成本与启动资金不变", "Revenue changes only; costs and capital stay fixed")}</p></div><div className="scenario-table"><div className="scenario-row scenario-header"><span>{t("情景", "SCENARIO")}</span><span>{t("月收入", "REVENUE")}</span><span>{t("月现金流", "CASH FLOW")}</span><span>{t("静态回本", "STATIC PAYBACK")}</span></div>{scenarios.map((scenario) => <div className={`scenario-row ${scenario.factor === 1 ? "active" : ""}`} key={scenario.label}><span><i className={`dot dot-${scenario.label}`}/><b>{lang === "zh" ? scenario.label : scenario.labelEn}</b><small>{scenario.factor === 1 ? t("基准输入", "Base input") : `${t("收入", "Revenue")} ${scenario.factor < 1 ? "−" : "+"}20%`}</small></span><span>{formatWan(scenario.revenue, lang)}</span><span className={scenario.net < 0 ? "negative" : "positive"}>{scenario.net >= 0 ? "+" : ""}{formatWan(scenario.net, lang)}</span><span>{formatMonths(scenario.payback, lang)}</span></div>)}</div></section>

      <section className="gates-section"><div className="section-title"><div><span>07</span><h2>{t("签约前四项硬门槛", "Four Gates Before Lease Signing")}</h2></div></div><div className="gates-grid"><div><b>01</b><strong>{t("柱网与净高", "Column Grid and Clear Height")}</strong><p>{t("取得CAD或现场激光测量，按每片至少约36×18米的无障碍包络排布；柱、斜撑和吊车梁不得侵入。", "Obtain CAD or laser measurements and fit each court within an unobstructed envelope of roughly 36 × 18 m; columns, braces and crane beams must not intrude.")}</p></div><div><b>02</b><strong>{t("地面检测", "Floor Testing")}</strong><p>{t("检测平整度、含水率、裂缝、强度及原涂层附着力，并写入施工合同和保修条件。", "Test flatness, moisture, cracks, strength and coating adhesion, then include the results in the works contract and warranty.")}</p></div><div><b>03</b><strong>{t("配电与制冷", "Power and Cooling")}</strong><p>{t("核实变压器余量、三相电、夏季峰值电价和外机位置；8台10匹先做冷负荷与送风模拟。", "Verify transformer headroom, three-phase power, summer peak tariffs and outdoor-unit locations; model cooling load and airflow first.")}</p></div><div><b>04</b><strong>{t("消防与用途", "Fire Safety and Permitted Use")}</strong><p>{t("核验证照用途、产权方同意、疏散距离、出口、喷淋/报警/消火栓及体育培训经营路径。", "Verify permitted use, owner consent, egress distance, exits, sprinklers, alarms, hydrants and the operating path for sports training.")}</p></div></div></section>

      <footer><p>{t("这是基于现场视频和当前口头报价的投资初筛，不是施工图预算。正式签约前，应以测量图、地面检测、冷负荷计算、照明模拟和消防意见为准。", "This is an initial investment screen based on the site video and verbal quotes, not a construction drawing estimate. Final decisions require measured plans, floor tests, cooling-load calculations, lighting simulation and fire-safety review.")}</p><span>HUACAO COURT4 MODEL · 2026</span></footer>
    </main>
  );
}
