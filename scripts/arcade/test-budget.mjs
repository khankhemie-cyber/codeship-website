// Budget Quest (/ship-it/budget-quest/): every plan, free and class, is won by
// its reference solution at 3 stars; every starter earns 0 stars; the
// Overdraft Bug opens broken with a friendly stop; runaway loops stop; wrong
// plans get fewer stars. No browser.   node scripts/arcade/test-budget.mjs
import "../blocks/ts-resolve.mjs";
const B = await import("../../src/lib/games/budget.ts");
const { BUDGET_PAID_LEVELS } = await import("../../src/lib/games/paid/budget.ts");
const { guardLoops, countLines, friendlyError } = await import("../../src/lib/games/sandbox.ts");
const { FREE_LEVELS } = { FREE_LEVELS: 5 };
const { SOLUTIONS, WRONG } = await import("./solutions/budget.mjs");
const { BUDGET_FREE_LEVELS, BUDGET_CATALOG, simulateBudget, scoreBudget, payloadFor } = B;
const LEVELS = [...BUDGET_FREE_LEVELS, ...BUDGET_PAID_LEVELS];
const byId = (id) => LEVELS.find((l) => l.id === id);

let failed = 0, passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log(`ok    ${name}`); }
  catch (e) { failed++; console.log(`FAIL  ${name}\n      ${e.message}`); }
}
const assert = (c, m) => { if (!c) throw new Error(m); };
const eq = (a, b, m) => assert(JSON.stringify(a) === JSON.stringify(b), `${m}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
// The worker gets loop-guarded code and plain JSON, exactly like the page.
const play = (level, code) => {
  const lvl = JSON.parse(JSON.stringify(level));
  const res = simulateBudget(payloadFor(lvl, guardLoops(code)));
  return { res, score: scoreBudget(lvl, res, countLines(code)) };
};

test("10 plans, 5 free, catalog matches the real levels in play order", () => {
  eq(LEVELS.length, 10, "levels");
  eq(BUDGET_FREE_LEVELS.length, FREE_LEVELS, "free levels");
  eq(BUDGET_CATALOG.map((c) => [c.id, c.title, c.concept]), LEVELS.map((l) => [l.id, l.title, l.concept]), "catalog");
});

test("level data survives JSON (paid levels travel through the API)", () => {
  eq(JSON.parse(JSON.stringify(BUDGET_PAID_LEVELS)), BUDGET_PAID_LEVELS, "paid JSON round trip");
});

test("the runner is self-contained (it is stringified into a Web Worker)", () => {
  const fn = new Function(`return (${simulateBudget.toString()})`)();
  const res = fn(payloadFor(byId("first-payday"), guardLoops(SOLUTIONS["first-payday"])));
  eq(res.savings, 30, "savings from the stringified runner");
});

for (const l of LEVELS) {
  test(`${l.id}: reference solution wins with 3 stars`, () => {
    const code = SOLUTIONS[l.id];
    assert(code, "missing solution");
    const { res, score } = play(l, code);
    assert(!res.error, `error: ${res.error && friendlyError(res.error)}`);
    eq(score.stars, 3, `stars (lines ${countLines(code)}/${l.par}, rules ${JSON.stringify(score.rules)}, savings ${res.savings})`);
  });
  test(`${l.id}: starter earns 0 stars`, () => {
    eq(play(l, l.starter).score.stars, 0, "starter stars");
  });
  test(`${l.id}: has a hint, lesson, mission, tools and a reachable par`, () => {
    assert(l.hint && l.lesson && l.mission && l.example && l.tools.length, "content");
    assert(l.rules.length >= 1, "at least one ★★ rule");
    assert(l.goal.savings !== undefined || l.goal.buy, "goal");
  });
}

test("overdraft-bug opens broken: the starter stops with a friendly overdraft message", () => {
  const { res, score } = play(byId("overdraft-bug"), byId("overdraft-bug").starter);
  assert(res.error && res.error.stop === "early", `expected an early-spend stop, got ${JSON.stringify(res.error)}`);
  eq(score.stars, 0, "stars");
  // Fix only the order: the amounts are still wrong, so it overdraws in week 1.
  const half = play(byId("overdraft-bug"), `for (let i = 1; i <= 6; i++) {\n  payday();\n  spend(2, "bus");\n  save(4);\n}`).res;
  assert(half.error && half.error.stop === "overdraw", "second bug overdraws");
  assert(/Week 1/.test(friendlyError(half.error)) && /wallet only has 3/.test(friendlyError(half.error)), friendlyError(half.error));
});

test("an endless while loop stops with the loop guard", () => {
  const { res } = play(byId("how-many-weeks"), "while (true) {\n  wallet();\n}");
  eq(res.error && res.error.stop, "loop", "stop");
  assert(/never end/.test(friendlyError(res.error)), "friendly");
});

test("a while loop that never saves runs out of weeks (late) instead of hanging", () => {
  const { res } = play(byId("how-many-weeks"), byId("how-many-weeks").starter);
  eq(res.error && res.error.stop, "late", "stop");
});

test("earn() only allows the level's jobs at their real pay", () => {
  eq(play(byId("first-payday"), 'payday();\nearn(100, "chores");').res.error.stop, "job", "no jobs in level 1");
  eq(play(byId("chore-bonus"), 'payday();\npayday();\nearn(50, "chores");').res.error.stop, "job", "wrong amount");
});

test("typos get friendly messages", () => {
  const { res } = play(byId("first-payday"), "Payday();");
  assert(/Did you mean payday/.test(friendlyError(res.error, ["payday", "save"])), friendlyError(res.error, ["payday", "save"]));
});

for (const w of WRONG) {
  test(`${w.level}: wrong plan (${w.why}) gets ${w.stars} star(s)`, () => {
    eq(play(byId(w.level), w.code).score.stars, w.stars, "stars");
  });
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
