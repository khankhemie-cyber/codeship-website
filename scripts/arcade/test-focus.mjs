// Focus Lab: every gadget (free and class) is won at 3 stars by its reference
// solution, every starter is unfinished (no stars), the bug-hunt starter runs
// but is broken, runaway loops stop, and wrong answers lose stars.
// No browser.   node scripts/arcade/test-focus.mjs
import "../blocks/ts-resolve.mjs";
const F = await import("../../src/lib/games/focus.ts");
const { FOCUS_PAID_LEVELS } = await import("../../src/lib/games/paid/focus.ts");
const { guardLoops, countLines, friendlyError } = await import("../../src/lib/games/sandbox.ts");
const { FOCUS_SOLUTIONS, FOCUS_WRONG } = await import("./solutions/focus.mjs");
const { FOCUS_FREE_LEVELS, FOCUS_CATALOG, runFocus, focusPayload, focusScripts, scoreFocus } = F;
const LEVELS = [...FOCUS_FREE_LEVELS, ...FOCUS_PAID_LEVELS];

let failed = 0, passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log(`ok    ${name}`); }
  catch (e) { failed++; console.log(`FAIL  ${name}\n      ${e.message}`); }
}
const assert = (c, m) => { if (!c) throw new Error(m); };
const eq = (a, b, m) => assert(JSON.stringify(a) === JSON.stringify(b), `${m}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

function play(level, code) {
  // Same path as the page: guard loops, JSON round trip (worker boundary), score.
  const runs = JSON.parse(JSON.stringify(runFocus(focusPayload(level, guardLoops(code)))));
  return scoreFocus(level, runs, countLines(code));
}

test("11 levels (10 gadgets and Launch Guard), 5 free, catalog matches play order", () => {
  eq(LEVELS.length, 11, "levels");
  eq(FOCUS_FREE_LEVELS.length, 5, "free levels");
  eq(LEVELS.map((l) => [l.id, l.title, l.concept]), FOCUS_CATALOG.map((c) => [c.id, c.title, c.concept]), "catalog");
});

test("level data is plain JSON (paid levels travel through the API)", () => {
  for (const l of LEVELS) eq(JSON.parse(JSON.stringify(l)), l, l.id);
});

test("every test only presses buttons the gadget has", () => {
  for (const l of LEVELS) {
    const ids = l.buttons.map((b) => b.id);
    for (const t of [...l.tests, l.bonus]) for (const e of t.events) assert(ids.includes(e), `${l.id}: ${t.name} presses unknown ${e}`);
  }
});

for (const l of LEVELS) {
  test(`${l.id}: reference solution earns 3 stars (par ${l.par})`, () => {
    const code = FOCUS_SOLUTIONS[l.id];
    assert(code, "no solution");
    const s = play(l, code);
    assert(!s.error, `error: ${JSON.stringify(s.error)}`);
    eq(s.results.map((r) => r.note), s.results.map(() => ""), "tests");
    assert(s.bonus.pass, `bonus: ${s.bonus.note}`);
    assert(countLines(code) <= l.par, `${countLines(code)} lines > par ${l.par}`);
    eq(s.stars, 3, "stars");
  });
  test(`${l.id}: starter is unfinished (0 stars)`, () => {
    eq(play(l, l.starter).stars, 0, "starter stars");
  });
}

test("bug hunt starter runs, but is broken", () => {
  const bug = LEVELS.filter((l) => l.bugHunt);
  eq(bug.map((l) => l.id), ["gadget-bugs"], "bug levels");
  for (const l of bug) {
    const runs = runFocus(focusPayload(l, guardLoops(l.starter), [[]]));
    assert(!runs[0].error, `setup errored: ${JSON.stringify(runs[0].error)}`);
    const s = play(l, l.starter);
    eq(s.stars, 0, "stars");
    assert(s.results.some((r) => !r.pass), "some test fails");
  }
});

test("wrong answers lose stars", () => {
  for (const [id, code, max] of FOCUS_WRONG) {
    const l = LEVELS.find((x) => x.id === id);
    const s = play(l, code);
    assert(s.stars <= max, `${id}: got ${s.stars} stars, max ${max}`);
  }
});

test("infinite loops stop with a friendly message", () => {
  const l = FOCUS_FREE_LEVELS[0];
  const runs = runFocus(focusPayload(l, guardLoops("while (true) {\n}\n"), [[]]));
  eq(runs[0].error?.stop, "loop", "stop");
  assert(/loop/.test(friendlyError(runs[0].error)), "message");
  const l4 = FOCUS_FREE_LEVELS[3];
  const r2 = runFocus(focusPayload(l4, guardLoops('let tasks = 0;\nfunction addTask() {\n  for (let i = 0; i >= 0; i++) {\n  }\n}\non("plus", addTask);\n'), [["plus"]]));
  eq(r2[0].error?.stop, "loop", "loop inside an event handler");
});

test("wiring mistakes get friendly errors", () => {
  const l = FOCUS_FREE_LEVELS[2];
  const typo = runFocus(focusPayload(l, 'function go() {}\non("strat", go);\n', [[]]))[0];
  eq(typo.error?.stop, "event", "unknown button");
  assert(friendlyError(typo.error).includes('no "strat" button'), friendlyError(typo.error));
  const called = runFocus(focusPayload(l, 'function go() {}\non("start", go());\n', [[]]))[0];
  assert(friendlyError(called.error).includes("no ()"), friendlyError(called.error));
  const unwired = runFocus(focusPayload(l, 'display("hi");\n', [["start"]]))[0];
  eq(unwired.unwired, ["start"], "unwired press recorded");
  const constErr = runFocus(focusPayload(l, "const a = 1;\na = 2;\n", [[]]))[0];
  assert(/const/.test(friendlyError(constErr.error)), friendlyError(constErr.error));
});

test("student code cannot reach the network or the worker", () => {
  const l = FOCUS_FREE_LEVELS[0];
  const r = runFocus(focusPayload(l, 'display(typeof fetch + "," + typeof postMessage + "," + typeof self);\n', [[]]))[0];
  eq(r.screens[0], "undefined,undefined,undefined", "shadowed");
});

test("runner is self-contained (works after toString, like the worker)", () => {
  const rebuilt = new Function(`return (${runFocus.toString()})`)();
  const l = LEVELS.find((x) => x.id === "habit-tracker");
  const runs = rebuilt(focusPayload(l, guardLoops(FOCUS_SOLUTIONS[l.id])));
  eq(scoreFocus(l, runs, countLines(FOCUS_SOLUTIONS[l.id])).stars, 3, "stars");
  void focusScripts;
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
