export type Language = "zh" | "en";
export type PresetId = "confirmed" | "stress" | "target" | "lean";

export type ModelInputs = {
  landMu: number;
  rentPerMuYear: number;
  halfCourts: number;
  outdoorCourts: number;
  pickleballCourts: number;
  halfCourtBuild: number;
  outdoorTotalBuild: number;
  pickleballBuild: number;
  publicAreaBuild: number;
  rentCashMonths: number;
  companySetup: number;
  openingSetup: number;
  operatingReserve: number;
  refundReserve: number;
  foreignCoachCount: number;
  foreignHours: number;
  foreignPay: number;
  chineseHours: number;
  chinesePay: number;
  courseRevenuePerHour: number;
  operatingDays: number;
  weekendDays: number;
  rentalHoursPerCourtDay: number;
  pickleballHoursPerDay: number;
  pickleballRate: number;
  eveningShare: number;
  semiWeekdayDay: number;
  semiWeekdayEvening: number;
  semiWeekendDay: number;
  semiWeekendEvening: number;
  outdoorWeekdayDay: number;
  outdoorWeekdayEvening: number;
  outdoorWeekendDay: number;
  outdoorWeekendEvening: number;
  paymentFeeRate: number;
  frontDeskOps: number;
  storeManager: number;
  cleaner: number;
  financeMonthly: number;
  equipmentAnnual: number;
  maintenanceAnnual: number;
  maintenanceStartYear: number;
  marketingAnnual: number;
  eventsAnnual: number;
  lampsPerCourt: number;
  lampPowerWatts: number;
  lightHoursPerDay: number;
  electricityRate: number;
  otherElectricityMonthly: number;
  surplusFloor: number;
};

export type MonthlyPoint = {
  month: number;
  factor: number;
  revenue: number;
  coachCost: number;
  rent: number;
  operatingOverhead: number;
  maintenanceMonthly: number;
  paymentFee: number;
  coachBonus: number;
  netCash: number;
  cumulativeCash: number;
  operatingCumulativeCash: number;
};

export type YearlySummary = {
  year: number;
  revenue: number;
  coachCost: number;
  fixedAndOps: number;
  bonusAndFee: number;
  netCash: number;
  endingCumulativeCash: number;
  hasMaintenance: boolean;
};

export type ComputedModel = {
  halfCourts: number;
  outdoorCourts: number;
  pickleballCourts: number;
  tennisCourtCount: number;
  courtCount: number;
  foreignCoachCount: number;
  chineseCoachCount: number;
  coachingHours: number;
  halfCoachingHours: number;
  outdoorCoachingHours: number;
  coachCost: number;
  courseRevenue: number;
  semiAverageRate: number;
  outdoorAverageRate: number;
  semiRentalHours: number;
  outdoorRentalHours: number;
  pickleballRentalHours: number;
  semiRentalRevenue: number;
  outdoorRentalRevenue: number;
  pickleballRentalRevenue: number;
  rentalRevenue: number;
  revenue: number;
  annualRent: number;
  monthlyRent: number;
  courtConstruction: number;
  construction: number;
  personnelOverhead: number;
  annualOperatingBudget: number;
  maintenanceStartMonth: number;
  lightingKwh: number;
  lightingElectricityCost: number;
  electricityMonthly: number;
  operatingOverhead: number;
  futureOperatingOverhead: number;
  paymentFee: number;
  preBonusSurplus: number;
  coachBonus: number;
  net: number;
  futureCoachBonus: number;
  futureNet: number;
  rentCash: number;
  scenarioOperatingReserve: number;
  nonConstructionStartup: number;
  initialInvestment: number;
  staticPayback: number;
  practicalPayback: number;
  cashAt36: number;
  cashAt60: number;
  cashAt72: number;
  margin: number;
  annualizedCashYield: number;
  futureAnnualizedCashYield: number;
  breakEvenMonthlyRevenue: number;
  breakEvenSharePct: number;
  rampPeakDeficit: number;
  reserveZeroRevMonths: number;
  reserveFullCostMonths: number;
  coachingExceedsTarget: boolean;
  timeline: MonthlyPoint[];
  rampMonths: MonthlyPoint[];
  yearlySummaries: YearlySummary[];
};

export type ScenarioPreset = {
  id: PresetId;
  badge: string;
  nameZh: string;
  nameEn: string;
  descZh: string;
  descEn: string;
  overrides: Partial<ModelInputs>;
};

export type SensitivityCell = {
  coursePrice: number;
  dailyHours: number;
  practicalPayback: number;
  net: number;
  isCurrent: boolean;
};

export const SURPLUS_FLOOR = 54_000;
export const RAMP_FACTORS = [0.4, 0.55, 0.7, 0.8, 0.9, 1] as const;

export const DEFAULTS: ModelInputs = {
  landMu: 8,
  rentPerMuYear: 80_000,
  halfCourts: 6,
  outdoorCourts: 1,
  pickleballCourts: 1,
  halfCourtBuild: 380_000,
  outdoorTotalBuild: 230_000,
  pickleballBuild: 100_000,
  publicAreaBuild: 600_000,
  rentCashMonths: 6,
  companySetup: 37_000,
  openingSetup: 40_000,
  operatingReserve: 0,
  refundReserve: 100_000,
  foreignCoachCount: 2,
  foreignHours: 170,
  foreignPay: 250,
  chineseHours: 30,
  chinesePay: 220,
  courseRevenuePerHour: 500,
  operatingDays: 30,
  weekendDays: 8,
  rentalHoursPerCourtDay: 6,
  pickleballHoursPerDay: 3,
  pickleballRate: 100,
  eveningShare: 50,
  semiWeekdayDay: 120,
  semiWeekdayEvening: 230,
  semiWeekendDay: 230,
  semiWeekendEvening: 230,
  outdoorWeekdayDay: 120,
  outdoorWeekdayEvening: 230,
  outdoorWeekendDay: 230,
  outdoorWeekendEvening: 230,
  paymentFeeRate: 0.6,
  frontDeskOps: 8_500,
  storeManager: 10_000,
  cleaner: 5_000,
  financeMonthly: 5_500,
  equipmentAnnual: 175_000,
  maintenanceAnnual: 100_000,
  maintenanceStartYear: 6,
  marketingAnnual: 65_000,
  eventsAnnual: 0,
  lampsPerCourt: 10,
  lampPowerWatts: 300,
  lightHoursPerDay: 5,
  electricityRate: 1.2,
  otherElectricityMonthly: 1_500,
  surplusFloor: SURPLUS_FLOOR,
};

export const PRESETS: ScenarioPreset[] = [
  {
    id: "confirmed",
    badge: "CONFIRMED",
    nameZh: "实盘确认基准",
    nameEn: "Confirmed baseline",
    descZh: "8亩·7网球＋1匹克，外教2×170节，中教5×30节，不预留运营储备",
    descEn: "8 mu · 7 tennis + 1 pickleball, 2×170 foreign lessons, 5×30 Chinese, no operating reserve",
    overrides: {},
  },
  {
    id: "stress",
    badge: "STRESS TEST",
    nameZh: "谨慎承压情景",
    nameEn: "Conservative stress",
    descZh: "课程均价450元，外教140节/中教25节，网球日均占用降至4.5h",
    descEn: "RMB 450/coach-h, 140 foreign / 25 Chinese lessons, 4.5h/day court use",
    overrides: {
      courseRevenuePerHour: 450,
      rentalHoursPerCourtDay: 4.5,
      pickleballHoursPerDay: 2,
      foreignHours: 140,
      chineseHours: 25,
    },
  },
  {
    id: "target",
    badge: "UPSIDE",
    nameZh: "稳健提升情景",
    nameEn: "Target upside",
    descZh: "课程均价600元，外教190节/中教40节，网球日均占用7h",
    descEn: "RMB 600/coach-h, 190 foreign / 40 Chinese lessons, 7h/day court use",
    overrides: {
      courseRevenuePerHour: 600,
      rentalHoursPerCourtDay: 7,
      pickleballHoursPerDay: 4,
      foreignHours: 190,
      chineseHours: 40,
    },
  },
  {
    id: "lean",
    badge: "400W CAP",
    nameZh: "400万总盘控制版",
    nameEn: "RMB 4.0M capex target",
    descZh: "对照情景：仍单独预留运营储备30万。默认口径已改为0",
    descEn: "Comparison only: keep a RMB 300k operating reserve. The default is now zero",
    overrides: {
      operatingReserve: 300_000,
    },
  },
];

export const SENSITIVITY_COURSE_PRICES = [400, 450, 500, 550, 600, 700] as const;
export const SENSITIVITY_DAILY_HOURS = [4, 5, 6, 7, 8] as const;

const moneyFmt = new Intl.NumberFormat("zh-CN", {
  style: "currency",
  currency: "CNY",
  maximumFractionDigits: 0,
});
const numFmt = new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 1 });
const intFmt = new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 0 });

export const yuan = (value: number) => {
  if (!Number.isFinite(value)) return "—";
  const rounded = Math.round(value);
  const absFormatted = moneyFmt.format(Math.abs(rounded)).replace("CN¥", "¥");
  return rounded < 0 ? `−${absFormatted}` : absFormatted;
};

export const wan = (value: number, lang: Language) => {
  if (!Number.isFinite(value)) return "—";
  if (lang === "zh") {
    const num = Math.abs(value) / 10_000;
    const text = `${numFmt.format(num)}万元`;
    return value < 0 ? `−${text}` : text;
  }
  const num = Math.abs(value) / 1_000;
  const text = `RMB ${numFmt.format(num)}k`;
  return value < 0 ? `-${text}` : text;
};

export const formatInt = (value: number) => (Number.isFinite(value) ? intFmt.format(Math.round(value)) : "—");
export const formatNum = (value: number) => (Number.isFinite(value) ? numFmt.format(value) : "—");

export function months(value: number, lang: Language): string {
  if (!Number.isFinite(value) || value > 240) {
    return lang === "zh" ? "20年内无法回本" : "No payback within 20 years";
  }
  const rounded = Math.ceil(value * 10) / 10;
  if (lang === "en") return `${numFmt.format(rounded)} months`;
  const years = Math.floor(rounded / 12);
  const rest = Math.round((rounded - years * 12) * 10) / 10;
  return rounded < 12
    ? `${numFmt.format(rounded)}个月`
    : `${numFmt.format(rounded)}个月（约${years}年${rest ? `${numFmt.format(rest)}个月` : ""}）`;
}

export function monthsShort(value: number, lang: Language): string {
  if (!Number.isFinite(value) || value > 240) {
    return lang === "zh" ? ">240月" : ">240m";
  }
  const rounded = Math.ceil(value * 10) / 10;
  return lang === "zh" ? `${numFmt.format(rounded)}个月` : `${numFmt.format(rounded)}m`;
}

export function calculateCoachBonus(preBonusSurplus: number, surplusFloor = SURPLUS_FLOOR): number {
  const eligible = Math.max(0, preBonusSurplus - surplusFloor);
  return Math.round(
    Math.min(eligible, 20_000) * 0.05 +
      Math.min(Math.max(0, eligible - 20_000), 30_000) * 0.07 +
      Math.max(0, eligible - 50_000) * 0.1,
  );
}

export function computeModel(inputs: ModelInputs, deductCoaching: boolean): ComputedModel {
  const halfCourts = Math.max(0, Math.round(inputs.halfCourts));
  const outdoorCourts = Math.max(0, Math.round(inputs.outdoorCourts));
  const pickleballCourts = Math.max(0, Math.round(inputs.pickleballCourts));
  const tennisCourtCount = halfCourts + outdoorCourts;
  const courtCount = tennisCourtCount + pickleballCourts;

  const foreignCoachCount = Math.max(0, Math.round(inputs.foreignCoachCount));
  const chineseCoachCount = Math.max(0, tennisCourtCount - foreignCoachCount);
  const foreignHoursTotal = foreignCoachCount * inputs.foreignHours;
  const chineseHoursTotal = chineseCoachCount * inputs.chineseHours;
  const coachingHours = foreignHoursTotal + chineseHoursTotal;

  const outdoorChineseCoachCount = Math.min(outdoorCourts, chineseCoachCount);
  const halfChineseCoachCount = Math.max(0, chineseCoachCount - outdoorChineseCoachCount);
  const halfCoachingHours = halfCourts > 0 ? foreignHoursTotal + halfChineseCoachCount * inputs.chineseHours : 0;
  const outdoorCoachingHours =
    outdoorCourts > 0 ? (halfCourts === 0 ? foreignHoursTotal : 0) + outdoorChineseCoachCount * inputs.chineseHours : 0;

  const coachCost = foreignHoursTotal * inputs.foreignPay + chineseHoursTotal * inputs.chinesePay;
  const courseRevenue = coachingHours * inputs.courseRevenuePerHour;

  const operatingDays = Math.min(31, Math.max(0, inputs.operatingDays));
  const weekendDays = Math.min(inputs.weekendDays, operatingDays);
  const weekdayDays = Math.max(0, operatingDays - weekendDays);
  const eveningRatio = Math.min(100, Math.max(0, inputs.eveningShare)) / 100;

  const semiWeekdayRate = inputs.semiWeekdayDay * (1 - eveningRatio) + inputs.semiWeekdayEvening * eveningRatio;
  const semiWeekendRate = inputs.semiWeekendDay * (1 - eveningRatio) + inputs.semiWeekendEvening * eveningRatio;
  const outdoorWeekdayRate = inputs.outdoorWeekdayDay * (1 - eveningRatio) + inputs.outdoorWeekdayEvening * eveningRatio;
  const outdoorWeekendRate = inputs.outdoorWeekendDay * (1 - eveningRatio) + inputs.outdoorWeekendEvening * eveningRatio;

  const monthlyHoursPerCourt = operatingDays * inputs.rentalHoursPerCourtDay;
  const semiGrossPerCourt = inputs.rentalHoursPerCourtDay * (weekdayDays * semiWeekdayRate + weekendDays * semiWeekendRate);
  const outdoorGrossPerCourt =
    inputs.rentalHoursPerCourtDay * (weekdayDays * outdoorWeekdayRate + weekendDays * outdoorWeekendRate);

  const semiAverageRate = monthlyHoursPerCourt > 0 ? semiGrossPerCourt / monthlyHoursPerCourt : 0;
  const outdoorAverageRate = monthlyHoursPerCourt > 0 ? outdoorGrossPerCourt / monthlyHoursPerCourt : 0;

  const halfCapacityHours = halfCourts * monthlyHoursPerCourt;
  const outdoorCapacityHours = outdoorCourts * monthlyHoursPerCourt;

  const semiRentalHours = Math.max(0, halfCapacityHours - (deductCoaching ? halfCoachingHours : 0));
  const outdoorRentalHours = Math.max(0, outdoorCapacityHours - (deductCoaching ? outdoorCoachingHours : 0));
  const pickleballRentalHours = pickleballCourts * operatingDays * inputs.pickleballHoursPerDay;

  const coachingExceedsTarget =
    deductCoaching &&
    ((halfCourts > 0 && halfCoachingHours > halfCapacityHours) ||
      (outdoorCourts > 0 && outdoorCoachingHours > outdoorCapacityHours));

  const semiRentalRevenue = semiRentalHours * semiAverageRate;
  const outdoorRentalRevenue = outdoorRentalHours * outdoorAverageRate;
  const pickleballRentalRevenue = pickleballRentalHours * inputs.pickleballRate;
  const rentalRevenue = semiRentalRevenue + outdoorRentalRevenue + pickleballRentalRevenue;
  const revenue = courseRevenue + rentalRevenue;

  const annualRent = inputs.landMu * inputs.rentPerMuYear;
  const monthlyRent = annualRent / 12;

  const courtConstruction =
    halfCourts * inputs.halfCourtBuild +
    outdoorCourts * inputs.outdoorTotalBuild +
    pickleballCourts * inputs.pickleballBuild;
  const construction = courtConstruction + inputs.publicAreaBuild;

  const personnelOverhead = inputs.frontDeskOps + inputs.storeManager + inputs.cleaner;
  const annualOperatingBudget = inputs.equipmentAnnual + inputs.marketingAnnual + inputs.eventsAnnual;
  const maintenanceStartMonth = (Math.max(1, Math.round(inputs.maintenanceStartYear)) - 1) * 12 + 1;

  const lightingKwh =
    ((courtCount * inputs.lampsPerCourt * inputs.lampPowerWatts) / 1_000) *
    inputs.lightHoursPerDay *
    operatingDays *
    1.05;
  const lightingElectricityCost = lightingKwh * inputs.electricityRate;
  const electricityMonthly = lightingElectricityCost + inputs.otherElectricityMonthly;
  const operatingOverhead = personnelOverhead + inputs.financeMonthly + annualOperatingBudget / 12 + electricityMonthly;

  const paymentFee = (revenue * inputs.paymentFeeRate) / 100;
  const preBonusSurplus = revenue - monthlyRent - coachCost - operatingOverhead - paymentFee;
  const coachBonus = calculateCoachBonus(preBonusSurplus, inputs.surplusFloor);
  const net = preBonusSurplus - coachBonus;

  const futureOperatingOverhead = operatingOverhead + inputs.maintenanceAnnual / 12;
  const futurePreBonusSurplus = revenue - monthlyRent - coachCost - futureOperatingOverhead - paymentFee;
  const futureCoachBonus = calculateCoachBonus(futurePreBonusSurplus, inputs.surplusFloor);
  const futureNet = futurePreBonusSurplus - futureCoachBonus;

  const scenarioOperatingReserve = inputs.operatingReserve;
  const nonConstructionStartup = inputs.companySetup + inputs.openingSetup + scenarioOperatingReserve + inputs.refundReserve;
  const rentCash = monthlyRent * inputs.rentCashMonths;
  const initialInvestment = construction + rentCash + nonConstructionStartup;
  const staticPayback = net > 0 ? initialInvestment / net : Infinity;

  let balance = -initialInvestment;
  let operatingBalance = 0;
  let practicalPayback = initialInvestment <= 0 ? 0 : Infinity;
  let cashAt36 = balance;
  let cashAt60 = balance;
  let cashAt72 = balance;
  const timeline: MonthlyPoint[] = [];

  for (let month = 1; month <= 240; month++) {
    const factor = RAMP_FACTORS[month - 1] ?? 1;
    const monthRevenue = revenue * factor;
    const maintenanceMonthly = month >= maintenanceStartMonth ? inputs.maintenanceAnnual / 12 : 0;
    const monthOperatingOverhead = operatingOverhead + maintenanceMonthly;
    const monthCoachCost = coachCost * factor;
    const monthPaymentFee = (monthRevenue * inputs.paymentFeeRate) / 100;
    const monthPreBonus = monthRevenue - monthlyRent - monthOperatingOverhead - monthCoachCost - monthPaymentFee;
    const monthCoachBonus = calculateCoachBonus(monthPreBonus, inputs.surplusFloor);
    const monthCash = monthPreBonus - monthCoachBonus;
    const previous = balance;
    balance += monthCash;
    operatingBalance += monthCash;

    if (month <= 72) {
      timeline.push({
        month,
        factor,
        revenue: monthRevenue,
        coachCost: monthCoachCost,
        rent: monthlyRent,
        operatingOverhead,
        maintenanceMonthly,
        paymentFee: monthPaymentFee,
        coachBonus: monthCoachBonus,
        netCash: monthCash,
        cumulativeCash: balance,
        operatingCumulativeCash: operatingBalance,
      });
    }

    if (month === 36) cashAt36 = balance;
    if (month === 60) cashAt60 = balance;
    if (month === 72) cashAt72 = balance;

    if (!Number.isFinite(practicalPayback) && balance >= 0 && monthCash > 0) {
      practicalPayback = month - 1 + Math.abs(previous) / monthCash;
    }
  }

  const rampMonths = timeline.slice(0, 6);
  const yearlySummaries: YearlySummary[] = [];
  for (let year = 1; year <= 6; year++) {
    const slice = timeline.slice((year - 1) * 12, year * 12);
    yearlySummaries.push({
      year,
      revenue: slice.reduce((sum, item) => sum + item.revenue, 0),
      coachCost: slice.reduce((sum, item) => sum + item.coachCost, 0),
      fixedAndOps: slice.reduce((sum, item) => sum + item.rent + item.operatingOverhead + item.maintenanceMonthly, 0),
      bonusAndFee: slice.reduce((sum, item) => sum + item.paymentFee + item.coachBonus, 0),
      netCash: slice.reduce((sum, item) => sum + item.netCash, 0),
      endingCumulativeCash: slice[slice.length - 1]?.cumulativeCash ?? balance,
      hasMaintenance: slice.some((item) => item.maintenanceMonthly > 0),
    });
  }

  const rampPeakDeficit = Math.abs(Math.min(0, ...rampMonths.map((item) => item.operatingCumulativeCash)));
  const fixedZeroRevMonthly = monthlyRent + operatingOverhead;
  const fullCostMonthly = monthlyRent + operatingOverhead + coachCost;
  const reserveZeroRevMonths = fixedZeroRevMonthly > 0 ? scenarioOperatingReserve / fixedZeroRevMonthly : Infinity;
  const reserveFullCostMonths = fullCostMonthly > 0 ? scenarioOperatingReserve / fullCostMonthly : Infinity;

  const variableRate = (revenue > 0 ? coachCost / revenue : 0) + inputs.paymentFeeRate / 100;
  const breakEvenMonthlyRevenue = variableRate < 1 ? fixedZeroRevMonthly / (1 - variableRate) : Infinity;
  const breakEvenSharePct =
    revenue > 0 && Number.isFinite(breakEvenMonthlyRevenue) ? (breakEvenMonthlyRevenue / revenue) * 100 : Infinity;

  const annualizedCashYield = initialInvestment > 0 ? ((net * 12) / initialInvestment) * 100 : 0;
  const futureAnnualizedCashYield = initialInvestment > 0 ? ((futureNet * 12) / initialInvestment) * 100 : 0;

  return {
    halfCourts,
    outdoorCourts,
    pickleballCourts,
    tennisCourtCount,
    courtCount,
    foreignCoachCount,
    chineseCoachCount,
    coachingHours,
    halfCoachingHours,
    outdoorCoachingHours,
    coachCost,
    courseRevenue,
    semiAverageRate,
    outdoorAverageRate,
    semiRentalHours,
    outdoorRentalHours,
    pickleballRentalHours,
    semiRentalRevenue,
    outdoorRentalRevenue,
    pickleballRentalRevenue,
    rentalRevenue,
    revenue,
    annualRent,
    monthlyRent,
    courtConstruction,
    construction,
    personnelOverhead,
    annualOperatingBudget,
    maintenanceStartMonth,
    lightingKwh,
    lightingElectricityCost,
    electricityMonthly,
    operatingOverhead,
    futureOperatingOverhead,
    paymentFee,
    preBonusSurplus,
    coachBonus,
    net,
    futureCoachBonus,
    futureNet,
    rentCash,
    scenarioOperatingReserve,
    nonConstructionStartup,
    initialInvestment,
    staticPayback,
    practicalPayback,
    cashAt36,
    cashAt60,
    cashAt72,
    margin: revenue > 0 ? (net / revenue) * 100 : 0,
    annualizedCashYield,
    futureAnnualizedCashYield,
    breakEvenMonthlyRevenue,
    breakEvenSharePct,
    rampPeakDeficit,
    reserveZeroRevMonths,
    reserveFullCostMonths,
    coachingExceedsTarget,
    timeline,
    rampMonths,
    yearlySummaries,
  };
}

export function buildSensitivityMatrix(inputs: ModelInputs, deductCoaching: boolean): SensitivityCell[][] {
  return SENSITIVITY_COURSE_PRICES.map((coursePrice) =>
    SENSITIVITY_DAILY_HOURS.map((dailyHours) => {
      const scenarioModel = computeModel(
        {
          ...inputs,
          courseRevenuePerHour: coursePrice,
          rentalHoursPerCourtDay: dailyHours,
        },
        deductCoaching,
      );
      return {
        coursePrice,
        dailyHours,
        practicalPayback: scenarioModel.practicalPayback,
        net: scenarioModel.net,
        isCurrent:
          Math.abs(inputs.courseRevenuePerHour - coursePrice) < 0.01 &&
          Math.abs(inputs.rentalHoursPerCourtDay - dailyHours) < 0.01,
      };
    }),
  );
}

export function detectActivePreset(inputs: ModelInputs, deductCoaching: boolean): PresetId | null {
  if (!deductCoaching) return null;
  for (const preset of PRESETS) {
    const target: ModelInputs = { ...DEFAULTS, ...preset.overrides };
    const matches = (Object.keys(DEFAULTS) as (keyof ModelInputs)[]).every(
      (key) => Math.abs(inputs[key] - target[key]) < 1e-6,
    );
    if (matches) return preset.id;
  }
  return null;
}

export function countModifiedFields(inputs: ModelInputs, deductCoaching: boolean): number {
  let count = deductCoaching ? 0 : 1;
  for (const key of Object.keys(DEFAULTS) as (keyof ModelInputs)[]) {
    if (Math.abs(inputs[key] - DEFAULTS[key]) >= 1e-6) count++;
  }
  return count;
}

const URL_PARAM_MAP: Array<[keyof ModelInputs, string]> = [
  ["landMu", "mu"],
  ["rentPerMuYear", "rpm"],
  ["halfCourts", "hc"],
  ["outdoorCourts", "oc"],
  ["pickleballCourts", "pc"],
  ["halfCourtBuild", "hcb"],
  ["outdoorTotalBuild", "ocb"],
  ["pickleballBuild", "pcb"],
  ["publicAreaBuild", "pab"],
  ["rentCashMonths", "rcm"],
  ["companySetup", "cs"],
  ["openingSetup", "os"],
  ["operatingReserve", "or"],
  ["refundReserve", "rr"],
  ["foreignCoachCount", "fc"],
  ["foreignHours", "fh"],
  ["foreignPay", "fp"],
  ["chineseHours", "ch"],
  ["chinesePay", "cp"],
  ["courseRevenuePerHour", "cr"],
  ["operatingDays", "od"],
  ["weekendDays", "wd"],
  ["rentalHoursPerCourtDay", "rh"],
  ["pickleballHoursPerDay", "ph"],
  ["pickleballRate", "pr"],
  ["eveningShare", "es"],
  ["semiWeekdayDay", "swd"],
  ["semiWeekdayEvening", "swe"],
  ["semiWeekendDay", "srd"],
  ["semiWeekendEvening", "sre"],
  ["outdoorWeekdayDay", "owd"],
  ["outdoorWeekdayEvening", "owe"],
  ["outdoorWeekendDay", "ord"],
  ["outdoorWeekendEvening", "ore"],
  ["paymentFeeRate", "pfr"],
  ["frontDeskOps", "fdo"],
  ["storeManager", "sm"],
  ["cleaner", "cl"],
  ["financeMonthly", "fin"],
  ["equipmentAnnual", "eq"],
  ["maintenanceAnnual", "ma"],
  ["maintenanceStartYear", "msy"],
  ["marketingAnnual", "mk"],
  ["eventsAnnual", "ev"],
  ["lampsPerCourt", "lpc"],
  ["lampPowerWatts", "lpw"],
  ["lightHoursPerDay", "lhd"],
  ["electricityRate", "er"],
  ["otherElectricityMonthly", "oem"],
  ["surplusFloor", "sf"],
];

export function clampInput(key: keyof ModelInputs, rawValue: number): number {
  if (!Number.isFinite(rawValue)) return DEFAULTS[key];
  const nonNegative = Math.max(0, rawValue);
  switch (key) {
    case "halfCourts":
    case "outdoorCourts":
    case "pickleballCourts":
      return Math.min(20, Math.round(nonNegative));
    case "foreignCoachCount":
      return Math.min(20, Math.round(nonNegative));
    case "operatingDays":
    case "weekendDays":
      return Math.min(31, nonNegative);
    case "rentalHoursPerCourtDay":
    case "pickleballHoursPerDay":
    case "lightHoursPerDay":
      return Math.min(24, nonNegative);
    case "eveningShare":
      return Math.min(100, nonNegative);
    case "paymentFeeRate":
      return Math.min(20, nonNegative);
    case "maintenanceStartYear":
      return Math.min(20, Math.max(1, Math.round(nonNegative)));
    case "rentCashMonths":
      return Math.min(24, nonNegative);
    default:
      return nonNegative;
  }
}

export function encodeStateToSearch(inputs: ModelInputs, deductCoaching: boolean, lang: Language): string {
  const params = new URLSearchParams();
  if (lang !== "zh") params.set("lang", lang);
  if (!deductCoaching) params.set("deduct", "0");
  for (const [key, paramName] of URL_PARAM_MAP) {
    const val = inputs[key];
    if (Math.abs(val - DEFAULTS[key]) >= 1e-6) {
      params.set(paramName, String(val));
    }
  }
  const str = params.toString();
  return str ? `?${str}` : "";
}

export function decodeStateFromSearch(search: string): {
  inputs: ModelInputs;
  deductCoaching: boolean;
  lang?: Language;
  hasOverrides: boolean;
} {
  const clean = search.startsWith("?") ? search.slice(1) : search;
  const params = new URLSearchParams(clean);
  const nextInputs: ModelInputs = { ...DEFAULTS };
  let deductCoaching = true;
  let lang: Language | undefined;
  let hasOverrides = false;

  const langParam = params.get("lang");
  if (langParam === "en" || langParam === "zh") {
    lang = langParam;
    hasOverrides = true;
  }

  const deductParam = params.get("deduct");
  if (deductParam === "0" || deductParam === "false") {
    deductCoaching = false;
    hasOverrides = true;
  } else if (deductParam === "1" || deductParam === "true") {
    deductCoaching = true;
    hasOverrides = true;
  }

  for (const [key, paramName] of URL_PARAM_MAP) {
    const raw = params.get(paramName);
    if (raw !== null && raw !== "") {
      const parsed = Number(raw);
      if (Number.isFinite(parsed)) {
        nextInputs[key] = clampInput(key, parsed);
        hasOverrides = true;
      }
    }
  }

  return { inputs: nextInputs, deductCoaching, lang, hasOverrides };
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildSummaryCsv(inputs: ModelInputs, model: ComputedModel, lang: Language): string {
  const t = (zh: string, en: string) => (lang === "zh" ? zh : en);
  const rows: Array<Array<string | number>> = [
    [t("江桥8亩网球场（7网球＋1匹克）· 经营测算导出", "Jiangqiao Tennis & Pickleball Club · Model Export"), ""],
    [t("指标", "Metric"), t("数值", "Value"), t("说明", "Notes")],
    [
      t("场地规模", "Site & Courts"),
      `${inputs.landMu} ${t("亩", "mu")} / ${model.courtCount} ${t("片", "courts")}`,
      `${model.halfCourts} ${t("半室内", "semi-indoor")} + ${model.outdoorCourts} ${t("室外中央", "central outdoor")} + ${model.pickleballCourts} ${t("匹克球", "pickleball")}`,
    ],
    [t("总启动资金 (元)", "Total Start-up Capital (RMB)"), Math.round(model.initialInvestment), ""],
    [t("球场建造 (元)", "Court Construction (RMB)"), Math.round(model.courtConstruction), ""],
    [t("公共区域建造 (元)", "Public Area Build (RMB)"), Math.round(inputs.publicAreaBuild), ""],
    [t("租金资金占用 (元)", "Rent Cash Tied Up (RMB)"), Math.round(model.rentCash), `${inputs.rentCashMonths}m`],
    [t("运营资金储备 (元)", "Operating Reserve (RMB)"), Math.round(inputs.operatingReserve), ""],
    [t("教练配置", "Coaching Team"), `${model.foreignCoachCount}F + ${model.chineseCoachCount}C`, `${model.coachingHours}h/mo`],
    [t("课程月收入 (元)", "Monthly Coaching Revenue (RMB)"), Math.round(model.courseRevenue), `${inputs.courseRevenuePerHour}/h`],
    [
      t("订场月收入 (元)", "Monthly Rental Revenue (RMB)"),
      Math.round(model.rentalRevenue),
      `${Math.round(model.semiRentalHours + model.outdoorRentalHours + model.pickleballRentalHours)}h`,
    ],
    [t("成熟月总收入 (元)", "Mature Monthly Revenue (RMB)"), Math.round(model.revenue), ""],
    [t("土地月租 (元)", "Monthly Rent (RMB)"), Math.round(model.monthlyRent), ""],
    [t("教练课时成本 (元)", "Monthly Coach Pay (RMB)"), Math.round(model.coachCost), ""],
    [t("财务费用 (元/月)", "Monthly Finance Expense (RMB)"), Math.round(inputs.financeMonthly), ""],
    [t("前5年其他运营成本 (元)", "Years 1-5 Other Operating (RMB)"), Math.round(model.operatingOverhead), ""],
    [t("收款手续费 (元)", "Payment Fee (RMB)"), Math.round(model.paymentFee), `${inputs.paymentFeeRate}%`],
    [t("经营结余奖 (元)", "Operating Surplus Bonus (RMB)"), Math.round(model.coachBonus), `>${inputs.surplusFloor}`],
    [t("前5年成熟月净现金流 (元)", "Mature Monthly Net Cash Y1-5 (RMB)"), Math.round(model.net), `${formatNum(model.margin)}%`],
    [t("第6年起成熟月净现金流 (元)", "Mature Monthly Net Cash Y6+ (RMB)"), Math.round(model.futureNet), ""],
    [t("静态回本 (月)", "Static Payback (months)"), Number.isFinite(model.staticPayback) ? Number(model.staticPayback.toFixed(1)) : "N/A", ""],
    [t("含6个月爬坡实际回本 (月)", "Practical Payback w/ Ramp (months)"), Number.isFinite(model.practicalPayback) ? Number(model.practicalPayback.toFixed(1)) : "N/A", ""],
    [t("月保本营收线 (元)", "Monthly Break-Even Revenue (RMB)"), Number.isFinite(model.breakEvenMonthlyRevenue) ? Math.round(model.breakEvenMonthlyRevenue) : "N/A", ""],
    [],
    [
      t("年度", "Year"),
      t("年总收入 (元)", "Annual Revenue (RMB)"),
      t("教练课时成本 (元)", "Coach Pay (RMB)"),
      t("固定及运营成本 (元)", "Rent & Ops (RMB)"),
      t("手续费及结余奖 (元)", "Fees & Bonus (RMB)"),
      t("年度净现金流 (元)", "Annual Net Cash (RMB)"),
      t("期末累计现金 (元)", "Ending Cumulative Cash (RMB)"),
    ],
    ...model.yearlySummaries.map((y) => [
      `Y${y.year}`,
      Math.round(y.revenue),
      Math.round(y.coachCost),
      Math.round(y.fixedAndOps),
      Math.round(y.bonusAndFee),
      Math.round(y.netCash),
      Math.round(y.endingCumulativeCash),
    ]),
  ];

  return "\uFEFF" + rows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n");
}
