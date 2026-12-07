// Style Station: every level (free and class) is won by its reference solution
// at 3 stars, no level starts matched, the bug-fix level opens broken, every
// solution uses only that level's chips, and an unneeded rule costs the
// clean-code star. No browser.   node scripts/arcade/test-style.mjs
import "../blocks/ts-resolve.mjs";
const S = await import("../../src/lib/games/style.ts");
const { STYLE_PAID_LEVELS } = await import("../../src/lib/games/paid/style.ts");
const { STYLE_SOLUTIONS } = await import("./solutions/style.mjs");
const { STYLE_FREE_LEVELS, STYLE_CATALOG, scoreStyle, ruleProblem, ruleStatus, ALLOWED, PARTS } = S;
const LEVELS = [...STYLE_FREE_LEVELS, ...STYLE_PAID_LEVELS];

let failed = 0, passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log(`ok    ${name}`); }
  catch (e) { failed++; console.log(`FAIL  ${name}\n      ${e.message}`); }
}
const assert = (c, m) => { if (!c) throw new Error(m); };
const eq = (a, b, m) => assert(JSON.stringify(a) === JSON.stringify(b), `${m}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

test("10 levels, 5 free, catalog matches the real levels in order", () => {
  eq(LEVELS.length, 10, "levels");
  eq(STYLE_FREE_LEVELS.length, 5, "free levels");
  eq(LEVELS.map(({ id, title, concept }) => ({ id, title, concept })), STYLE_CATALOG, "catalog");
});

test("level data is plain JSON (it travels through the API)", () => {
  eq(JSON.parse(JSON.stringify(STYLE_PAID_LEVELS)), STYLE_PAID_LEVELS, "paid levels round-trip");
});

for (const l of LEVELS) {
  const sol = STYLE_SOLUTIONS[l.id];
  test(`${l.id}: reference solution matches the plan with 3 stars`, () => {
    assert(sol, "missing solution");
    const s = scoreStyle(l, sol.rules, sol.list ?? l.listStart ?? [], 1);
    assert(s.match, `does not match: ${s.diffs.join(", ")}`);
    eq(s.stars, 3, "stars");
  });
  test(`${l.id}: starting state does not match yet`, () => {
    const s = scoreStyle(l, l.start, l.listStart ?? [], 1);
    assert(!s.match && s.stars === 0, "starts already solved");
  });
  test(`${l.id}: plan rules are valid and every chip used exists in the level palette`, () => {
    for (const r of l.target) assert(!ruleProblem(r), `bad target rule ${JSON.stringify(r)}`);
    for (const r of sol.rules) {
      assert(l.parts.includes(r.sel), `part ${r.sel} not offered`);
      assert(l.props.includes(r.prop), `property ${r.prop} not offered`);
      assert((l.values[r.prop] ?? []).includes(r.value), `value ${r.prop}: ${r.value} not offered`);
    }
    for (const [prop, vals] of Object.entries(l.values)) {
      assert(l.props.includes(prop), `values for unoffered property ${prop}`);
      for (const v of vals) assert(ALLOWED[prop].includes(v), `${prop}: ${v} not whitelisted`);
    }
    for (const p of l.parts) assert(PARTS.includes(p), `unknown part ${p}`);
    if (sol.list) {
      assert(l.listEditable || JSON.stringify(sol.list) === JSON.stringify(l.listStart), "list not editable but must change");
      const ids = (l.items ?? []).map((i) => i.id);
      for (const id of sol.list) assert(ids.includes(id), `list item ${id} not offered`);
    }
    if (l.listTarget) assert(l.items && l.listTarget.every((id) => l.items.some((i) => i.id === id)), "list target items exist");
  });
  test(`${l.id}: an extra unneeded rule loses the clean-code star; slow checking loses the checks star`, () => {
    const first = sol.rules[0];
    const other = l.values[first.prop].find((v) => v !== first.value);
    const extra = [{ ...first, value: other }, ...sol.rules];
    const s = scoreStyle(l, extra, sol.list ?? l.listStart ?? [], 1);
    assert(s.match, "an overridden extra rule should still match");
    eq([s.clean, s.stars], [false, 2], "clean / stars");
    eq(scoreStyle(l, sol.rules, sol.list ?? l.listStart ?? [], 4).stars, 2, "stars after 4 checks");
  });
}

test("style-bugs opens broken: misspelled property, missing value, wrong part", () => {
  const l = LEVELS.find((x) => x.id === "style-bugs");
  eq(l.start.map(ruleProblem), ["property", "value", null], "problems");
  eq(ruleStatus(l.start), ["broken", "broken", "ok"], "status");
  const s = scoreStyle(l, l.start, [], 1);
  eq(s.skipped, 2, "skipped rules");
  assert(s.diffs.includes("p") && s.diffs.includes("h1") && s.diffs.includes("body"), `diffs ${s.diffs}`);
  assert(!l.target.some((r) => r.sel === "p"), "p border is the wrong-part bug");
});

test("list order matters", () => {
  const l = LEVELS.find((x) => x.id === "crew-list");
  const s = scoreStyle(l, STYLE_SOLUTIONS["crew-list"].rules, ["robo", "nova", "luna"], 1);
  assert(!s.match && s.diffs.includes("ul"), "wrong order should not match");
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
