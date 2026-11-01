import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);
  return worker.fetch(new Request("http://localhost/", { headers: { accept: "text/html" } }), { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } }, { waitUntil() {}, passThroughOnException() {} });
}

test("server-renders the confirmed eight-mu seven-court calculator", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /江桥8亩7片网球场/);
  assert.match(html, /8亩·7片场/);
  assert.match(html, /4片半室内＋3片全室外/);
  assert.match(html, /3片室外总造价/);
  assert.match(html, /公共区域建造/);
  assert.match(html, /6名中教各60小时/);
  assert.match(html, /总占用6h：扣课时/);
  assert.match(html, /English/);
  assert.doesNotMatch(html, /三方案对比|2片半室内|Your site is taking shape/);
});

test("keeps confirmed-plan assumptions explicit", async () => {
  const calculator = await readFile(new URL("../app/calculator.tsx", import.meta.url), "utf8");
  assert.match(calculator, /landMu: 8/);
  assert.match(calculator, /rentPerMuYear: 80_000/);
  assert.match(calculator, /halfCourtBuild: 450_000/);
  assert.match(calculator, /outdoorTotalBuild: 300_000/);
  assert.match(calculator, /publicAreaBuild: 600_000/);
  assert.match(calculator, /operatingReserve: 1_400_000/);
  assert.match(calculator, /halfCourts: 4, outdoorCourts: 3/);
  assert.match(calculator, /foreignHours: 150/);
  assert.match(calculator, /chineseHours: 60/);
  assert.match(calculator, /scenario\.halfCourts \* inputs\.halfCourtBuild/);
  assert.match(calculator, /courtConstruction \+ inputs\.publicAreaBuild/);
  assert.match(calculator, /RAMP_FACTORS/);
});
