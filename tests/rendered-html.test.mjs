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

test("server-renders the tennis profit calculator", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>华漕四片室内网球场 · Bilingual Profit Calculator<\/title>/);
  assert.match(html, /输入经营参数/);
  assert.match(html, /预计实际回本周期/);
  assert.match(html, /75\.5 个月/);
  assert.match(html, /¥145,544/);
  assert.match(html, /按365天折算/);
  assert.match(html, /工程预算复核/);
  assert.match(html, /其他月成本明细/);
  assert.match(html, /4名教练课时结算/);
  assert.match(html, /4名教练课时结算月金额/);
  assert.match(html, /前往填写月成本明细/);
  assert.match(html, /浅蓝色金额框均可直接填写/);
  assert.match(html, /600小时 × 暂定200元/);
  assert.match(html, /6万元场租假设从哪里来/);
  assert.match(html, /English/);
  assert.match(html, /项目总启动资金/);
  assert.doesNotMatch(html, /Your site is taking shape|react-loading-skeleton/);
});

test("keeps the core assumptions and formula explicit", async () => {
  const calculator = await readFile(new URL("../app/calculator.tsx", import.meta.url), "utf8");
  const [packageJson, socialImage] = await Promise.all([
    readFile(new URL("../package.json", import.meta.url), "utf8"),
    readFile(new URL("../public/og.png", import.meta.url)),
  ]);

  assert.match(calculator, /rent: 145_544/);
  assert.match(calculator, /otherCosts: 166_760/);
  assert.match(calculator, /INITIAL_MONTHLY_COSTS/);
  assert.match(calculator, /updateCostInput/);
  assert.match(calculator, /isFixed/);
  assert.match(calculator, /4名教练课时结算/);
  assert.match(calculator, /股东运营值班补贴/);
  assert.match(calculator, /空调电费（全年均摊）/);
  assert.match(calculator, /待功率实测/);
  assert.match(calculator, /删除6,000元“基础电费”重复缓冲/);
  assert.match(calculator, /Where the RMB 60k Rental Assumption Comes From/);
  assert.match(calculator, /400 paid hours × RMB 150/);
  assert.match(calculator, /revenue: 360_000/);
  assert.match(calculator, /nonConstructionStartup: 1_080_000/);
  assert.match(calculator, /rentCashMonths: 6/);
  assert.match(calculator, /constructionBudget \+ rent \* DEFAULTS\.rentCashMonths/);
  assert.match(calculator, /const net = revenue - totalCosts/);
  assert.match(calculator, /2,400㎡ × 50元/);
  assert.match(packageJson, /"name": "huacao-court4-profit-calculator"/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);
  assert.ok(socialImage.length > 100_000);
});
