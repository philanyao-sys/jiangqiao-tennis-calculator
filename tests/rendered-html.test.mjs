import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);
  return worker.fetch(
    new Request("http://localhost/", { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("server-renders the confirmed 8-mu 7-tennis + 1-pickleball calculator", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /江桥8亩网球场（7网球＋1匹克）/);
  assert.match(html, /8亩·7网球＋1匹克/);
  assert.match(html, /6片电动推拉棚半室内＋1片室外中央网球场＋1片匹克球场/);
  assert.match(html, /1片中央球场造价/);
  assert.match(html, /1片匹克球造价/);
  assert.match(html, /工区及公共配套建造/);
  assert.match(html, /运营方预算/);
  assert.match(html, /工商业综合电价/);
  assert.match(html, /每天开灯时长/);
  assert.match(html, /维护启用年份/);
  assert.match(html, /赛事活动净成本/);
  assert.match(html, /总占用6h：扣课时/);
  assert.match(html, /English/);
  assert.match(html, /敏感度/);
  assert.match(html, /累计现金流/);
  assert.match(html, /复制分享链接/);
  assert.match(html, /25\.6个月/);
  assert.match(html, /370\.7万元/);
  assert.match(html, /财务费用/);
  assert.doesNotMatch(html, /三方案对比|2片半室内|Your site is taking shape|chatgpt\.site/);
});

test("keeps confirmed-plan global assumptions explicit in model.ts", async () => {
  const modelSource = await readFile(new URL("../app/model.ts", import.meta.url), "utf8");
  assert.match(modelSource, /landMu: 8,/);
  assert.match(modelSource, /rentPerMuYear: 80_000/);
  assert.match(modelSource, /halfCourts: 6/);
  assert.match(modelSource, /outdoorCourts: 1/);
  assert.match(modelSource, /pickleballCourts: 1/);
  assert.match(modelSource, /publicAreaBuild: 600_000/);
  assert.match(modelSource, /operatingReserve: 0/);
  assert.match(modelSource, /financeMonthly: 5_500/);
  assert.match(modelSource, /semiWeekdayDay: 120/);
  assert.match(modelSource, /semiWeekdayEvening: 230/);
  assert.match(modelSource, /foreignCoachCount: 2/);
  assert.match(modelSource, /foreignHours: 170/);
  assert.match(modelSource, /chineseHours: 30/);
  assert.match(modelSource, /courseRevenuePerHour: 500/);
  assert.match(modelSource, /tennisCourtCount - foreignCoachCount/);
  assert.match(modelSource, /equipmentAnnual: 175_000/);
  assert.match(modelSource, /maintenanceAnnual: 100_000/);
  assert.match(modelSource, /maintenanceStartYear: 6/);
  assert.match(modelSource, /eventsAnnual: 0/);
  assert.match(modelSource, /lampsPerCourt: 10/);
  assert.match(modelSource, /lampPowerWatts: 300/);
  assert.match(modelSource, /lightHoursPerDay: 5/);
  assert.match(modelSource, /electricityRate: 1\.2/);
  assert.match(modelSource, /RAMP_FACTORS/);
});
