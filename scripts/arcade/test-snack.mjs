// Snack Detective: every case file (free and class) is won at 3 stars by its
// reference solution, every starter earns 0 stars, the Order Matters bug level
// opens broken (runs, but fails cases), hardcoding snack names misses the
// mystery-snack star, and runaway loops stop.   npm run test:arcade
import "../blocks/ts-resolve.mjs";
const { SNACK_FREE_LEVELS, SNACK_CATALOG, runSnack, scoreSnack, payloadFor, propertyWarnings } = await import("../../src/lib/games/snack.ts");
const { SNACK_PAID_LEVELS } = await import("../../src/lib/games/paid/snack.ts");
const { guardLoops, friendlyError } = await import("../../src/lib/games/sandbox.ts");
const FREE_LEVELS = 5;
const { SNACK_SOLUTIONS } = await import("./solutions/snack.mjs");

const LEVELS = [...SNACK_FREE_LEVELS, ...SNACK_PAID_LEVELS];
let failed = 0, passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log(`ok    ${name}`); }
  catch (e) { failed++; console.log(`FAIL  ${name}\n      ${e.message}`); }
}
const assert = (c, m) => { if (!c) throw new Error(m); };
const eq = (a, b, m) => assert(JSON.stringify(a) === JSON.stringify(b), `${m}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
// Same path as the page: guard loops, run (here inline instead of a worker), score.
// JSON round trip = what the paid levels go through on their way from the API.
const play = (level, code) => {
  const l = JSON.parse(JSON.stringify(level));
  const run = runSnack(payloadFor(l, guardLoops(code)));
  return { run, score: scoreSnack(l, run, code) };
};

test("17 levels (10 snack levels and the 7 Serving Maths levels), 5 free, catalog matches the real levels in order", () => {
  eq(LEVELS.length, 17, "levels");
  eq(SNACK_FREE_LEVELS.length, FREE_LEVELS, "free levels");
  eq(LEVELS.map((l) => [l.id, l.title, l.concept]), SNACK_CATALOG.map((c) => [c.id, c.title, c.concept]), "catalog");
  eq(new Set(LEVELS.map((l) => l.id)).size, 17, "unique ids");
});

test("level data is plain JSON and every level has visible and mystery cases", () => {
  for (const l of LEVELS) {
    eq(JSON.parse(JSON.stringify(l)), l, `${l.id} survives JSON`);
    const hidden = l.cases.filter((c) => c.hidden).length;
    const visible = l.cases.filter((c) => !c.hidden && !c.bonus).length;
    const serving = SNACK_CATALOG.find((c) => c.id === l.id)?.open;
    assert(serving ? visible >= 3 && visible <= 6 : visible >= 5 && visible <= 8, `${l.id}: ${visible} visible cases`);
    assert(hidden >= 2 && hidden <= 4, `${l.id}: ${hidden} mystery snacks`);
    assert(l.mission && l.lesson && l.example && l.hint && l.tools.length, `${l.id}: missing text`);
  }
});

for (const l of LEVELS) {
  test(`${l.id}: reference solution earns 3 stars`, () => {
    const code = SNACK_SOLUTIONS[l.id];
    assert(code, "no solution");
    const { run, score } = play(l, code);
    assert(!run.setupError, `setup error ${JSON.stringify(run.setupError)}`);
    const bad = score.checks.filter((c) => !c.pass).map((c) => c.note ?? JSON.stringify(c.error));
    eq(bad, [], "failing cases");
    eq(score.stars, 3, `stars (lines ${score.lines}, par ${l.par})`);
    eq(propertyWarnings(code), [], "no property warnings");
  });
  test(`${l.id}: starter earns 0 stars`, () => {
    const { run, score } = play(l, l.starter);
    eq(score.stars, 0, "stars");
    assert(!run.setupError, "starter should run without a syntax error");
  });
}

test("order-matters opens broken: runs cleanly but never says red", () => {
  const l = LEVELS.find((x) => x.id === "order-matters");
  const { run, score } = play(l, l.starter);
  assert(!run.setupError && run.results.every((r) => r.kind === "ok"), "starter runs without errors");
  assert(score.checks.some((c) => c.pass), "some cases already pass");
  assert(score.checks.some((c) => !c.pass && c.expect === '"red"'), "red cases fail");
});

test("hardcoding the visible snack names misses the mystery-snack star", () => {
  const l = LEVELS[0];
  const names = l.cases.filter((c) => !c.hidden && c.expect === "treat").map((c) => JSON.stringify(c.snack.name));
  const code = `function label(snack) {\n  if (${names.map((n) => `snack.name === ${n}`).join(" || ")}) {\n    return "treat";\n  }\n  return "snack";\n}`;
  const { score } = play(l, code);
  assert(score.visiblePass, "visible cases pass");
  assert(!score.hiddenPass, "mystery snacks must fail");
  eq(score.stars, 1, "stars");
});

test("helper level needs the helper to be called", () => {
  const l = LEVELS.find((x) => x.id === "helper-function");
  const code = `function isSugary(snack) {\n  return snack.sugar > 10;\n}\nfunction label(snack) {\n  // isSugary(snack) would be nice\n  if (snack.sugar > 10) {\n    return "sometimes";\n  }\n  return "anytime";\n}`;
  const { score } = play(l, code);
  eq(score.missing, ["isSugary"], "missing call");
  eq(score.stars, 0, "stars");
});

test("an infinite loop stops with the loop guard", () => {
  const l = LEVELS[0];
  const { run, score } = play(l, `function label(snack) {\n  while (true) {\n  }\n}`);
  assert(run.results.every((r) => r.kind === "error" && r.error.stop === "loop"), JSON.stringify(run.results[0]));
  eq(score.stars, 0, "stars");
  assert(/too many steps/.test(friendlyError(run.results[0].error)), "friendly loop message");
});

test("friendly notes: no return, number as text, misspelled property, syntax error, wrong name", () => {
  const l1 = LEVELS[0];
  let s = play(l1, `function label(snack) {\n  if (snack.sugar > 10) {\n    return "treat";\n  }\n}`).score;
  assert(s.checks.some((c) => /didn’t return anything/.test(c.note ?? "")), "missing return note");
  const l6 = LEVELS.find((x) => x.id === "snack-points");
  s = play(l6, `function points(snack) {\n  return "4";\n}`).score;
  assert(s.checks.some((c) => /Drop the quotes/.test(c.note ?? "")), "text vs number note");
  assert(/did you mean sugar/.test(propertyWarnings(`function label(snack) {\n  return snack.suger > 10;\n}`)[0] ?? ""), "suger warning");
  const r = play(l1, `function label(snack) {\n  if (snack.sugar > 10 {\n}`).run;
  assert(r.setupError && /Syntax|missing/i.test(friendlyError(r.setupError)), "syntax error");
  s = play(l1, `function Label(snack) {\n  return "snack";\n}`).score;
  assert(/can’t find a function called label/.test(s.checks[0].note), "wrong name note");
});

test("the runner still works after toString() (how runInWorker ships it)", () => {
  const shipped = new Function(`return (${runSnack.toString()});`)();
  const l = LEVELS[0];
  const run = shipped(payloadFor(l, guardLoops(SNACK_SOLUTIONS[l.id])));
  eq(scoreSnack(l, run, SNACK_SOLUTIONS[l.id]).stars, 3, "stars");
});

const SERVING = ["per-serving", "bracket-trap", "typed-input", "fair-shares", "average-score", "delivery-time", "how-far-off"];
test("Serving Maths: 7 levels open without finishing the one before, each with two mystery cases", () => {
  eq(SNACK_CATALOG.filter((c) => c.open).map((c) => c.id), SERVING, "open levels");
  for (const id of SERVING) {
    const l = LEVELS.find((x) => x.id === id);
    assert(l.cases.every((c) => Array.isArray(c.args)), `${id}: number cases take args`);
    assert(l.cases.filter((c) => c.hidden).length >= 2, `${id}: two hidden cases`);
  }
});
test("Serving Maths: the bonus case shows but does not cost or earn a star", () => {
  for (const id of ["per-serving", "typed-input", "fair-shares", "average-score", "delivery-time", "how-far-off"]) {
    const l = LEVELS.find((x) => x.id === id);
    assert(l.cases.some((c) => c.bonus), `${id}: has a bonus`);
  }
  const l = LEVELS.find((x) => x.id === "average-score");
  const { score } = play(l, `function average(a, b, c) {\n  return (a + b + c) / 3;\n}`);
  eq(score.checks.filter((c) => !c.pass).map((c) => c.bonus), [true], "only the bonus fails");
  eq(score.stars, 3, "no bonus, still 3 stars");
});
test("Serving Maths: hard-coding the shown answers misses the mystery cases", () => {
  const l = LEVELS.find((x) => x.id === "per-serving");
  const { score } = play(l, `function servingTotal(per, servings) {\n  if (per === 90) { return 270; }\n  if (per === 40) { return 0; }\n  return 500;\n}`);
  assert(score.visiblePass && !score.hiddenPass, "should pass shown cases only");
  eq(score.stars, 1, "stars");
});
test("Serving Maths: each starter bug is caught (brackets, text + number, wrong way round, no Number)", () => {
  const bad = {
    "bracket-trap": `function groupTotal(packs, loose, per) {\n  return packs + loose * per;\n}`,
    "typed-input": `function orderTotal(typed, per) {\n  return typed + per;\n}`,
    "delivery-time": `function deliveryTime(distance, speed) {\n  return speed / distance;\n}`,
    "how-far-off": `function error(measured, predicted) {\n  return predicted - measured;\n}\nfunction averageError(e1, e2, e3) {\n  return (e1 + e2 + e3) / 3;\n}`,
    "average-score": `function average(a, b, c) {\n  return a + b + c / 3;\n}`,
  };
  for (const [id, code] of Object.entries(bad)) {
    const l = LEVELS.find((x) => x.id === id);
    const { score } = play(l, code);
    assert(score.stars === 0, `${id} bug earned ${score.stars} stars`);
  }
  const l = LEVELS.find((x) => x.id === "fair-shares");
  const { score } = play(l, `function eachShare(snacks, friends) {\n  return snacks / friends;\n}\nfunction leftover(snacks, friends) {\n  return snacks % friends;\n}`);
  assert(score.checks.some((c) => !c.pass && /return/.test(c.note ?? "") || !c.pass), "decimals are not whole snacks");
  eq(score.stars, 0, "stars");
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
