import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);
  return worker.fetch(new Request("http://localhost/", { headers: { accept: "text/html" } }), { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } }, { waitUntil() {}, passThroughOnException() {} });
}

test("server-renders the Jiangqiao three-scenario calculator", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /江桥网球场三方案/);
  assert.match(html, /4片半室内/);
  assert.match(html, /2片半室内/);
  assert.match(html, /2片半室内＋2片室外/);
  assert.match(html, /外教月课时/);
  assert.match(html, /中教课时费/);
  assert.match(html, /总占用6h：扣课时/);
  assert.match(html, /三方案对比/);
  assert.match(html, /English/);
  assert.doesNotMatch(html, /Your site is taking shape|react-loading-skeleton/);
});

test("keeps the core formulas and assumptions explicit", async () => {
  const calculator = await readFile(new URL("../app/calculator.tsx", import.meta.url), "utf8");
  assert.match(calculator, /landMu: 4\.5/);
  assert.match(calculator, /rentPerMuYear: 80_000/);
  assert.match(calculator, /halfCourtBuild: 510_000/);
  assert.match(calculator, /outdoorPairBuild: 200_000/);
  assert.match(calculator, /scenarioOperatingReserve = inputs\.operatingReserve \* scenario\.landRatio/);
  assert.match(calculator, /foreignHours: 150/);
  assert.match(calculator, /foreignPay: 250/);
  assert.match(calculator, /chineseHours: 60/);
  assert.match(calculator, /chinesePay: 220/);
  assert.match(calculator, /rentalHoursPerCourtDay: 6/);
  assert.match(calculator, /eveningShare: 50/);
  assert.match(calculator, /scenario\.halfCourts \* monthlyHoursPerCourt - \(deductCoaching/);
  assert.match(calculator, /RAMP_FACTORS/);
  assert.match(calculator, /calculateCoachBonus/);
});
