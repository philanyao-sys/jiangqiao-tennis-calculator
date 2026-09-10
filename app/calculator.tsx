"use client";

import { useMemo, useState } from "react";

const DEFAULTS = {
  rent: 35_000,
  otherCosts: 215_000,
  revenue: 360_000,
  rentCashMonths: 6,
  nonConstructionStartup: 1_080_000,
  coachingHours: 600,
  courseRate: 500,
  coachSettlement: 120_000,
};

const BASE_CONSTRUCTION_ROWS = [
  { item: "清场、垃圾外运", basis: "已获报价", cost: 30_000 },
  { item: "测量排布、地面及机电检测", basis: "签约前必须完成", cost: 30_000 },
  { item: "基层打磨、裂缝修补、局部找平", basis: "现有地坪通过检测", cost: 60_000, floor: true },
  { item: "四片场丙烯酸面层", basis: "2,400㎡ × 50元", cost: 120_000 },
  { item: "网球专项灯具", basis: "四片场报价", cost: 60_000 },
  { item: "8台10匹空调", basis: "设备及标准安装暂估", cost: 250_000 },
  { item: "球网柱、隔网、背景网及柱体软包", basis: "四片场完整配置", cost: 70_000 },
  { item: "灯光/空调配电、线缆、冷凝水", basis: "现有容量可用前提", cost: 80_000 },
  { item: "循环风扇、屋面热气分层与遮光", basis: "高挑空厂房必要项", cost: 75_000 },
  { item: "500㎡公共区轻装修", basis: "前台、更衣、休息、基础卫浴", cost: 235_000 },
  { item: "消防、疏散、应急照明局部整改", basis: "不含系统性大改", cost: 80_000 },
  { item: "监控、门禁、网络、音响", basis: "基础运营配置", cost: 30_000 },
  { item: "设计、项目管理、验收清洁", basis: "轻量配置", cost: 20_000 },
  { item: "工程预备金", basis: "约10%风险缓冲", cost: 110_000 },
];

const MONTHLY_COST_GROUPS = [
  {
    group: "教练团队",
    subtotal: 120_000,
    rows: [
      { item: "4名教练课时结算", basis: "4人 × 150小时 × 200元", cost: 120_000 },
    ],
  },
  {
    group: "水电与制冷",
    subtotal: 32_000,
    rows: [
      { item: "8台10匹空调电费", basis: "成熟月分区开启暂估", cost: 18_000 },
      { item: "四片场灯光电费", basis: "营业时段按需开启", cost: 5_000 },
      { item: "公共区、风扇与热水电费", basis: "前台、更衣及循环风扇", cost: 3_000 },
      { item: "基本电费及季节波动准备", basis: "容量费、夏季峰值缓冲", cost: 6_000 },
    ],
  },
  {
    group: "现场运营人员",
    subtotal: 24_000,
    rows: [
      { item: "股东运营值班补贴", basis: "上限5,000元/月", cost: 5_000 },
      { item: "兼职销售与客服", basis: "配合AI及线上工具", cost: 6_000 },
      { item: "日常保洁", basis: "场地及500㎡公共区", cost: 5_000 },
      { item: "晚间、周末高峰支援", basis: "兼职排班及临时替班", cost: 4_000 },
      { item: "用工附加与人员机动金", basis: "社保差额、加班及招聘周转", cost: 4_000 },
    ],
  },
  {
    group: "获客与销售",
    subtotal: 12_000,
    rows: [
      { item: "线上投放与内容制作", basis: "本地平台及社群获客", cost: 8_000 },
      { item: "转介绍、公开课与活动", basis: "体验课及老带新", cost: 4_000 },
    ],
  },
  {
    group: "系统与收款",
    subtotal: 5_000,
    rows: [
      { item: "韵动吧、会员与通信工具", basis: "订场、会员、企业通信", cost: 2_800 },
      { item: "微信/支付宝支付手续费", basis: "按成熟收入约0.6%预留", cost: 2_200 },
    ],
  },
  {
    group: "耗材与维护",
    subtotal: 8_000,
    rows: [
      { item: "训练球、清洁及日常耗材", basis: "不含租拍和发球机", cost: 4_000 },
      { item: "场地、灯光、空调维护金", basis: "按月计提维修准备", cost: 4_000 },
    ],
  },
  {
    group: "行政与风险",
    subtotal: 14_000,
    rows: [
      { item: "代理记账与申报", basis: "公司月度财税服务", cost: 2_000 },
      { item: "公众责任险及财产险摊销", basis: "最终按保单报价", cost: 1_000 },
      { item: "办公、银行及行政杂费", basis: "印刷、快递、账户等", cost: 1_000 },
      { item: "流转税及附加缓冲", basis: "暂估值，以实际纳税口径为准", cost: 10_000 },
    ],
  },
];

const money = new Intl.NumberFormat("zh-CN", { style: "currency", currency: "CNY", maximumFractionDigits: 0 });
const number = new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 1 });
const formatWan = (value: number) => `${number.format(value / 10_000)} 万元`;

function formatMonths(value: number) {
  if (!Number.isFinite(value)) return "暂时无法回本";
  const rounded = Math.ceil(value * 10) / 10;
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

type FieldProps = { label: string; hint: string; value: number; onChange: (value: number) => void; max: number; step: number; accent: string };

function MoneyField({ label, hint, value, onChange, max, step, accent }: FieldProps) {
  return (
    <div className="field-card" style={{ "--accent": accent } as React.CSSProperties}>
      <div className="field-heading"><div><label>{label}</label><p>{hint}</p></div><span className="field-pill">每月</span></div>
      <div className="money-input"><span>¥</span><input aria-label={label} min="0" step={step} type="number" value={value} onChange={(event) => onChange(Math.max(0, Number(event.target.value) || 0))}/></div>
      <div className="field-footer"><input aria-label={`${label}滑块`} className="range" max={max} min="0" step={step} type="range" value={Math.min(value, max)} onChange={(event) => onChange(Number(event.target.value))}/><strong>{formatWan(value)}</strong></div>
    </div>
  );
}

export default function Calculator() {
  const [rent, setRent] = useState(DEFAULTS.rent);
  const [otherCosts, setOtherCosts] = useState(DEFAULTS.otherCosts);
  const [revenue, setRevenue] = useState(DEFAULTS.revenue);
  const [slabRequired, setSlabRequired] = useState(false);
  const [constructionBudget, setConstructionBudget] = useState(1_250_000);

  const constructionRows = BASE_CONSTRUCTION_ROWS.map((row) => row.floor && slabRequired
    ? { ...row, item: "混凝土地基、找平及面层前处理", basis: "2,400㎡ × 70元 + 养护处理", cost: 198_000 }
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

  const scenarios = [{ label: "保守", factor: .8 }, { label: "当前", factor: 1 }, { label: "积极", factor: 1.2 }].map((scenario) => {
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
    <main>
      <header className="topbar">
        <a className="brand" href="#top" aria-label="返回顶部"><span className="brand-mark" aria-hidden="true"/><span>COURT<span className="brand-accent">4</span></span></a>
        <button className="reset-button" onClick={reset} type="button"><span aria-hidden="true">↻</span>恢复默认值</button>
      </header>

      <section className="hero" id="top">
        <div className="eyebrow"><span/> 华漕华夏路 · 四片室内网球场</div>
        <h1>投入与回本<br/><em>重新算清。</em></h1>
        <p>基于现场视频、总面积2900㎡、四片场及500㎡公共区域建立的第一版投资模型。</p>
        <div className="site-facts"><span><b>2,900㎡</b> 总面积</span><span><b>2,400㎡</b> 球场区</span><span><b>500㎡</b> 公共区</span><span><b>4人</b> 教练团队</span><span><b>600h</b> 月授课</span></div>
      </section>

      <section className="video-audit">
        <div className="audit-heading"><span>现场判断</span><strong>现有地面值得先检测，不建议直接重做。</strong></div>
        <div className="audit-grid">
          <div><b>地面</b><p>视频中地坪连续、平整且有明显反光，像已做过密封或树脂面层。先做平整度、含水率、裂缝及拉拔测试；即使不重浇，也需打磨和修补。</p></div>
          <div><b>空间</b><p>高挑空条件较好，但中间柱列与斜撑必须落到CAD图。四片场区仅约600㎡/片，属于紧凑排布，柱体不能进入安全缓冲区。</p></div>
          <div><b>热环境</b><p>钢板屋面带采光带，夏季热负荷和眩光会很明显。8台10匹更适合作为分区送风，必须配合循环风扇、遮光和屋面热气分层处理。</p></div>
        </div>
      </section>

      <section className="workspace">
        <div className="inputs-panel">
          <div className="section-title"><div><span>01</span><h2>输入经营参数</h2></div><p>租金未确认，暂沿用3.5万元</p></div>
          <div className="fields">
            <MoneyField accent="#ff5a36" hint="物业租金，不含水电" label="每月房租" max={180_000} onChange={setRent} step={1_000} value={rent}/>
            <MoneyField accent="#2c91ff" hint="含教练结算、能耗、运营和税费缓冲" label="其他月成本" max={450_000} onChange={setOtherCosts} step={1_000} value={otherCosts}/>
            <MoneyField accent="#97d700" hint="课程30万 + 场租及其他6万" label="成熟月收入" max={900_000} onChange={setRevenue} step={5_000} value={revenue}/>
          </div>
          <aside className="cost-note"><div className="note-icon">i</div><div><strong>成熟收入默认构成</strong><p>课程：4名教练 × 每人150小时 × 500元 = 30万元；散客订场、会员及其他收入暂估6万元。课程收入和订场收入必须分时段记录，避免同一场地重复计算。</p></div></aside>
        </div>

        <aside className={`results-panel ${results.net <= 0 ? "is-loss" : ""}`}>
          <div className="results-head"><span>HUACAO MODEL</span><i><b/>实时计算</i></div>
          <p className="result-label">预计实际回本周期 · 含6个月爬坡</p>
          <div className="payback">{formatMonths(results.practicalPayback)}</div>
          <p className="payback-note">爬坡收入按40%→55%→70%→80%→90%→100%；教练课时结算随收入同步变化。</p>
          <div className="hero-metric"><span>成熟月经营现金流</span><strong>{results.net >= 0 ? "+" : "−"}{money.format(Math.abs(results.net)).replace("CN¥", "¥")}</strong><small>经营利润率 {number.format(results.margin)}%</small></div>
          <div className="metric-grid">
            <div><span>项目总启动资金</span><strong>{formatWan(results.initialInvestment)}</strong></div>
            <div><span>成熟月盈亏平衡</span><strong>{formatWan(results.totalCosts)}</strong></div>
            <div><span>成熟期静态回本</span><strong>{formatMonths(results.staticPayback)}</strong></div>
            <div><span>36个月累计现金</span><strong className={results.cashAfter36Months < 0 ? "negative" : ""}>{formatWan(results.cashAfter36Months)}</strong></div>
          </div>
          <div className="income-bar-wrap"><div className="bar-label"><span>成熟月成本占收入</span><b>{number.format(revenue > 0 ? results.totalCosts / revenue * 100 : 0)}%</b></div><div className="income-bar"><span style={{ width: `${costShare}%` }}/></div><div className="bar-scale"><span>成本 {formatWan(results.totalCosts)}</span><span>收入 {formatWan(revenue)}</span></div></div>
          {results.net <= 0 && <div className="warning">当前收入不足以覆盖月成本；至少还需增加 {formatWan(Math.abs(results.net))}/月。</div>}
        </aside>
      </section>

      <section className="monthly-cost-section">
        <div className="section-title"><div><span>02</span><h2>其他月成本明细</h2></div><p>默认合计 {formatWan(monthlyBaseline)}，不含房租</p></div>
        <div className="coach-strip">
          <div><span>教练人数</span><strong>4名</strong></div>
          <div><span>人均月课时</span><strong>150小时</strong></div>
          <div><span>客户均价</span><strong>500元/小时</strong></div>
          <div><span>教练结算</span><strong>200元/小时</strong></div>
        </div>
        <div className="monthly-cost-table">
          <div className="monthly-cost-row monthly-cost-header"><span>类别 / 支出项目</span><span>测算依据</span><span>月金额</span></div>
          {MONTHLY_COST_GROUPS.map((group) => (
            <div className="monthly-cost-group" key={group.group}>
              <div className="monthly-cost-group-title"><strong>{group.group}</strong><span>小计 {formatWan(group.subtotal)}</span></div>
              {group.rows.map((row) => <div className="monthly-cost-row" key={row.item}><span>{row.item}</span><span>{row.basis}</span><strong>{money.format(row.cost).replace("CN¥", "¥")}</strong></div>)}
            </div>
          ))}
          {monthlyAdjustment !== 0 && <div className="monthly-cost-row manual-adjustment"><span>手动调整差额</span><span>你在上方修改“其他月成本”后自动补差</span><strong className={monthlyAdjustment < 0 ? "negative" : ""}>{monthlyAdjustment > 0 ? "+" : "−"}{money.format(Math.abs(monthlyAdjustment)).replace("CN¥", "¥")}</strong></div>}
          <div className="monthly-cost-row monthly-cost-total"><span>其他月成本合计</span><span>教练结算随实际课时变化</span><strong>{formatWan(otherCosts)}</strong></div>
        </div>
        <p className="cost-disclaimer">其中空调电费、支付手续费和税费属于暂估项。取得设备功率、电价、商户费率及税务口径后，应优先替换这四项；教练无责/有责底薪尚未纳入，当前完全按课时结算。</p>
      </section>

      <section className="construction-section">
        <div className="section-title"><div><span>03</span><h2>工程预算复核</h2></div><p>金额均为含税落地暂估，签约前需三家报价</p></div>
        <div className="budget-verdict">
          <div><span>你提出的总预算</span><strong>80万元</strong></div><div className="verdict-arrow">→</div><div><span>当前建议控制数</span><strong>{formatWan(recommendedConstruction)}</strong></div>
          <p>已知项目小计就达到{formatWan(knownSubtotal)}。80万元仅在地面可直接利用、公共区极简、现有消防和配电几乎无需整改时勉强成立；作为签约模型偏乐观。</p>
        </div>
        <div className="floor-toggle" role="group" aria-label="地面施工方案">
          <button className={!slabRequired ? "active" : ""} onClick={() => setFloorMode(false)} type="button"><b>现有混凝土地面可用</b><span>检测、打磨和局部修补</span></button>
          <button className={slabRequired ? "active" : ""} onClick={() => setFloorMode(true)} type="button"><b>需要新做混凝土基层</b><span>按2,400㎡ × 70元并计养护处理</span></button>
        </div>
        <div className="cost-table">
          <div className="cost-row cost-header"><span>项目</span><span>测算依据</span><span>金额</span></div>
          {constructionRows.map((row) => <div className="cost-row" key={row.item}><span>{row.item}</span><span>{row.basis}</span><strong>{formatWan(row.cost)}</strong></div>)}
          <div className="cost-row cost-total"><span>建议工程控制总额</span><span>不含租金、运营储备</span><strong>{formatWan(recommendedConstruction)}</strong></div>
        </div>
        <div className="budget-input-card"><div><label htmlFor="construction-budget">用于回本计算的工程预算</label><p>可输入施工方最终总包报价；当前默认使用上述建议值。</p></div><div className="money-input compact"><span>¥</span><input id="construction-budget" min="0" step="10000" type="number" value={constructionBudget} onChange={(event) => setConstructionBudget(Math.max(0, Number(event.target.value) || 0))}/></div></div>
      </section>

      <section className="investment-section">
        <div className="section-title"><div><span>04</span><h2>总启动资金构成</h2></div><p>当前合计 {formatWan(results.initialInvestment)}</p></div>
        <div className="investment-cards">
          <div><span>工程改造</span><strong>{formatWan(constructionBudget)}</strong></div>
          <div><span>押金及预付租金</span><strong>{formatWan(rent * 6)}</strong><small>按6个月租金占用</small></div>
          <div><span>公司、合同及人员手续</span><strong>8万元</strong></div>
          <div><span>开业筹备与获客</span><strong>10万元</strong></div>
          <div><span>运营资金储备</span><strong>80万元</strong></div>
          <div><span>会员退款准备</span><strong>10万元</strong></div>
        </div>
      </section>

      <section className="scenario-section">
        <div className="section-title scenario-title"><div><span>05</span><h2>成熟收入敏感性</h2></div><p>仅调整收入，成本与启动资金保持不变</p></div>
        <div className="scenario-table"><div className="scenario-row scenario-header"><span>情景</span><span>月收入</span><span>月现金流</span><span>静态回本</span></div>
          {scenarios.map((scenario) => <div className={`scenario-row ${scenario.factor === 1 ? "active" : ""}`} key={scenario.label}><span><i className={`dot dot-${scenario.label}`}/><b>{scenario.label}</b><small>{scenario.factor === 1 ? "基准输入" : `收入 ${scenario.factor < 1 ? "−" : "+"}20%`}</small></span><span>{formatWan(scenario.revenue)}</span><span className={scenario.net < 0 ? "negative" : "positive"}>{scenario.net >= 0 ? "+" : ""}{formatWan(scenario.net)}</span><span>{formatMonths(scenario.payback)}</span></div>)}
        </div>
      </section>

      <section className="gates-section">
        <div className="section-title"><div><span>06</span><h2>签约前四项硬门槛</h2></div></div>
        <div className="gates-grid">
          <div><b>01</b><strong>柱网与净高</strong><p>取得CAD或现场激光测量，按每片至少约36×18米的无障碍包络排布；柱、斜撑和吊车梁不得侵入。</p></div>
          <div><b>02</b><strong>地面检测</strong><p>3米靠尺平整度、含水率、裂缝、强度及原涂层拉拔测试，结果写进施工合同和保修条件。</p></div>
          <div><b>03</b><strong>配电与制冷</strong><p>核实现有变压器余量、三相电、夏季峰值电价和外机位置；8台10匹先做冷负荷与送风模拟。</p></div>
          <div><b>04</b><strong>消防与用途</strong><p>核验证照用途、产权方同意、疏散距离、出口、喷淋/报警/消火栓及体育培训经营路径。</p></div>
        </div>
      </section>

      <footer><p>这是基于现场视频和当前口头报价的投资初筛，不是施工图预算。正式签约前，应以测量图、地面检测、冷负荷计算、照明模拟和消防意见为准。</p><span>HUACAO COURT4 MODEL · 2026</span></footer>
    </main>
  );
}
