// Prompt Pilot: every mission (free and class) is well formed, the catalog matches the levels, and the
// "Keep It Private" level sorts 6 facts, spots the sentence that shares too much, and asks why a fact
// stays private. No browser.   node scripts/arcade/test-prompt.mjs
import "../blocks/ts-resolve.mjs";
const P = await import("../../src/lib/games/prompt.ts");
const { PROMPT_PAID_LEVELS } = await import("../../src/lib/games/paid/prompt.ts");
const { PROMPT_FREE_LEVELS, PROMPT_CATALOG } = P;
const LEVELS = [...PROMPT_FREE_LEVELS, ...PROMPT_PAID_LEVELS];

let failed = 0, passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log(`ok    ${name}`); }
  catch (e) { failed++; console.log(`FAIL  ${name}\n      ${e.message}`); }
}
const assert = (c, m) => { if (!c) throw new Error(m); };

test("11 missions, 5 free, and the catalog lists them in order", () => {
  assert(LEVELS.length === 11 && PROMPT_FREE_LEVELS.length === 5, `${LEVELS.length} levels`);
  assert(JSON.stringify(LEVELS.map((l) => l.id)) === JSON.stringify(PROMPT_CATALOG.map((c) => c.id)), "catalog order");
});
for (const l of LEVELS) {
  test(`${l.id}: every step is well formed`, () => {
    assert(l.steps.length > 0, "no steps");
    for (const s of l.steps) {
      if (s.kind === "choose") assert(s.options.some((o) => o.good), "needs a good option");
      if (s.kind === "sort") assert(s.items.length >= 2 && s.items.every((i) => i.bin === 0 || i.bin === 1) && s.items.some((i) => i.bin === 0) && s.items.some((i) => i.bin === 1), "sort needs both bins");
      if (s.kind === "spot") assert(s.wrong >= 0 && s.wrong < s.astro.length, "spot index");
      if (s.kind === "build") assert(s.answers.length === s.slots.length + 1, "build answers");
    }
  });
}
test("Keep It Private: sort 6 facts (Core), spot the page that shares too much (Level up), explain why (Boss)", () => {
  const l = PROMPT_PAID_LEVELS.find((x) => x.id === "keep-it-private");
  assert(l, "missing");
  assert(l.steps.map((s) => s.kind).join() === "sort,spot,choose", "steps");
  assert(l.steps[0].items.length === 6, "6 facts");
  const private_ = l.steps[0].items.filter((i) => i.bin === 1).map((i) => i.text).join(" ");
  assert(/address|live/i.test(private_) && /password/i.test(private_) && /phone/i.test(private_), "private facts");
  assert(/live|address/i.test(l.steps[1].astro[l.steps[1].wrong]), "the spot sentence shares where the child lives");
  assert(l.steps[2].options.filter((o) => o.good).length === 1, "one good reason");
});
test("no 'clap' in learner text, and the source coding tool is never named", () => {
  const text = JSON.stringify(LEVELS);
  assert(!/clap/i.test(text), "clap");
  assert(!/claude/i.test(text), "tool name");
});
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
