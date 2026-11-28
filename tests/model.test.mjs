import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULTS,
  SENSITIVITY_COURSE_PRICES,
  SENSITIVITY_DAILY_HOURS,
  buildSensitivityMatrix,
  buildSummaryCsv,
  computeModel,
  decodeStateFromSearch,
  encodeStateToSearch,
} from "../app/model.ts";

test("computes exact confirmed global baseline KPIs", () => {
  const model = computeModel(DEFAULTS, true);

  assert.equal(model.tennisCourtCount, 7);
  assert.equal(model.pickleballCourts, 1);
  assert.equal(model.courtCount, 8);
  assert.equal(model.foreignCoachCount, 2);
  assert.equal(model.chineseCoachCount, 5);
  assert.equal(model.initialInvestment, 3_707_000);
  assert.equal(model.coachingHours, 490);
  assert.equal(model.courseRevenue, 245_000);
  assert.equal(Math.round(model.rentalRevenue), 155_043);
  assert.equal(Math.round(model.revenue), 400_043);
  assert.equal(model.coachCost, 118_000);
  assert.equal(Math.round(model.operatingOverhead), 55_036);
  assert.equal(Math.round(model.net), 161_447);
  assert.equal(Math.ceil(model.staticPayback * 10) / 10, 23);
  assert.equal(Math.ceil(model.practicalPayback * 10) / 10, 25.6);
  assert.equal(Math.round(model.futureNet), 153_946);
  assert.equal(model.timeline.length, 72);
  assert.equal(model.rampMonths.length, 6);
  assert.equal(model.yearlySummaries.length, 6);
  assert.equal(model.coachingExceedsTarget, false);
});

test("responds accurately to maintenance start year and coaching deduction toggle", () => {
  const baseline = computeModel(DEFAULTS, true);
  const earlyMaint = computeModel({ ...DEFAULTS, maintenanceStartYear: 1 }, true);
  assert.ok(earlyMaint.practicalPayback > baseline.practicalPayback);

  const noDeduct = computeModel(DEFAULTS, false);
  assert.ok(noDeduct.rentalRevenue > baseline.rentalRevenue);
  assert.ok(noDeduct.net > baseline.net);
});

test("round-trips URL search parameters and clamps invalid inputs", () => {
  assert.equal(encodeStateToSearch(DEFAULTS, true, "zh"), "");

  const custom = {
    ...DEFAULTS,
    courseRevenuePerHour: 600,
    operatingReserve: 300_000,
    foreignCoachCount: 3,
    pickleballCourts: 2,
  };
  const search = encodeStateToSearch(custom, false, "en");
  assert.ok(search.startsWith("?"));

  const decoded = decodeStateFromSearch(search);
  assert.equal(decoded.hasOverrides, true);
  assert.equal(decoded.lang, "en");
  assert.equal(decoded.deductCoaching, false);
  assert.equal(decoded.inputs.courseRevenuePerHour, 600);
  assert.equal(decoded.inputs.operatingReserve, 300_000);
  assert.equal(decoded.inputs.foreignCoachCount, 3);
  assert.equal(decoded.inputs.pickleballCourts, 2);

  const clamped = decodeStateFromSearch("?cr=-500&es=200&msy=0&od=99&deduct=0");
  assert.equal(clamped.inputs.courseRevenuePerHour, 0);
  assert.equal(clamped.inputs.eveningShare, 100);
  assert.equal(clamped.inputs.maintenanceStartYear, 1);
  assert.equal(clamped.inputs.operatingDays, 31);
  assert.equal(clamped.deductCoaching, false);
});

test("builds 6x5 sensitivity matrix with monotonic payback improvements", () => {
  const matrix = buildSensitivityMatrix(DEFAULTS, true);
  assert.equal(matrix.length, SENSITIVITY_COURSE_PRICES.length);
  assert.equal(matrix[0].length, SENSITIVITY_DAILY_HOURS.length);

  let currentCount = 0;
  for (const row of matrix) {
    for (let c = 1; c < row.length; c++) {
      assert.ok(row[c].practicalPayback <= row[c - 1].practicalPayback);
    }
    for (const cell of row) {
      if (cell.isCurrent) currentCount++;
    }
  }
  assert.equal(currentCount, 1);

  for (let r = 1; r < matrix.length; r++) {
    assert.ok(matrix[r][2].practicalPayback < matrix[r - 1][2].practicalPayback);
  }
});

test("exports UTF-8 BOM CSV with 6-year rows", () => {
  const model = computeModel(DEFAULTS, true);
  const csv = buildSummaryCsv(DEFAULTS, model, "zh");
  assert.ok(csv.startsWith("\uFEFF"));
  assert.match(csv, /3707000/);
  assert.match(csv, /财务费用 \(元\/月\),5500/);
  assert.match(csv, /490h\/mo/);
  assert.match(csv, /Y1,/);
  assert.match(csv, /Y6,/);
});
