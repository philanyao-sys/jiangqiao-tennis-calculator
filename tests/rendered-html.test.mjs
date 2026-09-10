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
  assert.match(html, /23\.7 个月/);
  assert.match(html, /¥145,544/);
  assert.match(html, /按365天折算/);
  assert.match(html, /工程预算复核/);
  assert.match(html, /批注后控制数/);
  assert.match(html, /106 万元/);
  assert.match(html, /按图片批注共调减19万元/);
  assert.match(html, /其他月成本明细/);
  assert.match(html, /4名教练课时结算/);
  assert.match(html, /教练月总课时（可修改）/);
  assert.match(html, /教练课时结算单价/);
  assert.match(html, /团课课时占比/);
  assert.match(html, /团课每人收费/);
  assert.match(html, /私教收入/);
  assert.match(html, /团课收入/);
  assert.match(html, /42 万元/);
  assert.match(html, /收钱吧扫码手续费/);
  assert.match(html, /教练经营结余奖/);
  assert.match(html, /¥145,539/);
  assert.match(html, /公式联动/);
  assert.match(html, /前往填写月成本明细/);
  assert.match(html, /教练结算、收钱吧手续费及经营结余奖同步联动/);
  assert.match(html, /课程与场租收入模型/);
  assert.match(html, /满日单片收入/);
  assert.match(html, /冗余折减/);
  assert.match(html, /MJ Tennis数据口径仍需确认/);
  assert.match(html, /English/);
  assert.match(html, /项目总启动资金/);
  assert.match(html, /AI起草中英股东协议、章程、归属、回购及控制权文件/);
  assert.match(html, /开业摄影、短视频、物料及内容制作/);
  assert.match(html, /用户决定取消；由团队和AI自行完成/);
  assert.match(html, /80万元运营资金储备如何理解/);
  assert.match(html, /覆盖当前全部月成本/);
  assert.match(html, /2\.3/);
  assert.doesNotMatch(html, /Your site is taking shape|react-loading-skeleton/);
});

test("keeps the core assumptions and formula explicit", async () => {
  const calculator = await readFile(new URL("../app/calculator.tsx", import.meta.url), "utf8");
  const [packageJson, socialImage] = await Promise.all([
    readFile(new URL("../package.json", import.meta.url), "utf8"),
    readFile(new URL("../public/og.png", import.meta.url)),
  ]);

  assert.match(calculator, /rent: 145_544/);
  assert.match(calculator, /otherCosts: 201_817/);
  assert.match(calculator, /INITIAL_MONTHLY_COSTS/);
  assert.match(calculator, /updateCostInput/);
  assert.match(calculator, /isFixed/);
  assert.match(calculator, /4名教练课时结算/);
  assert.match(calculator, /股东运营值班补贴/);
  assert.match(calculator, /空调电费（全年均摊）/);
  assert.match(calculator, /待功率实测/);
  assert.match(calculator, /本轮已按最新沟通口径联动/);
  assert.match(calculator, /Coaching & Court-rental Revenue Model/);
  assert.match(calculator, /courtDayRevenue: 1_050/);
  assert.match(calculator, /redundancyRate: 10/);
  assert.match(calculator, /coachHourlyPay: 250/);
  assert.match(calculator, /groupClassShare: 50/);
  assert.match(calculator, /groupStudentPrice: 300/);
  assert.match(calculator, /groupSize: 6/);
  assert.match(calculator, /groupSessionHours: 2/);
  assert.match(calculator, /groupSessions \* groupStudentPrice \* groupSize/);
  assert.match(calculator, /paymentFeeRate: 0\.6/);
  assert.match(calculator, /surplusFloor: 54_000/);
  assert.match(calculator, /calculateCoachBonus/);
  assert.match(calculator, /coachingHours \* coachHourlyPay/);
  assert.match(calculator, /totalCourtHours - coachingHours/);
  assert.match(calculator, /courseRevenue \+ rentalRevenue/);
  assert.match(calculator, /setConstructionBudget\(1_060_000\)/);
  assert.match(calculator, /cost: 160_000/);
  assert.match(calculator, /cost: 185_000/);
  assert.match(calculator, /operatingReserve: 800_000/);
  assert.match(calculator, /refundReserve: 100_000/);
  assert.match(calculator, /STARTUP_COST_GROUPS/);
  assert.match(calculator, /companySetupTotal \+ openingTotal \+ operatingReserve/);
  assert.match(calculator, /rentCashMonths: 6/);
  assert.match(calculator, /constructionBudget \+ rent \* DEFAULTS\.rentCashMonths \+ nonConstructionStartup/);
  assert.match(calculator, /const net = revenue - totalCosts/);
  assert.match(calculator, /2,400㎡ × 50元/);
  assert.match(packageJson, /"name": "huacao-court4-profit-calculator"/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);
  assert.ok(socialImage.length > 100_000);
});
