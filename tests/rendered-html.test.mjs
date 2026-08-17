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
  assert.match(html, /<title>两片室内网球场 · 盈亏计算器<\/title>/);
  assert.match(html, /输入经营参数/);
  assert.match(html, /预计静态回本周期/);
  assert.match(html, /16\.3 个月/);
  assert.match(html, /月经营现金流/);
  assert.doesNotMatch(html, /Your site is taking shape|react-loading-skeleton/);
});

test("keeps the core assumptions and formula explicit", async () => {
  const calculator = await readFile(new URL("../app/calculator.tsx", import.meta.url), "utf8");
  const packageJson = await readFile(new URL("../package.json", import.meta.url), "utf8");

  assert.match(calculator, /rent: 35_000/);
  assert.match(calculator, /otherCosts: 135_000/);
  assert.match(calculator, /revenue: 300_000/);
  assert.match(calculator, /initialInvestment: 2_110_000/);
  assert.match(calculator, /rentCashMonths: 6/);
  assert.match(calculator, /\(rent - DEFAULTS\.rent\) \* DEFAULTS\.rentCashMonths/);
  assert.match(calculator, /const net = revenue - totalCosts/);
  assert.match(packageJson, /"name": "court2-profit-calculator"/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);
});
