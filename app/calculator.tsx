"use client";

import { useMemo, useState } from "react";

const DEFAULTS = {
  rent: 145_544,
  otherCosts: 201_500,
  revenue: 360_000,
  rentCashMonths: 6,
  nonConstructionStartup: 1_080_000,
  coachingHours: 600,
  courseRate: 500,
  coachSettlement: 120_000,
};

const BASE_CONSTRUCTION_ROWS = [
  { item: "清场、垃圾外运", itemEn: "Site clearing and waste removal", basis: "已获报价", basisEn: "Quoted amount", cost: 30_000 },
  { item: "测量排布、地面及机电检测", itemEn: "Layout, floor and MEP surveys", basis: "签约前必须完成", basisEn: "Required before lease signing", cost: 30_000 },
  { item: "基层打磨、裂缝修补、局部找平", itemEn: "Floor grinding, crack repair and local levelling", basis: "现有地坪通过检测", basisEn: "If the existing slab passes inspection", cost: 60_000, floor: true },
  { item: "四片场丙烯酸面层", itemEn: "Acrylic surfacing for four courts", basis: "2,400㎡ × 50元", basisEn: "2,400 sqm × RMB 50", cost: 120_000 },
  { item: "网球专项灯具", itemEn: "Tennis-specific lighting", basis: "四片场报价", basisEn: "Quote for four courts", cost: 60_000 },
  { item: "8台10匹空调", itemEn: "Eight 10-HP air-conditioning units", basis: "设备及标准安装暂估", basisEn: "Equipment and standard installation estimate", cost: 250_000 },
  { item: "球网柱、隔网、背景网及柱体软包", itemEn: "Nets, posts, dividers, backdrops and column padding", basis: "四片场完整配置", basisEn: "Complete four-court package", cost: 70_000 },
  { item: "灯光/空调配电、线缆、冷凝水", itemEn: "Lighting/AC power, cabling and condensate drainage", basis: "现有容量可用前提", basisEn: "Assumes sufficient existing power capacity", cost: 80_000 },
  { item: "循环风扇、屋面热气分层与遮光", itemEn: "Circulation fans, heat stratification and shading", basis: "高挑空厂房必要项", basisEn: "Required for a high-bay warehouse", cost: 75_000 },
  { item: "500㎡公共区轻装修", itemEn: "Light fit-out of 500 sqm common area", basis: "前台、更衣、休息、基础卫浴", basisEn: "Reception, changing, lounge and basic washrooms", cost: 235_000 },
  { item: "消防、疏散、应急照明局部整改", itemEn: "Local fire, egress and emergency lighting works", basis: "不含系统性大改", basisEn: "Excludes a full system overhaul", cost: 80_000 },
  { item: "监控、门禁、网络、音响", itemEn: "CCTV, access control, network and audio", basis: "基础运营配置", basisEn: "Basic operating setup", cost: 30_000 },
  { item: "设计、项目管理、验收清洁", itemEn: "Design, project management and final cleaning", basis: "轻量配置", basisEn: "Lean allowance", cost: 20_000 },
  { item: "工程预备金", itemEn: "Construction contingency", basis: "约10%风险缓冲", basisEn: "Approx. 10% risk reserve", cost: 110_000 },
];

const MONTHLY_COST_GROUPS = [
  {
    group: "教练团队", groupEn: "Coaching team",
    subtotal: 120_000,
    rows: [
      { item: "4名教练课时结算", itemEn: "Session pay for four coaches", basis: "4人 × 150小时 × 200元", basisEn: "4 coaches × 150 hours × RMB 200", cost: 120_000 },
    ],
  },
  {
    group: "水电与制冷", groupEn: "Utilities and cooling",
    subtotal: 18_500,
    rows: [
      { item: "8台10匹空调电费（全年均摊）", itemEn: "Eight 10-HP AC units (annualised)", basis: "8–10月各1.8万元；全年5.4万元÷12", basisEn: "RMB 18k in Aug–Oct; RMB 54k/year ÷ 12", cost: 4_500 },
      { item: "四片场灯光电费", itemEn: "Four-court lighting electricity", basis: "营业时段按需开启", basisEn: "On demand during operating hours", cost: 5_000 },
      { item: "公共区、风扇与热水电费", itemEn: "Common area, fans and hot water", basis: "前台、更衣及循环风扇", basisEn: "Reception, changing rooms and circulation fans", cost: 3_000 },
      { item: "基本电费及季节波动准备", itemEn: "Base charges and seasonal buffer", basis: "容量费、夏季峰值缓冲", basisEn: "Capacity charges and summer peak buffer", cost: 6_000 },
    ],
  },
  {
    group: "现场运营人员", groupEn: "On-site operations",
    subtotal: 24_000,
    rows: [
      { item: "股东运营值班补贴", itemEn: "Shareholder operations allowance", basis: "上限5,000元/月", basisEn: "Capped at RMB 5,000/month", cost: 5_000 },
      { item: "兼职销售与客服", itemEn: "Part-time sales and customer service", basis: "配合AI及线上工具", basisEn: "Supported by AI and online tools", cost: 6_000 },
      { item: "日常保洁", itemEn: "Routine cleaning", basis: "场地及500㎡公共区", basisEn: "Courts and 500 sqm common area", cost: 5_000 },
      { item: "晚间、周末高峰支援", itemEn: "Evening and weekend peak support", basis: "兼职排班及临时替班", basisEn: "Part-time shifts and temporary cover", cost: 4_000 },
      { item: "用工附加与人员机动金", itemEn: "Employment overhead and staffing buffer", basis: "社保差额、加班及招聘周转", basisEn: "Benefits gap, overtime and recruitment buffer", cost: 4_000 },
    ],
  },
  {
    group: "获客与销售", groupEn: "Marketing and sales",
    subtotal: 12_000,
    rows: [
      { item: "线上投放与内容制作", itemEn: "Online ads and content production", basis: "本地平台及社群获客", basisEn: "Local platforms and community acquisition", cost: 8_000 },
      { item: "转介绍、公开课与活动", itemEn: "Referrals, open classes and events", basis: "体验课及老带新", basisEn: "Trial classes and member referrals", cost: 4_000 },
    ],
  },
  {
    group: "系统与收款", groupEn: "Systems and payments",
    subtotal: 5_000,
    rows: [
      { item: "韵动吧、会员与通信工具", itemEn: "Yundongba, membership and communication tools", basis: "订场、会员、企业通信", basisEn: "Booking, membership and business communication", cost: 2_800 },
      { item: "微信/支付宝支付手续费", itemEn: "WeChat/Alipay payment fees", basis: "按成熟收入约0.6%预留", basisEn: "Approx. 0.6% of mature revenue", cost: 2_200 },
    ],
  },
  {
    group: "耗材与维护", groupEn: "Consumables and maintenance",
    subtotal: 8_000,
    rows: [
      { item: "训练球、清洁及日常耗材", itemEn: "Training balls, cleaning and daily supplies", basis: "不含租拍和发球机", basisEn: "Excludes rental rackets and ball machines", cost: 4_000 },
      { item: "场地、灯光、空调维护金", itemEn: "Court, lighting and AC maintenance reserve", basis: "按月计提维修准备", basisEn: "Monthly maintenance provision", cost: 4_000 },
    ],
  },
  {
    group: "行政与风险", groupEn: "Administration and risk",
    subtotal: 14_000,
    rows: [
      { item: "代理记账与申报", itemEn: "Bookkeeping and tax filing", basis: "公司月度财税服务", basisEn: "Monthly corporate accounting service", cost: 2_000 },
      { item: "公众责任险及财产险摊销", itemEn: "Public liability and property insurance", basis: "最终按保单报价", basisEn: "Subject to final policy quote", cost: 1_000 },
      { item: "办公、银行及行政杂费", itemEn: "Office, banking and admin expenses", basis: "印刷、快递、账户等", basisEn: "Printing, courier and account fees", cost: 1_000 },
      { item: "流转税及附加缓冲", itemEn: "Turnover tax and surcharge buffer", basis: "暂估值，以实际纳税口径为准", basisEn: "Estimate; subject to actual tax treatment", cost: 10_000 },
    ],
  },
];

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

function simulatePayback(initial: number, rent: number, otherCosts: number, revenue: number) {
  const ramp = [0.4, 0.55, 0.7, 0.8, 0.9, 1];
  const variableShare = DEFAULTS.coachSettlement / DEFAULTS.otherCosts;
  let balance = -initial;
  let cashAt36 = balance;
  let payback = Number.POSITIVE_INFINITY;
  for (let month = 1; month <= 240; month++) {
    const factor = ramp[month - 1] ?? 1;
    const monthRevenue = revenue * factor;
    const monthOther = otherCosts * ((1 - variableShare) + variableShare * factor);
    const cash = monthRevenue - monthOther - rent;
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

export default function Calculator() {
  const [lang, setLang] = useState<Language>("zh");
  const [rent, setRent] = useState(DEFAULTS.rent);
  const [otherCosts, setOtherCosts] = useState(DEFAULTS.otherCosts);
  const [revenue, setRevenue] = useState(DEFAULTS.revenue);
  const [slabRequired, setSlabRequired] = useState(false);
  const [constructionBudget, setConstructionBudget] = useState(1_250_000);

  const t = (zh: string, en: string) => lang === "zh" ? zh : en;
  const constructionRows = BASE_CONSTRUCTION_ROWS.map((row) => row.floor && slabRequired
    ? { ...row, item: "混凝土地基、找平及面层前处理", itemEn: "New concrete base, levelling and surface preparation", basis: "2,400㎡ × 70元 + 养护处理", basisEn: "2,400 sqm × RMB 70 plus curing/preparation", cost: 198_000 }
    : row);
  const recommendedConstruction = constructionRows.reduce((sum, row) => sum + row.cost, 0);

  const results = useMemo(() => {
    const totalCosts = rent + otherCosts;
    const net = revenue - totalCosts;
    const initialInvestment = constructionBudget + rent * DEFAULTS.rentCashMonths + DEFAULTS.nonConstructionStartup;
    const staticPayback = net > 0 ? initialInvestment / net : Number.POSITIVE_INFINITY;
    const practical = simulatePayback(initialInvestment, rent, otherCosts, revenue);
    return { totalCosts, net, initialInvestment, staticPayback, practicalPayback: practical.payback, cashAfter36Months: practical.cashAt36, annualNet: net * 12, margin: revenue > 0 ? net / revenue * 100 : 0 };
  }, [rent, otherCosts, revenue, constructionBudget]);

  const scenarios = [{ label: "保守", labelEn: "Conservative", factor: .8 }, { label: "当前", labelEn: "Base", factor: 1 }, { label: "积极", labelEn: "Upside", factor: 1.2 }].map((scenario) => {
    const scenarioRevenue = revenue * scenario.factor;
    const scenarioNet = scenarioRevenue - results.totalCosts;
    return { ...scenario, revenue: scenarioRevenue, net: scenarioNet, payback: scenarioNet > 0 ? results.initialInvestment / scenarioNet : Number.POSITIVE_INFINITY };
  });

  const reset = () => { setRent(DEFAULTS.rent); setOtherCosts(DEFAULTS.otherCosts); setRevenue(DEFAULTS.revenue); setSlabRequired(false); setConstructionBudget(1_250_000); };
  const setFloorMode = (required: boolean) => { setSlabRequired(required); setConstructionBudget(required ? 1_388_000 : 1_250_000); };
  const costShare = revenue > 0 ? Math.min(100, results.totalCosts / revenue * 100) : 100;
  const knownSubtotal = slabRequired ? 628_000 : 460_000;
  const monthlyBaseline = MONTHLY_COST_GROUPS.reduce((sum, group) => sum + group.subtotal, 0);
  const monthlyAdjustment = otherCosts - monthlyBaseline;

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
        <div className="site-facts"><span><b>2,900㎡</b> {t("总面积", "TOTAL AREA")}</span><span><b>¥1.65</b> {t("每㎡/天租金", "PER SQM / DAY")}</span><span><b>¥145,544</b> {t("平均月租", "AVG. MONTHLY RENT")}</span><span><b>4</b> {t("名教练", "COACHES")}</span><span><b>600h</b> {t("月授课", "COACHING / MONTH")}</span></div>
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
            <MoneyField accent="#2c91ff" hint={t("含教练结算、能耗、运营和税费缓冲", "Coach pay, utilities, operations and tax buffer")} label={t("其他月成本", "Other monthly costs")} lang={lang} max={450_000} onChange={setOtherCosts} period={t("每月", "MONTHLY")} step={1_000} value={otherCosts}/>
            <MoneyField accent="#97d700" hint={t("课程30万 + 场租假设6万", "RMB 300k coaching + RMB 60k court-rental assumption")} label={t("成熟月收入", "Mature monthly revenue")} lang={lang} max={900_000} onChange={setRevenue} period={t("每月", "MONTHLY")} step={5_000} value={revenue}/>
          </div>
          <aside className="cost-note"><div className="note-icon">i</div><div><strong>{t("成熟收入默认构成", "DEFAULT MATURE REVENUE")}</strong><p>{t("课程：4名教练 × 每人150小时 × 500元 = 30万元；场租：400个付费小时 × 150元 = 6万元。场租是待验证假设，不是现有订单。", "Coaching: 4 coaches × 150 hours × RMB 500 = RMB 300k. Court rental: 400 paid hours × RMB 150 = RMB 60k. Rental revenue is an assumption to validate, not an existing order book.")}</p></div></aside>
        </div>

        <aside className={`results-panel ${results.net <= 0 ? "is-loss" : ""}`}>
          <div className="results-head"><span>HUACAO MODEL</span><i><b/>{t("实时计算", "LIVE")}</i></div>
          <p className="result-label">{t("预计实际回本周期 · 含6个月爬坡", "Estimated payback · including six-month ramp")}</p>
          <div className="payback">{formatMonths(results.practicalPayback, lang)}</div>
          <p className="payback-note">{t("爬坡收入按40%→55%→70%→80%→90%→100%；教练课时结算随收入同步变化。", "Revenue ramps 40%→55%→70%→80%→90%→100%; coach session pay scales with revenue.")}</p>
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

      <section className="rental-section">
        <div className="section-title"><div><span>02</span><h2>{t("6万元场租假设从哪里来", "Where the RMB 60k Rental Assumption Comes From")}</h2></div><p>{t("这是经营假设，不是已验证收入", "Planning assumption, not validated revenue")}</p></div>
        <div className="rental-formula">
          <div><span>{t("理论月容量", "THEORETICAL CAPACITY")}</span><strong>1,680h</strong><small>{t("4片 × 14小时 × 30天", "4 courts × 14 hours × 30 days")}</small></div>
          <b>−</b><div><span>{t("教练占用", "COACHING USE")}</span><strong>600h</strong><small>{t("课程收入30万元", "RMB 300k coaching revenue")}</small></div>
          <b>=</b><div><span>{t("剩余可售时段", "REMAINING CAPACITY")}</span><strong>1,080h</strong><small>{t("尚未考虑维修和活动封场", "Before maintenance/event closures")}</small></div>
        </div>
        <div className="rental-assumption"><div><span>{t("基准场租收入", "BASE RENTAL REVENUE")}</span><strong>400h × ¥150 = ¥60,000</strong></div><p>{t("相当于卖出剩余时段的37%，总场地利用率约60%。空调电费全年均摊后，36万元总收入约余1.3万元/月，但按当前启动资金计算，回本仍超过20年。", "This sells 37% of remaining hours and produces roughly 60% total court utilisation. After annualising AC electricity, RMB 360k revenue leaves about RMB 13k/month, but payback still exceeds 20 years on the current start-up capital.")}</p></div>
        <div className="rental-scenarios"><div><span>{t("保守", "Conservative")}</span><strong>216h × ¥150 = ¥32,400</strong><small>{t("剩余时段售出20%", "20% of remaining hours sold")}</small></div><div className="active"><span>{t("基准", "Base")}</span><strong>400h × ¥150 = ¥60,000</strong><small>{t("剩余时段售出37%", "37% of remaining hours sold")}</small></div><div><span>{t("积极", "Upside")}</span><strong>540h × ¥150 = ¥81,000</strong><small>{t("剩余时段售出50%", "50% of remaining hours sold")}</small></div></div>
        <p className="cost-disclaimer">{t("注意：如果课程和散客订场使用同一小时，不能重复计入收入。签约前应在韵动吧记录周边3–5家室内场馆连续四周的价格、晚间满场率和周末满场率。", "Important: coaching and public rental cannot both be counted for the same court-hour. Before signing, track prices plus evening/weekend occupancy at 3–5 nearby indoor venues on Yundongba for four consecutive weeks.")}</p>
      </section>

      <section className="monthly-cost-section">
        <div className="section-title"><div><span>03</span><h2>{t("其他月成本明细", "Detailed Monthly Operating Costs")}</h2></div><p>{t(`默认合计 ${formatWan(monthlyBaseline, lang)}，不含房租`, `Default total ${formatWan(monthlyBaseline, lang)}, excluding rent`)}</p></div>
        <div className="coach-strip">
          <div><span>{t("教练人数", "COACHES")}</span><strong>{t("4名", "4")}</strong></div><div><span>{t("人均月课时", "HOURS PER COACH")}</span><strong>{t("150小时", "150 hours")}</strong></div><div><span>{t("客户均价", "CUSTOMER RATE")}</span><strong>{t("500元/小时", "RMB 500/hour")}</strong></div><div><span>{t("教练结算", "COACH SESSION PAY")}</span><strong>{t("200元/小时", "RMB 200/hour")}</strong></div>
        </div>
        <div className="monthly-cost-table">
          <div className="monthly-cost-row monthly-cost-header"><span>{t("类别 / 支出项目", "CATEGORY / COST ITEM")}</span><span>{t("测算依据", "BASIS")}</span><span>{t("月金额", "MONTHLY")}</span></div>
          {MONTHLY_COST_GROUPS.map((group) => <div className="monthly-cost-group" key={group.group}><div className="monthly-cost-group-title"><strong>{lang === "zh" ? group.group : group.groupEn}</strong><span>{t("小计", "Subtotal")} {formatWan(group.subtotal, lang)}</span></div>{group.rows.map((row) => <div className="monthly-cost-row" key={row.item}><span>{lang === "zh" ? row.item : row.itemEn}</span><span>{lang === "zh" ? row.basis : row.basisEn}</span><strong>{money.format(row.cost).replace("CN¥", "¥")}</strong></div>)}</div>)}
          {monthlyAdjustment !== 0 && <div className="monthly-cost-row manual-adjustment"><span>{t("手动调整差额", "Manual adjustment")}</span><span>{t("修改上方“其他月成本”后自动补差", "Balances changes to the input above")}</span><strong className={monthlyAdjustment < 0 ? "negative" : ""}>{monthlyAdjustment > 0 ? "+" : "−"}{money.format(Math.abs(monthlyAdjustment)).replace("CN¥", "¥")}</strong></div>}
          <div className="monthly-cost-row monthly-cost-total"><span>{t("其他月成本合计", "TOTAL OTHER MONTHLY COSTS")}</span><span>{t("教练结算随实际课时变化", "Coach pay varies with actual hours")}</span><strong>{formatWan(otherCosts, lang)}</strong></div>
        </div>
        <p className="cost-disclaimer">{t("空调仅按8、9、10月开启：旺季每月暂估1.8万元，全年5.4万元，折算月均4,500元。支付手续费和税费仍属暂估；教练底薪尚未纳入。", "AC is assumed to run only in August, September and October: RMB 18k per active month, RMB 54k per year, or RMB 4.5k monthly on an annualised basis. Payment fees and taxes remain estimates; coach base salaries are excluded.")}</p>
      </section>

      <section className="construction-section">
        <div className="section-title"><div><span>04</span><h2>{t("工程预算复核", "Construction Budget Review")}</h2></div><p>{t("含税落地暂估，签约前需三家报价", "Tax-inclusive estimates; obtain three quotes")}</p></div>
        <div className="budget-verdict"><div><span>{t("原提出总预算", "ORIGINAL BUDGET")}</span><strong>{formatWan(800_000, lang)}</strong></div><div className="verdict-arrow">→</div><div><span>{t("当前建议控制数", "RECOMMENDED CONTROL")}</span><strong>{formatWan(recommendedConstruction, lang)}</strong></div><p>{t(`已知项目小计已达${formatWan(knownSubtotal, lang)}。80万元仅在地面可直接利用、公共区极简且消防和配电几乎无需整改时勉强成立。`, `Known items already total ${formatWan(knownSubtotal, lang)}. RMB 800k works only if the floor is reusable, the common area is extremely lean, and fire/power upgrades are minimal.`)}</p></div>
        <div className="floor-toggle" role="group" aria-label={t("地面施工方案", "Floor construction option")}><button className={!slabRequired ? "active" : ""} onClick={() => setFloorMode(false)} type="button"><b>{t("现有混凝土地面可用", "Existing slab is reusable")}</b><span>{t("检测、打磨和局部修补", "Testing, grinding and local repair")}</span></button><button className={slabRequired ? "active" : ""} onClick={() => setFloorMode(true)} type="button"><b>{t("需要新做混凝土基层", "New concrete base required")}</b><span>{t("按2,400㎡ × 70元并计养护处理", "2,400 sqm × RMB 70 plus curing")}</span></button></div>
        <div className="cost-table"><div className="cost-row cost-header"><span>{t("项目", "ITEM")}</span><span>{t("测算依据", "BASIS")}</span><span>{t("金额", "AMOUNT")}</span></div>{constructionRows.map((row) => <div className="cost-row" key={row.item}><span>{lang === "zh" ? row.item : row.itemEn}</span><span>{lang === "zh" ? row.basis : row.basisEn}</span><strong>{formatWan(row.cost, lang)}</strong></div>)}<div className="cost-row cost-total"><span>{t("建议工程控制总额", "RECOMMENDED CONSTRUCTION CONTROL")}</span><span>{t("不含租金、运营储备", "Excludes rent and operating reserve")}</span><strong>{formatWan(recommendedConstruction, lang)}</strong></div></div>
        <div className="budget-input-card"><div><label htmlFor="construction-budget">{t("用于回本计算的工程预算", "Construction budget used for payback")}</label><p>{t("可输入施工方最终总包报价；默认使用上述建议值。", "Enter the contractor's final quote; the recommended figure is the default.")}</p></div><div className="money-input compact"><span>¥</span><input id="construction-budget" min="0" step="10000" type="number" value={constructionBudget} onChange={(event) => setConstructionBudget(Math.max(0, Number(event.target.value) || 0))}/></div></div>
      </section>

      <section className="investment-section"><div className="section-title"><div><span>05</span><h2>{t("总启动资金构成", "Total Start-up Capital")}</h2></div><p>{t("当前合计", "Current total")} {formatWan(results.initialInvestment, lang)}</p></div><div className="investment-cards"><div><span>{t("工程改造", "Construction")}</span><strong>{formatWan(constructionBudget, lang)}</strong></div><div><span>{t("押金及预付租金", "Deposit and prepaid rent")}</span><strong>{formatWan(rent * 6, lang)}</strong><small>{t("按6个月租金占用", "Six months of rent cash usage")}</small></div><div><span>{t("公司、合同及人员手续", "Company, contracts and personnel")}</span><strong>{formatWan(80_000, lang)}</strong></div><div><span>{t("开业筹备与获客", "Opening and acquisition")}</span><strong>{formatWan(100_000, lang)}</strong></div><div><span>{t("运营资金储备", "Operating reserve")}</span><strong>{formatWan(800_000, lang)}</strong></div><div><span>{t("会员退款准备", "Member refund reserve")}</span><strong>{formatWan(100_000, lang)}</strong></div></div></section>

      <section className="scenario-section"><div className="section-title scenario-title"><div><span>06</span><h2>{t("成熟收入敏感性", "Mature Revenue Sensitivity")}</h2></div><p>{t("仅调整收入，成本与启动资金不变", "Revenue changes only; costs and capital stay fixed")}</p></div><div className="scenario-table"><div className="scenario-row scenario-header"><span>{t("情景", "SCENARIO")}</span><span>{t("月收入", "REVENUE")}</span><span>{t("月现金流", "CASH FLOW")}</span><span>{t("静态回本", "STATIC PAYBACK")}</span></div>{scenarios.map((scenario) => <div className={`scenario-row ${scenario.factor === 1 ? "active" : ""}`} key={scenario.label}><span><i className={`dot dot-${scenario.label}`}/><b>{lang === "zh" ? scenario.label : scenario.labelEn}</b><small>{scenario.factor === 1 ? t("基准输入", "Base input") : `${t("收入", "Revenue")} ${scenario.factor < 1 ? "−" : "+"}20%`}</small></span><span>{formatWan(scenario.revenue, lang)}</span><span className={scenario.net < 0 ? "negative" : "positive"}>{scenario.net >= 0 ? "+" : ""}{formatWan(scenario.net, lang)}</span><span>{formatMonths(scenario.payback, lang)}</span></div>)}</div></section>

      <section className="gates-section"><div className="section-title"><div><span>07</span><h2>{t("签约前四项硬门槛", "Four Gates Before Lease Signing")}</h2></div></div><div className="gates-grid"><div><b>01</b><strong>{t("柱网与净高", "Column Grid and Clear Height")}</strong><p>{t("取得CAD或现场激光测量，按每片至少约36×18米的无障碍包络排布；柱、斜撑和吊车梁不得侵入。", "Obtain CAD or laser measurements and fit each court within an unobstructed envelope of roughly 36 × 18 m; columns, braces and crane beams must not intrude.")}</p></div><div><b>02</b><strong>{t("地面检测", "Floor Testing")}</strong><p>{t("检测平整度、含水率、裂缝、强度及原涂层附着力，并写入施工合同和保修条件。", "Test flatness, moisture, cracks, strength and coating adhesion, then include the results in the works contract and warranty.")}</p></div><div><b>03</b><strong>{t("配电与制冷", "Power and Cooling")}</strong><p>{t("核实变压器余量、三相电、夏季峰值电价和外机位置；8台10匹先做冷负荷与送风模拟。", "Verify transformer headroom, three-phase power, summer peak tariffs and outdoor-unit locations; model cooling load and airflow first.")}</p></div><div><b>04</b><strong>{t("消防与用途", "Fire Safety and Permitted Use")}</strong><p>{t("核验证照用途、产权方同意、疏散距离、出口、喷淋/报警/消火栓及体育培训经营路径。", "Verify permitted use, owner consent, egress distance, exits, sprinklers, alarms, hydrants and the operating path for sports training.")}</p></div></div></section>

      <footer><p>{t("这是基于现场视频和当前口头报价的投资初筛，不是施工图预算。正式签约前，应以测量图、地面检测、冷负荷计算、照明模拟和消防意见为准。", "This is an initial investment screen based on the site video and verbal quotes, not a construction drawing estimate. Final decisions require measured plans, floor tests, cooling-load calculations, lighting simulation and fire-safety review.")}</p><span>HUACAO COURT4 MODEL · 2026</span></footer>
    </main>
  );
}
