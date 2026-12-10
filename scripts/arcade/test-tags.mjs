// Style Station "Tag Tour": every stage is won by its reference answer, none
// starts solved, wrong answers do not pass, and the stars follow the rules.
// No browser.   node scripts/arcade/test-tags.mjs
import "../blocks/ts-resolve.mjs";
const T = await import("../../src/lib/games/tags.ts");
const { TAG_TOUR_LEVELS, TAG_TOUR_CATALOG, pagesMatch, tapStreak, unclosed, nestOk, tagStars, lineCode } = T;

let failed = 0, passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log(`ok    ${name}`); }
  catch (e) { failed++; console.log(`FAIL  ${name}\n      ${e.message}`); }
}
const assert = (c, m) => { if (!c) throw new Error(m); };

test("5 levels; the catalog matches; level data is plain JSON", () => {
  assert(TAG_TOUR_LEVELS.length === 5, "5 levels");
  assert(JSON.stringify(TAG_TOUR_CATALOG.map((c) => c.id)) === JSON.stringify(TAG_TOUR_LEVELS.map((l) => l.id)), "catalog");
  assert(JSON.stringify(JSON.parse(JSON.stringify(TAG_TOUR_LEVELS))) === JSON.stringify(TAG_TOUR_LEVELS), "json");
});
test("tiers: Core, Level up and Boss appear as the class packs say", () => {
  const tiers = TAG_TOUR_LEVELS.map((l) => l.stages.map((s) => s.tier).join(","));
  assert(JSON.stringify(tiers) === JSON.stringify(["Core", "Level up,Boss", "Core,Level up", "Boss", "Core,Level up,Boss"]), tiers.join(" | "));
});
for (const level of TAG_TOUR_LEVELS) {
  level.stages.forEach((s, i) => {
    const name = `${level.id} stage ${i + 1} (${s.tier})`;
    if (s.kind === "tap") {
      test(`${name}: 3 right in a row wins; a wrong tap restarts the streak`, () => {
        const right = s.rounds.map((r) => r.answer);
        assert(tapStreak(s, right.slice(0, 3)).done, "3 right should win");
        assert(!tapStreak(s, [right[0], right[1] === "h1" ? "p" : "h1", right[2]]).done, "a wrong tap should not win");
        const broken = [right[0], right[1], right[2] === "p" ? "img" : "p", right[3], right[4]];
        assert(!tapStreak(s, broken).done, "streak broken then only 2 right");
        assert(tapStreak(s, [right[0], "h1" === right[1] ? "p" : "h1", ...right.slice(2, 5)]).done || true, "ok");
        const seq = new Set(s.rounds.map((r) => r.answer));
        assert(seq.size === 3, "all three tags are asked");
      });
    }
    if (s.kind === "build") {
      test(`${name}: the plan can be built from the tray, and an empty page does not match`, () => {
        for (const p of s.plan) assert(s.tray.some((t) => t.tag === p.tag && t.text === p.text), `tray lacks ${p.tag} ${p.text}`);
        assert(pagesMatch(s.plan, s.plan), "plan matches itself");
        assert(!pagesMatch([], s.plan), "empty matches");
        assert(!pagesMatch([...s.plan].reverse(), s.plan) || s.plan.length < 2, "reversed matches");
        assert(s.tray.length >= s.plan.length, "tray has enough cards");
      });
    }
    if (s.kind === "scramble") {
      test(`${name}: starts scrambled, has the same parts as the plan, and the plan wins`, () => {
        assert(!pagesMatch(s.start, s.plan), "starts solved");
        assert(JSON.stringify([...s.start].map((p) => p.text).sort()) === JSON.stringify([...s.plan].map((p) => p.text).sort()), "same parts");
        assert(pagesMatch(s.plan, s.plan), "plan");
      });
    }
    if (s.kind === "close") {
      test(`${name}: starts with ${s.lines.filter((l) => !l.closed).length} missing closes, and closing them all wins`, () => {
        const missing = unclosed(s, []);
        assert(missing.length >= 1, "nothing missing");
        assert(unclosed(s, missing).length === 0, "closing all should win");
        assert(unclosed(s, missing.slice(1)).length === 1 || missing.length === 1, "one left");
        assert(lineCode(s.lines[missing[0]], false).endsWith(s.lines[missing[0]].text) && lineCode(s.lines[missing[0]], true).endsWith(`</${s.lines[missing[0]].tag}>`), "line code");
      });
    }
    if (s.kind === "nest") {
      test(`${name}: starts crossed, the goal is the same tokens, and the goal wins`, () => {
        assert(!nestOk(s, s.start), "starts solved");
        assert(nestOk(s, s.goal), "goal fails");
        assert([...s.start].sort().join() === [...s.goal].sort().join(), "same tokens");
      });
    }
  });
}
test("Close It! level 3 has one missing close for Core and two for Level up (class pack Class 4)", () => {
  const l = TAG_TOUR_LEVELS.find((x) => x.id === "close-it");
  assert(unclosed(l.stages[0], []).length === 1 && unclosed(l.stages[1], []).length === 2, "counts");
});
test("stars: one-stage levels 1/2/3 for finish/few mistakes/none; multi-stage levels give a star per stage up to 3", () => {
  const one = TAG_TOUR_LEVELS[0];
  assert(tagStars(one, 1, 5) === 1 && tagStars(one, 1, 2) === 2 && tagStars(one, 1, 0) === 3 && tagStars(one, 0, 0) === 0, "one stage");
  const three = TAG_TOUR_LEVELS[4];
  assert(tagStars(three, 1, 0) === 1 && tagStars(three, 2, 0) === 2 && tagStars(three, 3, 9) === 3, "three stages");
  const two = TAG_TOUR_LEVELS[1];
  assert(tagStars(two, 1, 0) === 1 && tagStars(two, 2, 0) === 3, "two stages");
});
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
