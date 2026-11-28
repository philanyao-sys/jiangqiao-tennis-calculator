"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  PRESETS,
  DEFAULTS,
  SENSITIVITY_COURSE_PRICES,
  SENSITIVITY_DAILY_HOURS,
  type Language,
  type ModelInputs,
  type ComputedModel,
  buildSummaryCsv,
  buildSensitivityMatrix,
  clampInput,
  computeModel,
  countModifiedFields,
  decodeStateFromSearch,
  detectActivePreset,
  encodeStateToSearch,
  formatInt,
  formatNum,
  months,
  monthsShort,
  wan,
  yuan,
} from "./model";

const STORAGE_KEY = "jq_tennis_calc_v3";

type DetailTab = "ramp" | "yearly" | "reserve";

function useNumericDraft(
  value: number,
  onChange: (value: number) => void,
  min = 0,
  max?: number,
) {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState(String(value));

  const onFocus = () => {
    setDraft(String(value));
    setFocused(true);
  };

  const onInputChange = (raw: string) => {
    setDraft(raw);
    if (raw.trim() === "" || raw === "-" || raw === ".") return;
    const parsed = Number(raw);
    if (Number.isFinite(parsed)) {
      onChange(Math.max(min, Math.min(max ?? Infinity, parsed)));
    }
  };

  const onBlur = () => {
    setFocused(false);
    const parsed = Number(draft);
    if (draft.trim() === "" || !Number.isFinite(parsed)) {
      onChange(min);
      setDraft(String(min));
      return;
    }
    const clamped = Math.max(min, Math.min(max ?? Infinity, parsed));
    onChange(clamped);
    setDraft(String(clamped));
  };

  return {
    displayValue: focused ? draft : String(value),
    onFocus,
    onInputChange,
    onBlur,
  };
}

function NumericField({
  label,
  hint,
  suffix,
  value,
  onChange,
  step = 1,
  min = 0,
  max,
}: {
  label: string;
  hint: string;
  suffix: string;
  value: number;
  onChange: (value: number) => void;
  step?: number;
  min?: number;
  max?: number;
}) {
  const { displayValue, onFocus, onInputChange, onBlur } = useNumericDraft(value, onChange, min, max);

  return (
    <label className="input-card">
      <span>{label}</span>
      <div>
        <input
          aria-label={label}
          max={max}
          min={min}
          onBlur={onBlur}
          onChange={(e) => onInputChange(e.target.value)}
          onFocus={onFocus}
          step={step}
          type="number"
          value={displayValue}
        />
        <b>{suffix}</b>
      </div>
      <small>{hint}</small>
    </label>
  );
}

function PriceField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  const { displayValue, onFocus, onInputChange, onBlur } = useNumericDraft(value, onChange, 0);

  return (
    <label className="price-field">
      <span>{label}</span>
      <div>
        <span className="currency-prefix">¥</span>
        <input
          aria-label={label}
          min="0"
          onBlur={onBlur}
          onChange={(e) => onInputChange(e.target.value)}
          onFocus={onFocus}
          step="10"
          type="number"
          value={displayValue}
        />
        <small>/h</small>
      </div>
    </label>
  );
}

function CumulativeCashChart({
  model,
  lang,
  initialInvestment,
  maintenanceStartYear,
}: {
  model: ComputedModel;
  lang: Language;
  initialInvestment: number;
  maintenanceStartYear: number;
}) {
  const t = (zh: string, en: string) => (lang === "zh" ? zh : en);
  const defaultFocusMonth =
    Number.isFinite(model.practicalPayback) && model.practicalPayback <= 72
      ? Math.max(1, Math.min(72, Math.round(model.practicalPayback)))
      : 36;
  const [customMonth, setCustomMonth] = useState<number | null>(null);
  const selectedMonth = customMonth ?? defaultFocusMonth;

  const width = 820;
  const height = 290;
  const padLeft = 72;
  const padRight = 24;
  const padTop = 26;
  const padBottom = 38;
  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;

  const series = useMemo(
    () => [
      {
        month: 0,
        factor: 0,
        revenue: 0,
        coachCost: 0,
        rent: 0,
        operatingOverhead: 0,
        maintenanceMonthly: 0,
        paymentFee: 0,
        coachBonus: 0,
        netCash: -initialInvestment,
        cumulativeCash: -initialInvestment,
        operatingCumulativeCash: 0,
      },
      ...model.timeline,
    ],
    [initialInvestment, model.timeline],
  );

  const values = series.map((p) => p.cumulativeCash);
  const rawMin = Math.min(0, ...values);
  const rawMax = Math.max(0, ...values);
  const span = Math.max(1_000_000, rawMax - rawMin);
  const minVal = rawMin - span * 0.08;
  const maxVal = rawMax + span * 0.1;

  const xForMonth = (m: number) => padLeft + (m / 72) * plotWidth;
  const yForValue = (v: number) => padTop + ((maxVal - v) / (maxVal - minVal)) * plotHeight;
  const zeroY = yForValue(0);

  const linePath = series
    .map((p, idx) => `${idx === 0 ? "M" : "L"}${xForMonth(p.month).toFixed(1)},${yForValue(p.cumulativeCash).toFixed(1)}`)
    .join(" ");

  const areaPath = `${linePath} L${xForMonth(72).toFixed(1)},${zeroY.toFixed(1)} L${xForMonth(0).toFixed(1)},${zeroY.toFixed(1)} Z`;

  const zeroRatio = Math.max(0, Math.min(1, (zeroY - padTop) / plotHeight));
  const rampEndX = xForMonth(6);
  const maintMonth = model.maintenanceStartMonth;
  const showMaintLine = maintMonth >= 1 && maintMonth <= 72;
  const maintX = xForMonth(maintMonth);
  const hasPayback = Number.isFinite(model.practicalPayback) && model.practicalPayback <= 72;
  const paybackX = hasPayback ? xForMonth(model.practicalPayback) : 0;

  const yTicks = [minVal, minVal / 2, 0, maxVal / 2, maxVal].filter((v, idx, arr) =>
    idx === 0 ? true : Math.abs(v - arr[idx - 1]) > span * 0.12,
  );

  const inspected = series[Math.max(0, Math.min(72, selectedMonth))] ?? series[36];
  const inspectedX = xForMonth(inspected.month);
  const inspectedY = yForValue(inspected.cumulativeCash);

  return (
    <div className="chart-card">
      <div className="chart-header">
        <div>
          <h3>{t("72个月（6年）累计现金流走势", "72-Month (6-Year) Cumulative Cash Flow")}</h3>
          <p>
            {t(
              "含第1–6个月爬坡期；点击或拖动下方月份即可查看任意月份现金明细",
              "Includes months 1–6 ramp-up; hover or scrub any month to inspect figures",
            )}
          </p>
        </div>
        <div className="chart-legend">
          <span>
            <i className="swatch-ramp" /> {t("6个月爬坡期", "6m ramp")}
          </span>
          <span>
            <i className="swatch-zero" /> {t("回本零线 (¥0)", "Break-even (¥0)")}
          </span>
          {showMaintLine && (
            <span>
              <i className="swatch-maint" /> {t(`第${maintenanceStartYear}年维护启动`, `Year ${maintenanceStartYear} maint.`)}
            </span>
          )}
        </div>
      </div>

      <div className="chart-readout">
        <div>
          <span>{t("查看月份", "Month")}</span>
          <strong>{inspected.month === 0 ? t("第0月（期初投入）", "Month 0 (Capex)") : t(`第${inspected.month}个月`, `Month ${inspected.month}`)}</strong>
        </div>
        <div>
          <span>{t("当月产能系数", "Ramp Factor")}</span>
          <strong>{inspected.month === 0 ? "0%" : `${Math.round(inspected.factor * 100)}%`}</strong>
        </div>
        <div>
          <span>{t("当月总收入", "Monthly Revenue")}</span>
          <strong>{inspected.month === 0 ? "¥0" : yuan(inspected.revenue)}</strong>
        </div>
        <div>
          <span>{t("当月净现金流", "Monthly Net Cash")}</span>
          <strong className={inspected.netCash < 0 ? "negative-text" : "positive-text"}>
            {inspected.netCash >= 0 ? `+${yuan(inspected.netCash)}` : yuan(inspected.netCash)}
          </strong>
        </div>
        <div>
          <span>{t("期末累计现金", "Cumulative Cash")}</span>
          <strong className={inspected.cumulativeCash < 0 ? "negative-text" : "positive-text"}>
            {inspected.cumulativeCash >= 0 ? `+${wan(inspected.cumulativeCash, lang)}` : wan(inspected.cumulativeCash, lang)}
          </strong>
        </div>
      </div>

      <div className="chart-svg-wrap">
        <svg aria-label={t("72个月累计现金流折线图", "72-month cumulative cash flow chart")} className="cash-svg" viewBox={`0 0 ${width} ${height}`}>
          <defs>
            <linearGradient gradientUnits="userSpaceOnUse" id="cumCashFill" x1="0" x2="0" y1={padTop} y2={padTop + plotHeight}>
              <stop offset="0%" stopColor="#83b91c" stopOpacity="0.32" />
              <stop offset={`${(zeroRatio * 100).toFixed(2)}%`} stopColor="#b9ef28" stopOpacity="0.14" />
              <stop offset={`${(zeroRatio * 100).toFixed(2)}%`} stopColor="#ff6b3d" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#ff6b3d" stopOpacity="0.28" />
            </linearGradient>
          </defs>

          {/* 6-month ramp shading */}
          <rect fill="rgba(23, 59, 37, 0.05)" height={plotHeight} width={rampEndX - padLeft} x={padLeft} y={padTop} />
          <text fill="#5c6b5f" fontSize="10" fontWeight="700" x={padLeft + 6} y={padTop + 14}>
            {t("爬坡期", "Ramp")}
          </text>

          {/* Horizontal Y grid lines */}
          {yTicks.map((tick, idx) => {
            const y = yForValue(tick);
            const isZero = Math.abs(tick) < 1;
            return (
              <g key={idx}>
                <line
                  stroke={isZero ? "#173b25" : "#e1e0d8"}
                  strokeDasharray={isZero ? "4 3" : undefined}
                  strokeWidth={isZero ? 1.5 : 1}
                  x1={padLeft}
                  x2={width - padRight}
                  y1={y}
                  y2={y}
                />
                <text
                  dominantBaseline="middle"
                  fill={isZero ? "#173b25" : "#707770"}
                  fontSize="10.5"
                  fontWeight={isZero ? "800" : "600"}
                  textAnchor="end"
                  x={padLeft - 8}
                  y={y}
                >
                  {Math.abs(tick) < 1 ? "¥0" : `${formatNum(tick / 10_000)}万`}
                </text>
              </g>
            );
          })}

          {/* Year ticks on X axis */}
          {[0, 12, 24, 36, 48, 60, 72].map((m) => {
            const x = xForMonth(m);
            return (
              <g key={m}>
                <line stroke="#ecebe4" strokeWidth="1" x1={x} x2={x} y1={padTop} y2={padTop + plotHeight} />
                <text fill="#687069" fontSize="10.5" fontWeight="700" textAnchor="middle" x={x} y={height - 14}>
                  {m === 0 ? "0" : `${m}m`}
                </text>
              </g>
            );
          })}

          {/* Maintenance start marker */}
          {showMaintLine && (
            <g>
              <line
                stroke="#d97706"
                strokeDasharray="4 4"
                strokeWidth="1.4"
                x1={maintX}
                x2={maintX}
                y1={padTop}
                y2={padTop + plotHeight}
              />
              <text
                fill="#b45309"
                fontSize="10"
                fontWeight="700"
                textAnchor={maintX > width - 140 ? "end" : "start"}
                x={maintX > width - 140 ? maintX - 6 : maintX + 6}
                y={padTop + 14}
              >
                {t(`维护费(${maintMonth}m)`, `Maint.(${maintMonth}m)`)}
              </text>
            </g>
          )}

          {/* Area & Line */}
          <path d={areaPath} fill="url(#cumCashFill)" />
          <path d={linePath} fill="none" stroke="#173b25" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.6" />

          {/* Break-even point */}
          {hasPayback && (
            <g>
              <circle cx={paybackX} cy={zeroY} fill="#b9ef28" r="5.5" stroke="#173b25" strokeWidth="2" />
              <rect
                fill="#173b25"
                height="20"
                rx="4"
                width="82"
                x={Math.min(width - padRight - 84, Math.max(padLeft, paybackX - 41))}
                y={Math.max(padTop + 2, zeroY - 28)}
              />
              <text
                fill="#b9ef28"
                fontSize="10"
                fontWeight="800"
                textAnchor="middle"
                x={Math.min(width - padRight - 43, Math.max(padLeft + 41, paybackX))}
                y={Math.max(padTop + 15, zeroY - 15)}
              >
                {monthsShort(model.practicalPayback, lang)}
              </text>
            </g>
          )}

          {/* Inspected month marker */}
          <line
            stroke="rgba(23,59,37,0.35)"
            strokeDasharray="3 3"
            strokeWidth="1.2"
            x1={inspectedX}
            x2={inspectedX}
            y1={padTop}
            y2={padTop + plotHeight}
          />
          <circle cx={inspectedX} cy={inspectedY} fill="#fffefa" r="5" stroke="#173b25" strokeWidth="2.4" />

          {/* Hover/click hit columns */}
          {series.map((p) => {
            const colWidth = plotWidth / 72;
            const x = xForMonth(p.month) - colWidth / 2;
            return (
              <rect
                fill="transparent"
                height={plotHeight}
                key={p.month}
                onClick={() => setCustomMonth(p.month)}
                onMouseEnter={() => setCustomMonth(p.month)}
                style={{ cursor: "pointer" }}
                width={colWidth}
                x={x}
                y={padTop}
              />
            );
          })}
        </svg>
      </div>

      <div className="chart-scrubber">
        <label>
          <span>{t("拖动查看月份：", "Scrub month:")}</span>
          <input
            aria-label={t("查看指定月份累计现金流", "Inspect cumulative cash at month")}
            max={72}
            min={0}
            onChange={(e) => setCustomMonth(Number(e.target.value))}
            step={1}
            type="range"
            value={selectedMonth}
          />
          <b>{selectedMonth === 0 ? "0m" : `${selectedMonth}m`}</b>
        </label>
      </div>
    </div>
  );
}

export default function Calculator() {
  const [lang, setLang] = useState<Language>("zh");
  const [inputs, setInputs] = useState<ModelInputs>({ ...DEFAULTS });
  const [deductCoaching, setDeductCoaching] = useState(true);
  const [detailTab, setDetailTab] = useState<DetailTab>("ramp");
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied">("idle");
  const hydratedRef = useRef(false);

  const t = (zh: string, en: string) => (lang === "zh" ? zh : en);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const fromUrl = decodeStateFromSearch(window.location.search);
        if (fromUrl.hasOverrides) {
          setInputs(fromUrl.inputs);
          setDeductCoaching(fromUrl.deductCoaching);
          if (fromUrl.lang) setLang(fromUrl.lang);
        } else {
          const saved = window.localStorage.getItem(STORAGE_KEY);
          if (saved) {
            const parsed = JSON.parse(saved) as {
              inputs?: Partial<ModelInputs>;
              deductCoaching?: boolean;
              lang?: Language;
            };
            if (parsed.inputs) {
              const restored: ModelInputs = { ...DEFAULTS };
              for (const key of Object.keys(DEFAULTS) as (keyof ModelInputs)[]) {
                const val = parsed.inputs[key];
                if (typeof val === "number" && Number.isFinite(val)) {
                  restored[key] = clampInput(key, val);
                }
              }
              setInputs(restored);
            }
            if (typeof parsed.deductCoaching === "boolean") {
              setDeductCoaching(parsed.deductCoaching);
            }
            if (parsed.lang === "zh" || parsed.lang === "en") {
              setLang(parsed.lang);
            }
          }
        }
      } catch {
        // Ignore storage/URL parsing errors and keep defaults.
      } finally {
        hydratedRef.current = true;
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ inputs, deductCoaching, lang }),
      );
    } catch {
      // Ignore quota/private-mode storage errors.
    }
  }, [inputs, deductCoaching, lang]);

  const update = (key: keyof ModelInputs, value: number) =>
    setInputs((current) => ({ ...current, [key]: clampInput(key, value) }));

  const active = useMemo(() => computeModel(inputs, deductCoaching), [inputs, deductCoaching]);
  const activePreset = useMemo(() => detectActivePreset(inputs, deductCoaching), [inputs, deductCoaching]);
  const modifiedCount = useMemo(() => countModifiedFields(inputs, deductCoaching), [inputs, deductCoaching]);

  const presetSummaries = useMemo(
    () =>
      PRESETS.map((preset) => {
        const presetInputs = { ...DEFAULTS, ...preset.overrides };
        return {
          preset,
          model: computeModel(presetInputs, true),
        };
      }),
    [],
  );

  const sensitivityMatrix = useMemo(
    () => buildSensitivityMatrix(inputs, deductCoaching),
    [inputs, deductCoaching],
  );

  const applyPreset = (overrides: Partial<ModelInputs>) => {
    setInputs({ ...DEFAULTS, ...overrides });
    setDeductCoaching(true);
  };

  const reset = () => {
    setInputs({ ...DEFAULTS });
    setDeductCoaching(true);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      if (window.location.search) {
        window.history.replaceState(null, "", window.location.pathname + window.location.hash);
      }
    } catch {
      // Ignore environment errors.
    }
  };

  const handleCopyShareLink = async () => {
    try {
      const search = encodeStateToSearch(inputs, deductCoaching, lang);
      const url = `${window.location.origin}${window.location.pathname}${search}`;
      window.history.replaceState(null, "", `${window.location.pathname}${search}`);
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const el = document.createElement("textarea");
        el.value = url;
        el.style.position = "fixed";
        el.style.opacity = "0";
        document.body.appendChild(el);
        el.select();
        document.execCommand("copy");
        document.body.removeChild(el);
      }
      setCopyStatus("copied");
      window.setTimeout(() => setCopyStatus("idle"), 2600);
    } catch {
      setCopyStatus("idle");
    }
  };

  const handleExportCsv = () => {
    const csv = buildSummaryCsv(inputs, active, lang);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `jiangqiao-tennis-model-${lang}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  const revTotal = Math.max(1, active.revenue);
  const courseRevPct = (active.courseRevenue / revTotal) * 100;
  const rentalRevPct = (active.rentalRevenue / revTotal) * 100;

  const rentSharePct = Math.min(100, (active.monthlyRent / revTotal) * 100);
  const coachSharePct = Math.min(100, (active.coachCost / revTotal) * 100);
  const opsFeeBonusSharePct = Math.min(
    100,
    ((active.operatingOverhead + active.paymentFee + active.coachBonus) / revTotal) * 100,
  );
  const netSharePct = Math.max(0, 100 - rentSharePct - coachSharePct - opsFeeBonusSharePct);

  const investTotal = Math.max(1, active.initialInvestment);
  const courtCapexPct = (active.courtConstruction / investTotal) * 100;
  const publicCapexPct = (inputs.publicAreaBuild / investTotal) * 100;
  const rentCapexPct = (active.rentCash / investTotal) * 100;
  const reserveCapexPct = (active.nonConstructionStartup / investTotal) * 100;

  const maxForeignCoaches = Math.max(1, active.tennisCourtCount);

  return (
    <main lang={lang === "zh" ? "zh-CN" : "en"}>
      <header className="topbar">
        <a className="brand" href="#top">
          <span className="brand-mark" />
          <span>
            JIANGQIAO <em>COURTS</em>
          </span>
        </a>
        <div className="topbar-actions">
          <div className="language-toggle">
            <button
              className={lang === "zh" ? "active" : ""}
              onClick={() => setLang("zh")}
              type="button"
            >
              中文
            </button>
            <button
              className={lang === "en" ? "active" : ""}
              onClick={() => setLang("en")}
              type="button"
            >
              English
            </button>
          </div>
          <button
            className={`action-button ${copyStatus === "copied" ? "copied" : ""}`}
            onClick={handleCopyShareLink}
            type="button"
          >
            {copyStatus === "copied"
              ? t("✓ 已复制分享链接", "✓ Link copied")
              : t("复制分享链接", "Share link")}
          </button>
          <button className="action-button" onClick={handleExportCsv} type="button">
            {t("导出 CSV", "Export CSV")}
          </button>
          <button className="action-button" onClick={handlePrint} type="button">
            {t("打印 / PDF", "Print / PDF")}
          </button>
          <button className="reset-button" onClick={reset} type="button">
            ↻ {t("恢复默认", "Reset")}
          </button>
        </div>
      </header>

      <div className="sticky-kpi" aria-label={t("实时关键指标栏", "Live KPI summary bar")}>
        <div className="sticky-kpi-inner">
          <div className="sticky-kpi-metrics">
            <span>
              <small>{t("预计实际回本", "Practical payback")}</small>
              <b>{monthsShort(active.practicalPayback, lang)}</b>
            </span>
            <span>
              <small>{t("前5年月现金流", "Y1–5 monthly cash")}</small>
              <b className={active.net < 0 ? "negative-inline" : ""}>{yuan(active.net)}</b>
            </span>
            <span>
              <small>{t("总启动资金", "Start-up capital")}</small>
              <b>{wan(active.initialInvestment, lang)}</b>
            </span>
            <span>
              <small>{t("成熟月总收入", "Mature revenue")}</small>
              <b>{yuan(active.revenue)}</b>
            </span>
          </div>
          <div className="sticky-kpi-status">
            {modifiedCount > 0 ? (
              <>
                <span className="modified-badge">
                  {t(`已自定义 ${modifiedCount} 项`, `${modifiedCount} custom edits`)}
                </span>
                <button className="mini-reset" onClick={reset} type="button">
                  {t("一键恢复", "Reset")}
                </button>
              </>
            ) : (
              <span className="baseline-badge">{t("当前为已确认默认口径", "Confirmed baseline")}</span>
            )}
          </div>
        </div>
      </div>

      <section className="hero" id="top">
        <div className="eyebrow">
          <span /> {t("上海江桥 · 实盘全局基准方案", "JIANGQIAO, SHANGHAI · CONFIRMED GLOBAL PLAN")}
        </div>
        <h1>
          {t(
            `${formatNum(inputs.landMu)}亩·${active.tennisCourtCount}网球＋${active.pickleballCourts}匹克，`,
            `${formatNum(inputs.landMu)} mu · ${active.tennisCourtCount} tennis + ${active.pickleballCourts} pickleball,`,
          )}
          <br />
          <em>{t("实盘定价与预算已同步。", "confirmed tariff & budget synced.")}</em>
        </h1>
        <p>
          {t(
            `${active.halfCourts}片电动推拉棚半室内＋${active.outdoorCourts}片室外中央网球场＋${active.pickleballCourts}片匹克球场的可交互全局测算模型。散客订场按 120/230 元时段价，工区总预算 60 万，灯光按 ${active.courtCount * inputs.lampsPerCourt} 盏×${inputs.lampPowerWatts}W 负荷拆分；维护费第${inputs.maintenanceStartYear}年起启用。支持情景对比、72个月现金曲线、敏感度矩阵及参数链接分享。`,
            `Interactive global financial model for ${active.halfCourts} retractable-roof semi-indoor tennis courts, ${active.outdoorCourts} central outdoor court, and ${active.pickleballCourts} pickleball court. Synced with RMB 120/230 time-band pricing, RMB 600k work-zone budget, and ${active.courtCount * inputs.lampsPerCourt}×${inputs.lampPowerWatts}W LED load; maintenance begins in year ${inputs.maintenanceStartYear}.`,
          )}
        </p>
        <div className="hero-facts">
          <span>
            <b>
              {formatNum(inputs.landMu)} {t("亩", "mu")}
            </b>
            {t("实际用地", "actual site")}
          </span>
          <span>
            <b>
              {active.courtCount} {t("片", "courts")}
            </b>
            {t(
              `${active.halfCourts}半室内＋${active.outdoorCourts}中央＋${active.pickleballCourts}匹克`,
              `${active.halfCourts} semi + ${active.outdoorCourts} central + ${active.pickleballCourts} PB`,
            )}
          </span>
          <span>
            <b>{yuan(active.annualRent)}</b>
            {t("年租金", "annual rent")}
          </span>
          <span>
            <b>{yuan(active.construction)}</b>
            {t("总建造投入", "total construction")}
          </span>
        </div>
      </section>

      <section className="scenario-picker">
        <div className="section-heading">
          <div>
            <span>01</span>
            <h2>{t("情景测算与快速调参", "Scenario presets & quick levers")}</h2>
          </div>
          <p>{t("一键切换情景或拖动核心经营杠杆", "Switch scenarios or adjust core operating levers")}</p>
        </div>

        <div className="preset-grid">
          {presetSummaries.map(({ preset, model }) => {
            const isActive = activePreset === preset.id;
            return (
              <button
                className={`preset-card ${isActive ? "active" : ""}`}
                key={preset.id}
                onClick={() => applyPreset(preset.overrides)}
                type="button"
              >
                <div className="preset-top">
                  <span>{preset.badge}</span>
                  {preset.id === "confirmed" && (
                    <span className="court-mini-icons" aria-hidden="true">
                      {Array.from({ length: model.halfCourts }).map((_, i) => (
                        <i className="semi" key={`s${i}`} />
                      ))}
                      {Array.from({ length: model.outdoorCourts }).map((_, i) => (
                        <i className="outdoor" key={`o${i}`} />
                      ))}
                    </span>
                  )}
                </div>
                <h3>{t(preset.nameZh, preset.nameEn)}</h3>
                <p>{t(preset.descZh, preset.descEn)}</p>
                <dl>
                  <div>
                    <dt>{t("总启动资金", "Start-up")}</dt>
                    <dd>{wan(model.initialInvestment, lang)}</dd>
                  </div>
                  <div>
                    <dt>{t("前5年月现金流", "Y1–5 cash/mo")}</dt>
                    <dd>{yuan(model.net)}</dd>
                  </div>
                </dl>
                <strong>
                  {t("预计实际回本", "Practical payback")} · {monthsShort(model.practicalPayback, lang)}
                </strong>
              </button>
            );
          })}
        </div>

        <div className="quick-levers">
          <div className="quick-levers-head">
            <strong>{t("核心杠杆快速调参", "Core Sensitivity Sliders")}</strong>
            <span>{t("拖动滑块实时重算回本周期与现金流", "Drag sliders for instant payback & cash updates")}</span>
          </div>
          <div className="slider-grid">
            <label className="slider-card">
              <div>
                <span>{t("平均课程实收", "Avg. coaching fee")}</span>
                <b>{yuan(inputs.courseRevenuePerHour)}/h</b>
              </div>
              <input
                aria-label={t("滑动调整平均课程实收", "Slider: average coaching fee")}
                max={800}
                min={300}
                onChange={(e) => update("courseRevenuePerHour", Number(e.target.value))}
                step={10}
                type="range"
                value={Math.min(800, Math.max(300, inputs.courseRevenuePerHour))}
              />
              <small>¥300 — ¥800/h</small>
            </label>

            <label className="slider-card">
              <div>
                <span>{t("每片日均占用", "Daily court hours")}</span>
                <b>{formatNum(inputs.rentalHoursPerCourtDay)}h/{t("片·天", "court·day")}</b>
              </div>
              <input
                aria-label={t("滑动调整每片日均占用时长", "Slider: daily hours per court")}
                max={10}
                min={3}
                onChange={(e) => update("rentalHoursPerCourtDay", Number(e.target.value))}
                step={0.5}
                type="range"
                value={Math.min(10, Math.max(3, inputs.rentalHoursPerCourtDay))}
              />
              <small>3h — 10h</small>
            </label>

            <label className="slider-card">
              <div>
                <span>{t("外教团队人数", "Foreign coaches")}</span>
                <b>
                  {active.foreignCoachCount} {t("外教", "F")} + {active.chineseCoachCount} {t("中教", "C")}
                </b>
              </div>
              <input
                aria-label={t("滑动调整外教人数", "Slider: foreign coaches")}
                max={maxForeignCoaches}
                min={0}
                onChange={(e) => update("foreignCoachCount", Number(e.target.value))}
                step={1}
                type="range"
                value={Math.min(maxForeignCoaches, Math.max(0, active.foreignCoachCount))}
              />
              <small>0 — {maxForeignCoaches} {t("名外教", "foreign")}</small>
            </label>

            <label className="slider-card">
              <div>
                <span>{t("运营资金储备", "Operating reserve")}</span>
                <b>{wan(inputs.operatingReserve, lang)}</b>
              </div>
              <input
                aria-label={t("滑动调整运营资金储备", "Slider: operating reserve")}
                max={2_000_000}
                min={0}
                onChange={(e) => update("operatingReserve", Number(e.target.value))}
                step={50_000}
                type="range"
                value={Math.min(2_000_000, Math.max(0, inputs.operatingReserve))}
              />
              <small>{t("0 — 200万元", "RMB 0 — 2M")}</small>
            </label>
          </div>
        </div>
      </section>

      <section className="results-workspace">
        <div className="result-hero">
          <div className="result-head">
            <span>
              {t(
                `${formatNum(inputs.landMu)}亩·${active.courtCount}片 (${active.halfCourts}半室内+${active.outdoorCourts}中央+${active.pickleballCourts}匹克)`,
                `${formatNum(inputs.landMu)} mu · ${active.courtCount} courts (${active.halfCourts} semi + ${active.outdoorCourts} central + ${active.pickleballCourts} PB)`,
              )}
            </span>
            <i>
              <b />
              {t("实时计算", "LIVE MODEL")}
            </i>
          </div>
          <p>{t("预计实际回本周期 · 含6个月爬坡", "Estimated practical payback · six-month ramp included")}</p>
          <h2>{months(active.practicalPayback, lang)}</h2>
          <div className="primary-metric">
            <span>{t("前5年成熟月经营现金流", "Mature monthly cash flow, years 1–5")}</span>
            <strong>
              {active.net >= 0 ? "+" : "−"}
              {yuan(Math.abs(active.net))}
            </strong>
            <small>
              {t("经营利润率", "Operating margin")} {formatNum(active.margin)}% ·{" "}
              {t("年化现金回报", "Annualized cash yield")} {formatNum(active.annualizedCashYield)}%
            </small>
          </div>
          <div className="result-grid">
            <div>
              <span>{t("总启动资金", "Total start-up")}</span>
              <b>{wan(active.initialInvestment, lang)}</b>
            </div>
            <div>
              <span>{t("成熟月收入", "Mature revenue")}</span>
              <b>{yuan(active.revenue)}</b>
            </div>
            <div>
              <span>{t("成熟期静态回本", "Static payback")}</span>
              <b>{months(active.staticPayback, lang)}</b>
            </div>
            <div>
              <span>{t("月保本营收线", "Monthly break-even")}</span>
              <b>
                {Number.isFinite(active.breakEvenMonthlyRevenue)
                  ? `${yuan(active.breakEvenMonthlyRevenue)} (${formatNum(active.breakEvenSharePct)}%)`
                  : "—"}
              </b>
            </div>
            <div>
              <span>
                {t(`第${inputs.maintenanceStartYear}年起月现金流`, `Cash/mo from year ${inputs.maintenanceStartYear}`)}
              </span>
              <b className={active.futureNet < 0 ? "negative" : ""}>{yuan(active.futureNet)}</b>
            </div>
            <div>
              <span>{t("36m / 60m 累计现金", "Cash at 36m / 60m")}</span>
              <b className={active.cashAt60 < 0 ? "negative" : ""}>
                {wan(active.cashAt36, lang)} / {wan(active.cashAt60, lang)}
              </b>
            </div>
          </div>
        </div>

        <div className="cash-waterfall">
          <div className="section-heading light">
            <div>
              <span>02</span>
              <h2>{t("前5年成熟月现金流拆解", "Mature monthly cash flow")}</h2>
            </div>
          </div>
          <div className="waterfall-row positive">
            <span>{t("课程收入", "Coaching revenue")}</span>
            <b>+{yuan(active.courseRevenue)}</b>
            <small>
              {formatNum(active.coachingHours)}h × {yuan(inputs.courseRevenuePerHour)}
            </small>
          </div>
          <div className="waterfall-row positive">
            <span>{t("订场收入", "Court rental revenue")}</span>
            <b>+{yuan(active.rentalRevenue)}</b>
            <small>{t("按场型与时段价格", "By court type and time band")}</small>
          </div>
          <div className="waterfall-row">
            <span>{t("土地月租", "Monthly land rent")}</span>
            <b>−{yuan(active.monthlyRent)}</b>
            <small>
              {formatNum(inputs.landMu)} {t("亩", "mu")} · {yuan(inputs.rentPerMuYear)}/{t("亩·年", "mu·yr")}
            </small>
          </div>
          <div className="waterfall-row">
            <span>{t("教练课时成本", "Coach session pay")}</span>
            <b>−{yuan(active.coachCost)}</b>
            <small>
              {active.foreignCoachCount} {t("外教", "foreign")} + {active.chineseCoachCount} {t("中教", "Chinese")}
            </small>
          </div>
          <div className="waterfall-row">
            <span>{t("其他运营成本", "Other operating costs")}</span>
            <b>−{yuan(active.operatingOverhead)}</b>
            <small>{t("人员、器材、推广、电费", "Staff, equipment, marketing, electricity")}</small>
          </div>
          <div className="waterfall-row">
            <span>{t("收款手续费", "Payment fee")}</span>
            <b>−{yuan(active.paymentFee)}</b>
            <small>{formatNum(inputs.paymentFeeRate)}%</small>
          </div>
          <div className="waterfall-row">
            <span>{t("经营结余奖", "Operating surplus bonus")}</span>
            <b>−{yuan(active.coachBonus)}</b>
            <small>
              {t(`${wan(inputs.surplusFloor, lang)}起算，5%/7%/10%`, `5%/7%/10% above ${wan(inputs.surplusFloor, lang)}`)}
            </small>
          </div>
          <div className="waterfall-total">
            <span>{t("月净现金流", "Monthly net cash")}</span>
            <strong>{yuan(active.net)}</strong>
          </div>

          <div className="mix-bars">
            <div className="mix-group">
              <div className="mix-title">
                <span>{t("收入结构", "Revenue mix")}</span>
                <small>
                  {t("课程", "Coaching")} {formatNum(courseRevPct)}% · {t("订场", "Rental")} {formatNum(rentalRevPct)}%
                </small>
              </div>
              <div className="stacked-bar">
                <i className="seg-course" style={{ width: `${courseRevPct}%` }} />
                <i className="seg-rental" style={{ width: `${rentalRevPct}%` }} />
              </div>
            </div>
            <div className="mix-group">
              <div className="mix-title">
                <span>{t("营收去向占比", "Revenue allocation")}</span>
                <small>
                  {t("房租", "Rent")} {formatNum(rentSharePct)}% · {t("教练", "Coach")} {formatNum(coachSharePct)}% ·{" "}
                  {t("运营", "Ops")} {formatNum(opsFeeBonusSharePct)}% · {t("净留存", "Net")} {formatNum(netSharePct)}%
                </small>
              </div>
              <div className="stacked-bar">
                <i className="seg-rent" style={{ width: `${rentSharePct}%` }} />
                <i className="seg-coach" style={{ width: `${coachSharePct}%` }} />
                <i className="seg-ops" style={{ width: `${opsFeeBonusSharePct}%` }} />
                <i className="seg-net" style={{ width: `${netSharePct}%` }} />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="timeline-section">
        <div className="section-heading">
          <div>
            <span>03</span>
            <h2>{t("72个月现金流路径与阶段明细", "72-month cash trajectory & breakdown")}</h2>
          </div>
          <p>{t("爬坡期、6年汇总与运营储备安全垫", "Ramp-up months, 6-year P&L, and reserve runway")}</p>
        </div>

        <CumulativeCashChart
          initialInvestment={active.initialInvestment}
          lang={lang}
          maintenanceStartYear={inputs.maintenanceStartYear}
          model={active}
        />

        <div className="detail-drawer">
          <div className="tabs-bar" role="tablist">
            <button
              aria-selected={detailTab === "ramp"}
              className={detailTab === "ramp" ? "active" : ""}
              onClick={() => setDetailTab("ramp")}
              role="tab"
              type="button"
            >
              {t("6个月爬坡明细", "6-Month Ramp-Up")}
            </button>
            <button
              aria-selected={detailTab === "yearly"}
              className={detailTab === "yearly" ? "active" : ""}
              onClick={() => setDetailTab("yearly")}
              role="tab"
              type="button"
            >
              {t("6年年度财务汇总", "6-Year Annual Summary")}
            </button>
            <button
              aria-selected={detailTab === "reserve"}
              className={detailTab === "reserve" ? "active" : ""}
              onClick={() => setDetailTab("reserve")}
              role="tab"
              type="button"
            >
              {t("运营储备与安全垫", "Reserve & Runway")}
            </button>
          </div>

          {detailTab === "ramp" && (
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t("月份", "Month")}</th>
                    <th>{t("爬坡系数", "Ramp %")}</th>
                    <th>{t("当月总收入", "Revenue")}</th>
                    <th>{t("教练课时成本", "Coach Pay")}</th>
                    <th>{t("固定＋运营(含维护)", "Rent & Ops")}</th>
                    <th>{t("手续费＋结余奖", "Fee & Bonus")}</th>
                    <th>{t("当月净现金流", "Monthly Cash")}</th>
                    <th>{t("运营累计盈亏", "Ops Cumul.")}</th>
                  </tr>
                </thead>
                <tbody>
                  {active.rampMonths.map((row) => (
                    <tr key={row.month}>
                      <td>{t(`第${row.month}个月`, `Month ${row.month}`)}</td>
                      <td>{Math.round(row.factor * 100)}%</td>
                      <td>{yuan(row.revenue)}</td>
                      <td>−{yuan(row.coachCost)}</td>
                      <td>−{yuan(row.rent + row.operatingOverhead + row.maintenanceMonthly)}</td>
                      <td>−{yuan(row.paymentFee + row.coachBonus)}</td>
                      <td className={row.netCash < 0 ? "negative-text" : "positive-text"}>
                        {row.netCash >= 0 ? `+${yuan(row.netCash)}` : yuan(row.netCash)}
                      </td>
                      <td className={row.operatingCumulativeCash < 0 ? "negative-text" : "positive-text"}>
                        {row.operatingCumulativeCash >= 0
                          ? `+${yuan(row.operatingCumulativeCash)}`
                          : yuan(row.operatingCumulativeCash)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {detailTab === "yearly" && (
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t("年度", "Year")}</th>
                    <th>{t("年总收入", "Annual Revenue")}</th>
                    <th>{t("教练课时成本", "Coach Pay")}</th>
                    <th>{t("租金与运营支出", "Rent & Operating")}</th>
                    <th>{t("手续费与结余奖", "Fee & Bonus")}</th>
                    <th>{t("年度净现金流", "Annual Net Cash")}</th>
                    <th>{t("期末累计现金", "Ending Cumulative")}</th>
                  </tr>
                </thead>
                <tbody>
                  {active.yearlySummaries.map((row) => (
                    <tr key={row.year}>
                      <td>
                        {t(`第${row.year}年`, `Year ${row.year}`)}{" "}
                        {row.hasMaintenance && (
                          <span className="tag-maint">{t("含维护", "Maint.")}</span>
                        )}
                      </td>
                      <td>{wan(row.revenue, lang)}</td>
                      <td>−{wan(row.coachCost, lang)}</td>
                      <td>−{wan(row.fixedAndOps, lang)}</td>
                      <td>−{wan(row.bonusAndFee, lang)}</td>
                      <td className={row.netCash < 0 ? "negative-text" : "positive-text"}>
                        {row.netCash >= 0 ? `+${wan(row.netCash, lang)}` : wan(row.netCash, lang)}
                      </td>
                      <td className={row.endingCumulativeCash < 0 ? "negative-text" : "positive-text"}>
                        {row.endingCumulativeCash >= 0
                          ? `+${wan(row.endingCumulativeCash, lang)}`
                          : wan(row.endingCumulativeCash, lang)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {detailTab === "reserve" && (
            <div className="reserve-grid">
              <div className="reserve-card">
                <span>{t("当前运营资金储备", "Current Operating Reserve")}</span>
                <strong>{wan(active.scenarioOperatingReserve, lang)}</strong>
                <p>
                  {t(
                    "计入总启动资金，作为抗风险与爬坡期流动资金，并非必然烧光。",
                    "Included in start-up capital as a liquidity cushion, not guaranteed burn.",
                  )}
                </p>
              </div>
              <div className="reserve-card">
                <span>{t("爬坡期实际最大现金缺口", "Actual Ramp-Up Cash Deficit")}</span>
                <strong>{yuan(active.rampPeakDeficit)}</strong>
                <p>
                  {t(
                    "按1–6个月爬坡模拟，第1个月后即转正，实际爬坡占用极低。",
                    "Under the 6-month ramp, cash turns positive by month 2 with minimal drawdown.",
                  )}
                </p>
              </div>
              <div className="reserve-card">
                <span>{t("极端零收入可支撑月数", "Zero-Revenue Runway")}</span>
                <strong>
                  {Number.isFinite(active.reserveZeroRevMonths)
                    ? `${formatNum(active.reserveZeroRevMonths)} ${t("个月", "months")}`
                    : "—"}
                </strong>
                <p>
                  {t(
                    `按月租 ${yuan(active.monthlyRent)} + 运营 ${yuan(active.operatingOverhead)} 纯固定开销估算。`,
                    `Covers rent (${yuan(active.monthlyRent)}) + ops (${yuan(active.operatingOverhead)}) with zero revenue.`,
                  )}
                </p>
              </div>
              <div className="reserve-card">
                <span>{t("满编全成本可支撑月数", "Full-Cost Runway")}</span>
                <strong>
                  {Number.isFinite(active.reserveFullCostMonths)
                    ? `${formatNum(active.reserveFullCostMonths)} ${t("个月", "months")}`
                    : "—"}
                </strong>
                <p>
                  {t(
                    `即使含教练保底课时 ${yuan(active.coachCost)}/月 也可覆盖的安全垫。`,
                    `Runway even if full coach pay (${yuan(active.coachCost)}/mo) continues at zero revenue.`,
                  )}
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="sensitivity-section">
        <div className="section-heading">
          <div>
            <span>04</span>
            <h2>{t("回本周期敏感度矩阵", "Payback Sensitivity Matrix")}</h2>
          </div>
          <p>{t("平均课程实收 × 每片日均占用时长（点击单元格直接套用）", "Coaching rate × daily hours per court (click any cell to apply)")}</p>
        </div>

        <div className="table-scroll">
          <table className="sensitivity-table">
            <thead>
              <tr>
                <th>{t("课程实收 \\ 日均占用", "Rate \\ Hours/Day")}</th>
                {SENSITIVITY_DAILY_HOURS.map((h) => (
                  <th key={h}>{h}h / {t("片·天", "day")}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sensitivityMatrix.map((row, rIdx) => {
                const coursePrice = SENSITIVITY_COURSE_PRICES[rIdx];
                return (
                  <tr key={coursePrice}>
                    <th>{yuan(coursePrice)} / h</th>
                    {row.map((cell) => {
                      const pb = cell.practicalPayback;
                      const tier =
                        !Number.isFinite(pb) || pb > 84
                          ? "cell-risk"
                          : pb <= 36
                            ? "cell-fast"
                            : pb <= 48
                              ? "cell-good"
                              : pb <= 60
                                ? "cell-mid"
                                : "cell-slow";
                      return (
                        <td key={`${cell.coursePrice}-${cell.dailyHours}`}>
                          <button
                            className={`sens-cell ${tier} ${cell.isCurrent ? "current" : ""}`}
                            onClick={() => {
                              setInputs((curr) => ({
                                ...curr,
                                courseRevenuePerHour: cell.coursePrice,
                                rentalHoursPerCourtDay: cell.dailyHours,
                              }));
                            }}
                            type="button"
                          >
                            <b>{monthsShort(pb, lang)}</b>
                            <small>{yuan(cell.net)}/{t("月", "mo")}</small>
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="inputs-section">
        <div className="section-heading">
          <div>
            <span>05</span>
            <h2>{t("教练与课程参数", "Coaching & course inputs")}</h2>
          </div>
          <p>
            {t(
              `默认${DEFAULTS.foreignCoachCount}名外教＋${Math.max(0, active.tennisCourtCount - DEFAULTS.foreignCoachCount)}名中教（按网球场片数配比）`,
              `Default: two foreign + five Chinese coaches (matched to tennis courts)`,
            )}
          </p>
        </div>

        {active.coachingExceedsTarget && (
          <div className="warning-banner" role="alert">
            <strong>{t("提示：授课课时已超过设定日均总占用时长", "Notice: Coaching hours exceed target court hours")}</strong>
            <span>
              {t(
                "当前按“扣课时”计算后，部分场地可售订场已归零；建议调高“每片日均占用”或切换下方订场口径。",
                "After deducting coaching hours, rentable hours hit zero on part of the facility. Increase daily hours or toggle rental deduction below.",
              )}
            </span>
          </div>
        )}

        <div className="input-grid">
          <NumericField
            hint={t("默认2名，可按最终教练团队调整", "Default: two; editable after team confirmation")}
            label={t("外教人数", "Foreign coaches")}
            max={20}
            onChange={(v) => update("foreignCoachCount", v)}
            step={1}
            suffix={t("名", "coaches")}
            value={inputs.foreignCoachCount}
          />
          <NumericField
            hint={t("两位外教各按170节/月，取你给的160–170区间上沿", "Each of the two foreign coaches: 170 lessons/month")}
            label={t("每名外教月课时", "Hours per foreign coach")}
            onChange={(v) => update("foreignHours", v)}
            step={10}
            suffix="h"
            value={inputs.foreignHours}
          />
          <NumericField
            hint={t("外教实际课时成本", "Foreign coach session cost")}
            label={t("外教课时费", "Foreign coach pay")}
            onChange={(v) => update("foreignPay", v)}
            step={10}
            suffix={t("元/h", "RMB/h")}
            value={inputs.foreignPay}
          />
          <NumericField
            hint={t("五名中教仍用原默认：每人30节/月，不分摊外教的170节", "Five Chinese coaches keep the previous default: 30 lessons each")}
            label={t("每名中教月课时", "Hours per Chinese coach")}
            onChange={(v) => update("chineseHours", v)}
            step={10}
            suffix="h"
            value={inputs.chineseHours}
          />
          <NumericField
            hint={t("区别于外教250元/小时", "Different from foreign coach at RMB 250/h")}
            label={t("中教课时费", "Chinese coach pay")}
            onChange={(v) => update("chinesePay", v)}
            step={10}
            suffix={t("元/h", "RMB/h")}
            value={inputs.chinesePay}
          />
          <NumericField
            hint={t("按最新确认口径，成熟期平均实收500元/教练小时", "Latest confirmed assumption: RMB 500 received per coach-hour")}
            label={t("平均课程实收", "Average coaching receipts")}
            onChange={(v) => update("courseRevenuePerHour", v)}
            step={10}
            suffix={t("元/教练h", "RMB/coach-h")}
            value={inputs.courseRevenuePerHour}
          />
          <NumericField
            hint={t("全部收入统一扫码入账", "All receipts through the payment account")}
            label={t("收钱吧手续费率", "Payment fee rate")}
            max={20}
            onChange={(v) => update("paymentFeeRate", v)}
            step={0.1}
            suffix="%"
            value={inputs.paymentFeeRate}
          />
          <NumericField
            hint={t("项目保底月盈余，超出部分按5%/7%/10%累进提奖", "Minimum monthly floor before 5%/7%/10% progressive bonus")}
            label={t("结余奖起算线", "Bonus surplus floor")}
            onChange={(v) => update("surplusFloor", v)}
            step={2_000}
            suffix={t("元/月", "RMB/mo")}
            value={inputs.surplusFloor}
          />
        </div>

        <div className="coach-summary">
          <div>
            <span>{t("当前方案教练", "Plan coaches")}</span>
            <strong>
              {active.foreignCoachCount} {t("外教", "foreign")} + {active.chineseCoachCount} {t("中教", "Chinese")}
            </strong>
          </div>
          <div>
            <span>{t("成熟月总课时", "Mature coach-hours")}</span>
            <strong>{formatNum(active.coachingHours)}h</strong>
          </div>
          <div>
            <span>{t("教练月成本", "Monthly coach pay")}</span>
            <strong>{yuan(active.coachCost)}</strong>
          </div>
          <div>
            <span>{t("课程月收入", "Monthly coaching revenue")}</span>
            <strong>{yuan(active.courseRevenue)}</strong>
          </div>
        </div>
      </section>

      <section className="rental-section">
        <div className="section-heading">
          <div>
            <span>06</span>
            <h2>{t("订场收入模型", "Court rental model")}</h2>
          </div>
          <p>{t("工作日22天、周末8天为默认值", "Default: 22 weekdays and 8 weekend days")}</p>
        </div>
        <div className="rental-controls">
          <NumericField
            hint={t("半室内与室外网球场使用同一目标时长", "Same target across tennis court types")}
            label={t("网球每片日均占用", "Tennis hours/court/day")}
            max={24}
            onChange={(v) => update("rentalHoursPerCourtDay", v)}
            step={0.5}
            suffix="h"
            value={inputs.rentalHoursPerCourtDay}
          />
          <NumericField
            hint={t("区分工作日06-16点(120)与16-22点黄金档(230)", "Splits weekday 06-16 (120) vs 16-22 peak (230)")}
            label={t("黄金/晚间时段占比", "Peak/evening share")}
            max={100}
            onChange={(v) => update("eveningShare", v)}
            suffix="%"
            value={inputs.eveningShare}
          />
          <NumericField
            hint={t("1片匹克球场日均付费小时数", "Paid hours per pickleball court/day")}
            label={t("匹克球日均订场", "Pickleball hours/day")}
            max={24}
            onChange={(v) => update("pickleballHoursPerDay", v)}
            step={0.5}
            suffix="h"
            value={inputs.pickleballHoursPerDay}
          />
          <NumericField
            hint={t("匹克球综合均价（平日80/黄金周末120）", "Blended pickleball rate (RMB 80 off-peak / 120 peak)")}
            label={t("匹克球小时均价", "Pickleball avg. rate")}
            onChange={(v) => update("pickleballRate", v)}
            step={10}
            suffix={t("元/h", "RMB/h")}
            value={inputs.pickleballRate}
          />
          <NumericField
            hint={t("默认自然月30天", "Default calendar month: 30 days")}
            label={t("每月营业天数", "Operating days/month")}
            max={31}
            onChange={(v) => update("operatingDays", v)}
            suffix={t("天", "days")}
            value={inputs.operatingDays}
          />
          <NumericField
            hint={t("其余自动作为工作日", "Remaining days are weekdays")}
            label={t("其中周末天数", "Weekend days/month")}
            max={31}
            onChange={(v) => update("weekendDays", v)}
            suffix={t("天", "days")}
            value={inputs.weekendDays}
          />
        </div>
        <div className="occupancy-switch">
          <div>
            <strong>
              {t(
                `${formatNum(inputs.rentalHoursPerCourtDay)}小时口径`,
                `Meaning of the ${formatNum(inputs.rentalHoursPerCourtDay)}-hour input`,
              )}
            </strong>
            <p>
              {t(
                "默认先从可售时长中扣除上课时间，避免重复计算。",
                "Coaching hours are deducted from rentable hours by default.",
              )}
            </p>
          </div>
          <div>
            <button
              className={deductCoaching ? "active" : ""}
              onClick={() => setDeductCoaching(true)}
              type="button"
            >
              {t(
                `总占用${formatNum(inputs.rentalHoursPerCourtDay)}h：扣课时`,
                `${formatNum(inputs.rentalHoursPerCourtDay)}h total: deduct coaching`,
              )}
            </button>
            <button
              className={!deductCoaching ? "active" : ""}
              onClick={() => setDeductCoaching(false)}
              type="button"
            >
              {t(
                `净订场${formatNum(inputs.rentalHoursPerCourtDay)}h：不扣课时`,
                `${formatNum(inputs.rentalHoursPerCourtDay)}h net rental: no deduction`,
              )}
            </button>
          </div>
        </div>
        <div className="price-matrix">
          <div className="price-group">
            <div className="price-title">
              <span className="court-type semi" />
              <strong>{t("半室内", "Semi-indoor")}</strong>
            </div>
            <PriceField
              label={t("工作日06–16点", "Weekday 06–16")}
              onChange={(v) => update("semiWeekdayDay", v)}
              value={inputs.semiWeekdayDay}
            />
            <PriceField
              label={t("工作日16–22点", "Weekday 16–22")}
              onChange={(v) => update("semiWeekdayEvening", v)}
              value={inputs.semiWeekdayEvening}
            />
            <PriceField
              label={t("周末06–16点", "Weekend 06–16")}
              onChange={(v) => update("semiWeekendDay", v)}
              value={inputs.semiWeekendDay}
            />
            <PriceField
              label={t("周末16–22点", "Weekend 16–22")}
              onChange={(v) => update("semiWeekendEvening", v)}
              value={inputs.semiWeekendEvening}
            />
          </div>
          <div className="price-group">
            <div className="price-title">
              <span className="court-type outdoor" />
              <strong>{t("室外中央球场", "Central outdoor")}</strong>
            </div>
            <PriceField
              label={t("工作日06–16点", "Weekday 06–16")}
              onChange={(v) => update("outdoorWeekdayDay", v)}
              value={inputs.outdoorWeekdayDay}
            />
            <PriceField
              label={t("工作日16–22点", "Weekday 16–22")}
              onChange={(v) => update("outdoorWeekdayEvening", v)}
              value={inputs.outdoorWeekdayEvening}
            />
            <PriceField
              label={t("周末06–16点", "Weekend 06–16")}
              onChange={(v) => update("outdoorWeekendDay", v)}
              value={inputs.outdoorWeekendDay}
            />
            <PriceField
              label={t("周末16–22点", "Weekend 16–22")}
              onChange={(v) => update("outdoorWeekendEvening", v)}
              value={inputs.outdoorWeekendEvening}
            />
          </div>
        </div>
        <div className="rental-result">
          <div>
            <span>{t("半室内可售订场", "Semi-indoor rental")}</span>
            <strong>
              {formatNum(active.semiRentalHours)}h · {yuan(active.semiRentalRevenue)}
            </strong>
          </div>
          <div>
            <span>{t("中央＋匹克球订场", "Central + PB rental")}</span>
            <strong>
              {formatNum(active.outdoorRentalHours + active.pickleballRentalHours)}h ·{" "}
              {yuan(active.outdoorRentalRevenue + active.pickleballRentalRevenue)}
            </strong>
          </div>
          <div>
            <span>{t("订场收入合计（不打折）", "Total rental revenue")}</span>
            <strong>{yuan(active.rentalRevenue)}</strong>
          </div>
        </div>
      </section>

      <section className="budget-section">
        <div className="section-heading">
          <div>
            <span>07</span>
            <h2>{t("建造、租金与启动资金", "Build, rent & start-up capital")}</h2>
          </div>
          <p>{t("所有金额与片数均可修改", "Every amount and court count is editable")}</p>
        </div>
        <div className="input-grid budget-inputs">
          <NumericField
            hint={t("实际规划用地8.0亩", "Confirmed actual site area: 8.0 mu")}
            label={t("用地面积", "Site area")}
            onChange={(v) => update("landMu", v)}
            step={0.1}
            suffix={t("亩", "mu")}
            value={inputs.landMu}
          />
          <NumericField
            hint={t("年租合计64万元/年", "Annual site rent: RMB 640k/yr")}
            label={t("每亩年租金", "Annual rent per mu")}
            onChange={(v) => update("rentPerMuYear", v)}
            step={1_000}
            suffix={t("元", "RMB")}
            value={inputs.rentPerMuYear}
          />
          <NumericField
            hint={t("默认6片电动推拉棚半室内网球场", "Default: six retractable-roof semi-indoor courts")}
            label={t("半室内网球片数", "Semi-indoor courts")}
            max={20}
            onChange={(v) => update("halfCourts", v)}
            step={1}
            suffix={t("片", "courts")}
            value={inputs.halfCourts}
          />
          <NumericField
            hint={t("默认1片室外中央网球场", "Default: one central outdoor tennis court")}
            label={t("室外网球片数", "Outdoor tennis courts")}
            max={20}
            onChange={(v) => update("outdoorCourts", v)}
            step={1}
            suffix={t("片", "courts")}
            value={inputs.outdoorCourts}
          />
          <NumericField
            hint={t("默认1片室外标准匹克球场", "Default: one outdoor pickleball court")}
            label={t("匹克球片数", "Pickleball courts")}
            max={20}
            onChange={(v) => update("pickleballCourts", v)}
            step={1}
            suffix={t("片", "courts")}
            value={inputs.pickleballCourts}
          />
          <NumericField
            hint={t("含推拉棚、混泥土沥青基础、丙烯酸及灯光围网分摊", "Includes retractable canopy, base, acrylic, fence & LED")}
            label={t("半室内单片建造", "Semi-indoor build/court")}
            onChange={(v) => update("halfCourtBuild", v)}
            step={10_000}
            suffix={t("元", "RMB")}
            value={inputs.halfCourtBuild}
          />
          <NumericField
            hint={t("含混凝土沥青基础、面层、12米高杆灯及围网", "Includes base, acrylic surface, 12m poles & fencing")}
            label={t("1片中央球场造价", "Central outdoor build")}
            onChange={(v) => update("outdoorTotalBuild", v)}
            step={10_000}
            suffix={t("元", "RMB")}
            value={inputs.outdoorTotalBuild}
          />
          <NumericField
            hint={t("含基础、丙烯酸面层、8米灯杆及围网", "Includes base, surface, 8m poles & fencing")}
            label={t("1片匹克球造价", "Pickleball build/court")}
            onChange={(v) => update("pickleballBuild", v)}
            step={10_000}
            suffix={t("元", "RMB")}
            value={inputs.pickleballBuild}
          />
          <NumericField
            hint={t("工区集装箱房、接待、淋浴更衣及配套总预算60万元", "Work-zone reception, showers, changing & fit-out budget")}
            label={t("工区及公共配套建造", "Work-zone & public build")}
            onChange={(v) => update("publicAreaBuild", v)}
            step={10_000}
            suffix={t("元", "RMB")}
            value={inputs.publicAreaBuild}
          />
          <NumericField
            hint={t("押金＋首期预付租金占用月数（6个月=32万）", "Deposit + prepaid rent months (6m = RMB 320k)")}
            label={t("租金资金占用", "Rent cash months")}
            max={24}
            onChange={(v) => update("rentCashMonths", v)}
            suffix={t("个月", "months")}
            value={inputs.rentCashMonths}
          />
          <NumericField
            hint={t("公司、合同与外教手续", "Company, contracts and foreign-coach procedures")}
            label={t("公司及手续", "Company & procedures")}
            onChange={(v) => update("companySetup", v)}
            step={1_000}
            suffix={t("元", "RMB")}
            value={inputs.companySetup}
          />
          <NumericField
            hint={t("筹备人员、耗材及机动金", "Setup staff, stock and contingency")}
            label={t("开业筹备", "Opening setup")}
            onChange={(v) => update("openingSetup", v)}
            step={1_000}
            suffix={t("元", "RMB")}
            value={inputs.openingSetup}
          />
          <NumericField
            hint={t("默认0。提前收会员费，不再单列运营筹备金", "Default zero: membership fees are collected ahead, so no operating reserve")}
            label={t("运营资金储备", "Operating reserve")}
            onChange={(v) => update("operatingReserve", v)}
            step={10_000}
            suffix={t("元", "RMB")}
            value={inputs.operatingReserve}
          />
          <NumericField
            hint={t("会员退款与退出准备", "Member refund and exit reserve")}
            label={t("退款准备金", "Refund reserve")}
            onChange={(v) => update("refundReserve", v)}
            step={10_000}
            suffix={t("元", "RMB")}
            value={inputs.refundReserve}
          />
        </div>

        <div className="budget-breakdown">
          <div>
            <span>{t("球场硬装工程", "Court construction")}</span>
            <strong>{yuan(active.courtConstruction)}</strong>
            <small>
              {active.halfCourts}×{wan(inputs.halfCourtBuild, lang)} + {active.outdoorCourts}×{wan(inputs.outdoorTotalBuild, lang)} + {active.pickleballCourts}×{wan(inputs.pickleballBuild, lang)}
            </small>
          </div>
          <div>
            <span>{t("工区及公共配套", "Work-zone & public build")}</span>
            <strong>{yuan(inputs.publicAreaBuild)}</strong>
            <small>{t("集装箱工区、接待、淋浴及配套（总预算60万）", "Reception, showers & club zone (RMB 600k)")}</small>
          </div>
          <div>
            <span>{t("租金资金占用", "Rent cash tied up")}</span>
            <strong>{yuan(active.rentCash)}</strong>
            <small>
              {yuan(active.monthlyRent)} × {inputs.rentCashMonths}
            </small>
          </div>
          <div>
            <span>{t("公司、开业与两项储备", "Company, opening & reserves")}</span>
            <strong>{yuan(active.nonConstructionStartup)}</strong>
            <small>
              {t(
                `含运营储备 ${wan(active.scenarioOperatingReserve, lang)}`,
                `Incl. operating reserve ${wan(active.scenarioOperatingReserve, lang)}`,
              )}
            </small>
          </div>
        </div>

        <div className="budget-total-bar">
          <div className="budget-total-main">
            <div>
              <span>{t("总启动资金", "Total start-up capital")}</span>
              <small>{t("按投资资金全部收回计算回本", "Payback recovers all invested capital")}</small>
            </div>
            <strong>
              {yuan(active.initialInvestment)} <em>({wan(active.initialInvestment, lang)})</em>
            </strong>
          </div>
          <div className="stacked-bar capex-bar" aria-hidden="true">
            <i className="seg-court" style={{ width: `${courtCapexPct}%` }} />
            <i className="seg-public" style={{ width: `${publicCapexPct}%` }} />
            <i className="seg-rentcapex" style={{ width: `${rentCapexPct}%` }} />
            <i className="seg-reserve" style={{ width: `${reserveCapexPct}%` }} />
          </div>
          <div className="capex-legend">
            <span>
              <i className="dot-court" /> {t("球场建造", "Courts")} {formatNum(courtCapexPct)}%
            </span>
            <span>
              <i className="dot-public" /> {t("公共区", "Public")} {formatNum(publicCapexPct)}%
            </span>
            <span>
              <i className="dot-rentcapex" /> {t("租金占用", "Rent")} {formatNum(rentCapexPct)}%
            </span>
            <span>
              <i className="dot-reserve" /> {t("手续及储备", "Reserves")} {formatNum(reserveCapexPct)}%
            </span>
          </div>
        </div>
      </section>

      <section className="ops-section">
        <div className="section-heading">
          <div>
            <span>08</span>
            <h2>{t("运营方预算", "Operator budget")}</h2>
          </div>
          <p>{t("电费按灯具负荷自动计算", "Power cost calculated from lighting load")}</p>
        </div>
        <div className="input-grid">
          <NumericField
            hint={t("报价8,500元/月，注明含社保；需确认是否为企业总成本", "Quoted at RMB 8,500/mo including social insurance; confirm total employer cost")}
            label={t("运营（含前台）", "Operations / front desk")}
            onChange={(v) => update("frontDeskOps", v)}
            step={500}
            suffix={t("元/月", "RMB/mo")}
            value={inputs.frontDeskOps}
          />
          <NumericField
            hint={t("报价10,000元/月，注明含社保；与股东负责运营可能重叠", "Quoted at RMB 10,000/mo including social insurance; may overlap with shareholder management")}
            label={t("运营（含店长）", "Operations / manager")}
            onChange={(v) => update("storeManager", v)}
            step={500}
            suffix={t("元/月", "RMB/mo")}
            value={inputs.storeManager}
          />
          <NumericField
            hint={t("退休人员5,000元/月；另需确认意外险和替班", "Retiree at RMB 5,000/mo; accident cover and relief shifts not included")}
            label={t("全职保洁", "Full-time cleaner")}
            onChange={(v) => update("cleaner", v)}
            step={500}
            suffix={t("元/月", "RMB/mo")}
            value={inputs.cleaner}
          />
          <NumericField
            hint={t("代理记账、税务申报等财务费用，默认5,500元/月", "Bookkeeping and tax filing, default RMB 5,500 per month")}
            label={t("财务费用", "Finance expense")}
            onChange={(v) => update("financeMonthly", v)}
            step={100}
            suffix={t("元/月", "RMB/mo")}
            value={inputs.financeMonthly}
          />
          <NumericField
            hint={t("15–20万元/年取中值；应拆分球车、球、器材和保险", "Midpoint of RMB 150–200k/year; split carts, balls, equipment and insurance")}
            label={t("器材及场地保险", "Equipment & venue insurance")}
            onChange={(v) => update("equipmentAnnual", v)}
            step={5_000}
            suffix={t("元/年", "RMB/year")}
            value={inputs.equipmentAnnual}
          />
          <NumericField
            hint={t("第6年起预留10万元/年；前5年不计入现金支出", "RMB 100k/year from year 6; no cash expense in years 1–5")}
            label={t("场地及顶棚维护", "Court & roof maintenance")}
            onChange={(v) => update("maintenanceAnnual", v)}
            step={5_000}
            suffix={t("元/年", "RMB/year")}
            value={inputs.maintenanceAnnual}
          />
          <NumericField
            hint={t("默认第6年，即第61个月开始发生维护费", "Default: year 6, beginning in month 61")}
            label={t("维护启用年份", "Maintenance starts in year")}
            max={20}
            min={1}
            onChange={(v) => update("maintenanceStartYear", v)}
            step={1}
            suffix={t("年", "year")}
            value={inputs.maintenanceStartYear}
          />
          <NumericField
            hint={t("5–8万元/年取中值", "Midpoint of RMB 50–80k/year")}
            label={t("线上线下推广", "Online/offline marketing")}
            onChange={(v) => update("marketingAnnual", v)}
            step={5_000}
            suffix={t("元/年", "RMB/year")}
            value={inputs.marketingAnnual}
          />
          <NumericField
            hint={t("前期赛事收入与成本相抵，默认净成本为0", "Early-stage event revenue offsets event cost; default net cost is zero")}
            label={t("赛事活动净成本", "Net event cost")}
            onChange={(v) => update("eventsAnnual", v)}
            step={5_000}
            suffix={t("元/年", "RMB/year")}
            value={inputs.eventsAnnual}
          />
          <NumericField
            hint={t("实盘配置：8片场地共80盏LED（平均每片10盏）", "Confirmed spec: 80 LED fixtures across 8 courts (10/court)")}
            label={t("每片灯具数量", "Fixtures per court")}
            onChange={(v) => update("lampsPerCourt", v)}
            step={1}
            suffix={t("盏", "fixtures")}
            value={inputs.lampsPerCourt}
          />
          <NumericField
            hint={t("默认采用300W专业LED球场灯", "Default 300W professional sports LED fixture")}
            label={t("单灯额定功率", "Power per fixture")}
            onChange={(v) => update("lampPowerWatts", v)}
            step={10}
            suffix="W"
            value={inputs.lampPowerWatts}
          />
          <NumericField
            hint={t("按你的最新口径：每天开灯5小时", "Latest confirmed assumption: five lighting hours per day")}
            label={t("每天开灯时长", "Lighting hours/day")}
            max={24}
            onChange={(v) => update("lightHoursPerDay", v)}
            step={0.5}
            suffix={t("小时", "hours")}
            value={inputs.lightHoursPerDay}
          />
          <NumericField
            hint={t("考虑球场主要在峰时段开灯，暂按综合1.20元/度", "Provisional all-in rate of RMB 1.20/kWh for mostly peak-hour use")}
            label={t("工商业综合电价", "Commercial electricity rate")}
            onChange={(v) => update("electricityRate", v)}
            step={0.05}
            suffix={t("元/度", "RMB/kWh")}
            value={inputs.electricityRate}
          />
          <NumericField
            hint={t("工区空调、前台、网络、淋浴热水及设备暂列1,500元/月", "Work-zone AC, front desk, network & hot water provision")}
            label={t("公共及设备电费", "Other electricity")}
            onChange={(v) => update("otherElectricityMonthly", v)}
            step={100}
            suffix={t("元/月", "RMB/mo")}
            value={inputs.otherElectricityMonthly}
          />
        </div>

        <div className="ops-formula">
          <span>
            {t("人员", "Personnel")} <b>{yuan(active.personnelOverhead)}</b>
          </span>
          <i>＋</i>
          <span>
            {t("财务费用", "Finance")} <b>{yuan(inputs.financeMonthly)}</b>
          </span>
          <i>＋</i>
          <span>
            {t("年度预算月均", "Annual budget / 12")} <b>{yuan(active.annualOperatingBudget / 12)}</b>
          </span>
          <i>＋</i>
          <span>
            {t("电费", "Power")} <b>{formatInt(active.lightingKwh)} kWh · {yuan(active.electricityMonthly)}</b>
          </span>
          <i>＝</i>
          <strong>{yuan(active.operatingOverhead)}</strong>
        </div>

        <div className="ops-note">
          <strong>{t("维护费延后说明", "Deferred Maintenance Note")}</strong>
          <p>
            {t(
              `第${inputs.maintenanceStartYear}年（第${active.maintenanceStartMonth}个月）起增加维护费 ${yuan(inputs.maintenanceAnnual / 12)}/月；届时成熟月现金流约为 ${yuan(active.futureNet)}（年化现金回报 ${formatNum(active.futureAnnualizedCashYield)}%）。`,
              `From year ${inputs.maintenanceStartYear} (month ${active.maintenanceStartMonth}), maintenance adds ${yuan(inputs.maintenanceAnnual / 12)}/month; mature monthly cash flow then becomes about ${yuan(active.futureNet)} (${formatNum(active.futureAnnualizedCashYield)}% annualized yield).`,
            )}
          </p>
        </div>
      </section>

      <section className="assumptions-section">
        <div>
          <b>01</b>
          <strong>{t("装潢复核为321万，不是360万", "Fit-out checks out at RMB 3.21M, not 3.60M")}</strong>
          <p>
            {t(
              "地面101.7万＋顶棚80万＋面层围网灯光75.6万＋水电预埋3.2万＋工区60万＝320.6万。模型按6×38万＋中央23万＋匹克10万＋工区60万＝321万计入。360万多出来的约39万，合同和现有报价里没有对应项。",
              "Ground 1.017M + roof 0.80M + surface, fence and lights 0.756M + utilities 0.032M + club zone 0.60M = RMB 3.206M. The model uses RMB 3.21M. The extra RMB 0.39M in a 3.60M round number is not in the signed prices or current quotes.",
            )}
          </p>
        </div>
        <div>
          <b>02</b>
          <strong>{t("订场按120/230元原价不打折", "RMB 120/230 court tariff, no discount")}</strong>
          <p>
            {t(
              "工作日06–16点120元/h、16–22点230元/h，周末全天230元/h；储值卡仅对教练课程打折，订场按原价扣费。",
              "Weekday daytime RMB 120/h, 16–22 & weekends RMB 230/h; stored-value discounts apply to coaching only.",
            )}
          </p>
        </div>
        <div>
          <b>03</b>
          <strong>{t("灯光电费按80盏×300W计算", "Lighting load: 80 × 300W LED")}</strong>
          <p>
            {t(
              `当前按 ${active.courtCount}片 × ${inputs.lampsPerCourt}盏 × ${inputs.lampPowerWatts}W × ${formatNum(inputs.lightHoursPerDay)}小时 × ${inputs.operatingDays}天 并加5%损耗；综合电价 ${formatNum(inputs.electricityRate)}元/度。`,
              `Calculated as ${active.courtCount} courts × ${inputs.lampsPerCourt} fixtures × ${inputs.lampPowerWatts}W × ${formatNum(inputs.lightHoursPerDay)}h × ${inputs.operatingDays} days + 5% loss at RMB ${formatNum(inputs.electricityRate)}/kWh.`,
            )}
          </p>
        </div>
        <div>
          <b>04</b>
          <strong>{t("默认扣除上课占场", "Coaching occupancy deducted")}</strong>
          <p>
            {t(
              `${formatNum(active.coachingHours)}个教练小时不会重复计算订场收入。课程平均实收当前按 ${yuan(inputs.courseRevenuePerHour)}/教练小时，可随时调整。`,
              `${formatNum(active.coachingHours)} coach-hours cannot also earn rental revenue. Average coaching receipts default to ${yuan(inputs.courseRevenuePerHour)}/coach-hour.`,
            )}
          </p>
        </div>
      </section>

      <footer>
        <p>
          {t(
            `江桥${formatNum(inputs.landMu)}亩全局测算方案：${active.halfCourts}片半室内＋${active.outdoorCourts}片室外中央网球场＋${active.pickleballCourts}片匹克球场。仅包含脱敏项目全局经营与建造参数，场地及顶棚维护第${inputs.maintenanceStartYear}年起发生。`,
            `Jiangqiao ${formatNum(inputs.landMu)}-mu global model: ${active.halfCourts} semi-indoor tennis + ${active.outdoorCourts} central outdoor + ${active.pickleballCourts} pickleball. Contains anonymized project-level parameters only; maintenance starts in year ${inputs.maintenanceStartYear}.`,
          )}
        </p>
        <span>JIANGQIAO TENNIS &amp; PICKLEBALL MODEL · 2026</span>
      </footer>
    </main>
  );
}
