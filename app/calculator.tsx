"use client";

import { useMemo, useState } from "react";

const DEFAULTS = {
  rent: 35_000,
  otherCosts: 135_000,
  revenue: 300_000,
  initialInvestment: 2_110_000,
  rentCashMonths: 6,
};

const money = new Intl.NumberFormat("zh-CN", {
  style: "currency",
  currency: "CNY",
  maximumFractionDigits: 0,
});

const number = new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 1 });

function formatWan(value: number) {
  return `${number.format(value / 10_000)} 万元`;
}

function formatMonths(value: number) {
  if (!Number.isFinite(value)) return "暂时无法回本";
  const rounded = Math.ceil(value * 10) / 10;
  if (rounded < 12) return `${number.format(rounded)} 个月`;
  const years = Math.floor(rounded / 12);
  const months = Math.round((rounded - years * 12) * 10) / 10;
  return months > 0
    ? `${number.format(rounded)} 个月（约 ${years} 年 ${number.format(months)} 个月）`
    : `${number.format(rounded)} 个月（约 ${years} 年）`;
}

type FieldProps = {
  label: string;
  hint: string;
  value: number;
  onChange: (value: number) => void;
  max: number;
  step: number;
  accent: string;
};

function MoneyField({ label, hint, value, onChange, max, step, accent }: FieldProps) {
  return (
    <div className="field-card" style={{ "--accent": accent } as React.CSSProperties}>
      <div className="field-heading">
        <div>
          <label>{label}</label>
          <p>{hint}</p>
        </div>
        <span className="field-pill">每月</span>
      </div>
      <div className="money-input">
        <span>¥</span>
        <input
          aria-label={label}
          min="0"
          step={step}
          type="number"
          value={value}
          onChange={(event) => onChange(Math.max(0, Number(event.target.value) || 0))}
        />
      </div>
      <div className="field-footer">
        <input
          aria-label={`${label}滑块`}
          className="range"
          max={max}
          min="0"
          step={step}
          type="range"
          value={Math.min(value, max)}
          onChange={(event) => onChange(Number(event.target.value))}
        />
        <strong>{formatWan(value)}</strong>
      </div>
    </div>
  );
}

export default function Calculator() {
  const [rent, setRent] = useState(DEFAULTS.rent);
  const [otherCosts, setOtherCosts] = useState(DEFAULTS.otherCosts);
  const [revenue, setRevenue] = useState(DEFAULTS.revenue);

  const results = useMemo(() => {
    const totalCosts = rent + otherCosts;
    const net = revenue - totalCosts;
    const initialInvestment = DEFAULTS.initialInvestment + (rent - DEFAULTS.rent) * DEFAULTS.rentCashMonths;
    const payback = net > 0 ? initialInvestment / net : Number.POSITIVE_INFINITY;
    const annualNet = net * 12;
    const margin = revenue > 0 ? (net / revenue) * 100 : 0;
    const cashAfter36Months = net * 36 - initialInvestment;
    return { totalCosts, net, payback, annualNet, margin, cashAfter36Months, initialInvestment };
  }, [rent, otherCosts, revenue]);

  const scenarios = [
    { label: "保守", factor: 0.8 },
    { label: "当前", factor: 1 },
    { label: "积极", factor: 1.2 },
  ].map((scenario) => {
    const scenarioRevenue = revenue * scenario.factor;
    const scenarioNet = scenarioRevenue - results.totalCosts;
    return {
      ...scenario,
      revenue: scenarioRevenue,
      net: scenarioNet,
      payback: scenarioNet > 0 ? results.initialInvestment / scenarioNet : Number.POSITIVE_INFINITY,
    };
  });

  const reset = () => {
    setRent(DEFAULTS.rent);
    setOtherCosts(DEFAULTS.otherCosts);
    setRevenue(DEFAULTS.revenue);
  };

  const costShare = revenue > 0 ? Math.min(100, (results.totalCosts / revenue) * 100) : 100;

  return (
    <main>
      <header className="topbar">
        <a className="brand" href="#top" aria-label="返回顶部">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="17"/><path d="M10 17c8 2 13 8 15 20M38 31c-8-2-13-8-15-20"/></svg>
          </span>
          <span>COURT<span className="brand-accent">2</span></span>
        </a>
        <button className="reset-button" onClick={reset} type="button">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4v6h6M20 20v-6h-6M5.1 15a8 8 0 0 0 13.1 2M18.9 9A8 8 0 0 0 5.8 7"/></svg>
          恢复默认值
        </button>
      </header>

      <section className="hero" id="top">
        <div className="eyebrow"><span /> 上海 · 两片室内网球场</div>
        <h1>盈亏与回本<br/><em>一眼算清。</em></h1>
        <p>调整三个核心经营数据，即时查看月利润、现金安全边际和投资回本周期。</p>
        <div className="formula-chip">
          <span>计算口径</span>
          月经营现金流 = 成熟月收入 − 月租 − 其他月成本
        </div>
      </section>

      <section className="workspace">
        <div className="inputs-panel">
          <div className="section-title">
            <div><span>01</span><h2>输入经营参数</h2></div>
            <p>拖动滑块或直接输入金额</p>
          </div>

          <div className="fields">
            <MoneyField accent="#ff5a36" hint="物业租金，不含水电" label="每月房租" max={120_000} onChange={setRent} step={1_000} value={rent}/>
            <MoneyField accent="#2c91ff" hint="人工、水电、营销与杂费" label="其他月成本" max={350_000} onChange={setOtherCosts} step={1_000} value={otherCosts}/>
            <MoneyField accent="#97d700" hint="场租、课程与会员收入合计" label="成熟月收入" max={800_000} onChange={setRevenue} step={5_000} value={revenue}/>
          </div>

          <details className="advanced">
            <summary>
              <span><b>自动联动</b> · 一次性启动资金</span>
              <span className="summary-value">{formatWan(results.initialInvestment)} <i>+</i></span>
            </summary>
            <div className="advanced-content">
              <label>轻改造启动资金联动公式</label>
              <div className="investment-formula">
                <div><span>非租金启动资金</span><strong>190 万元</strong></div>
                <b>+</b>
                <div><span>签约租金占用</span><strong>{formatWan(rent * DEFAULTS.rentCashMonths)}</strong><small>{formatWan(rent)} × 6个月</small></div>
                <b>=</b>
                <div className="formula-total"><span>当前启动资金</span><strong>{formatWan(results.initialInvestment)}</strong></div>
              </div>
              <p className="investment-note">基准 211 万元对应月租 3.5 万元；月租每变动 1 万元，启动资金同步变动 6 万元。</p>
            </div>
          </details>

          <aside className="cost-note">
            <div className="note-icon">i</div>
            <div>
              <strong>默认“其他月成本”13.5万元参考构成</strong>
              <p>教练课时/提成 9.6万 · 水电空调 1.5万 · 兼职运营与销售 1万 · 营销 0.6万 · 系统、保险、耗材及税费缓冲 0.8万。修改总额后，以输入值为准。</p>
            </div>
          </aside>
        </div>

        <aside className={`results-panel ${results.net <= 0 ? "is-loss" : ""}`}>
          <div className="results-head">
            <span>LIVE RESULT</span>
            <i><b/>实时计算</i>
          </div>
          <p className="result-label">预计静态回本周期</p>
          <div className="payback">{formatMonths(results.payback)}</div>
          <p className="payback-note">按成熟月稳定经营、暂不计融资利息及所得税后分红计算</p>

          <div className="hero-metric">
            <span>月经营现金流</span>
            <strong>{results.net >= 0 ? "+" : "−"}{money.format(Math.abs(results.net)).replace("CN¥", "¥")}</strong>
            <small>经营利润率 {number.format(results.margin)}%</small>
          </div>

          <div className="metric-grid">
            <div><span>年经营现金流</span><strong>{formatWan(results.annualNet)}</strong></div>
            <div><span>月盈亏平衡收入</span><strong>{formatWan(results.totalCosts)}</strong></div>
            <div><span>36个月后累计现金</span><strong className={results.cashAfter36Months < 0 ? "negative" : ""}>{formatWan(results.cashAfter36Months)}</strong></div>
            <div><span>收入安全边际</span><strong>{number.format(results.margin)}%</strong></div>
          </div>

          <div className="income-bar-wrap">
            <div className="bar-label"><span>成本占成熟收入</span><b>{number.format(revenue > 0 ? results.totalCosts / revenue * 100 : 0)}%</b></div>
            <div className="income-bar"><span style={{ width: `${costShare}%` }}/></div>
            <div className="bar-scale"><span>月成本 {formatWan(results.totalCosts)}</span><span>收入 {formatWan(revenue)}</span></div>
          </div>

          {results.net <= 0 && (
            <div className="warning">当前收入不足以覆盖月成本；至少还需增加 {formatWan(Math.abs(results.net))}/月，才达到经营盈亏平衡。</div>
          )}
        </aside>
      </section>

      <section className="scenario-section">
        <div className="section-title scenario-title">
          <div><span>02</span><h2>收入敏感性测试</h2></div>
          <p>房租与其他成本不变，仅调整成熟收入</p>
        </div>
        <div className="scenario-table">
          <div className="scenario-row scenario-header"><span>情景</span><span>月收入</span><span>月现金流</span><span>回本周期</span></div>
          {scenarios.map((scenario) => (
            <div className={`scenario-row ${scenario.factor === 1 ? "active" : ""}`} key={scenario.label}>
              <span><i className={`dot dot-${scenario.label}`}/><b>{scenario.label}</b><small>{scenario.factor === 1 ? "基准输入" : `收入 ${scenario.factor < 1 ? "−" : "+"}20%`}</small></span>
              <span>{formatWan(scenario.revenue)}</span>
              <span className={scenario.net < 0 ? "negative" : "positive"}>{scenario.net >= 0 ? "+" : ""}{formatWan(scenario.net)}</span>
              <span>{formatMonths(scenario.payback)}</span>
            </div>
          ))}
        </div>
      </section>

      <footer>
        <p>本工具用于项目初筛与房源比较，不替代税务、财务及法律意见。实际回本受爬坡期、淡旺季、预收会员款与资本开支变化影响。</p>
        <span>COURT2 FINANCIAL MODEL · 2026</span>
      </footer>
    </main>
  );
}
