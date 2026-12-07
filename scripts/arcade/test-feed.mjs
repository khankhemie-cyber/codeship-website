// Fact or Fake Feed: every level (free and class) is won by its reference
// solution at 3 stars on today's AND tomorrow's feed; starters earn 0 stars;
// hardcoded post numbers fail tomorrow's feed; the off-by-one level opens
// broken; runaway loops stop. No browser.   npm run test:arcade
import "../blocks/ts-resolve.mjs";
const F = await import("../../src/lib/games/feed.ts");
const { FEED_PAID_LEVELS } = await import("../../src/lib/games/paid/feed.ts");
const { guardLoops, countLines } = await import("../../src/lib/games/sandbox.ts");
const { FEED_SOLUTIONS } = await import("./solutions/feed.mjs");
const { FEED_FREE_LEVELS, FEED_CATALOG, runFeed, checkRun, scoreFeed } = F;
const LEVELS = [...FEED_FREE_LEVELS, ...FEED_PAID_LEVELS];

let failed = 0, passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log(`ok    ${name}`); }
  catch (e) { failed++; console.log(`FAIL  ${name}\n      ${e.message}`); }
}
const assert = (c, m) => { if (!c) throw new Error(m); };
const eq = (a, b, m) => assert(JSON.stringify(a) === JSON.stringify(b), `${m}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

/** Runs code on the level like the page does; returns scanner result per feed. */
function scan(level, code) {
  const feeds = level.tomorrow ? [level.posts, level.tomorrow.posts] : [level.posts];
  const { runs } = runFeed({ code: guardLoops(code), feeds, extra: level.extra ?? {} });
  const today = checkRun(runs[0], level.flags, level.report, level.posts.length);
  const tomorrow = level.tomorrow ? checkRun(runs[1], level.tomorrow.flags, level.tomorrow.report, level.tomorrow.posts.length) : { ok: true, problems: [] };
  return { runs, today, tomorrow, ok: today.ok && tomorrow.ok };
}
const answerKey = (level) => level.posts.map((p) => p.verdict);
const stars = (level, code, judged = true) => scoreFeed(scan(level, code).ok, judged, countLines(code), level.par);

test("10 levels, first 5 free, catalog matches play order", () => {
  eq(LEVELS.length, 10, "levels");
  eq(FEED_FREE_LEVELS.length, 5, "free levels");
  eq(LEVELS.map(({ id, title, concept }) => ({ id, title, concept })), FEED_CATALOG, "catalog");
});

test("level data is plain JSON (it travels through the API)", () => {
  eq(JSON.parse(JSON.stringify(FEED_PAID_LEVELS)), FEED_PAID_LEVELS, "paid levels round-trip");
});

test("every feed has 4–8 posts, verdicts and reasons; expected flags are in range", () => {
  for (const l of LEVELS) {
    assert(l.posts.length >= 4 && l.posts.length <= 8, `${l.id}: ${l.posts.length} posts`);
    for (const p of l.posts) assert((p.verdict === "trust" || p.verdict === "check") && p.why.length > 10, `${l.id}: post needs verdict and why`);
    for (const i of l.flags ?? []) assert(i >= 0 && i < l.posts.length, `${l.id}: flag ${i} out of range`);
    assert(answerKey(l).includes("trust") && answerKey(l).includes("check"), `${l.id}: judging needs both answers`);
    if (l.id !== "index-detective") assert(l.tomorrow, `${l.id}: needs a hidden tomorrow feed`);
  }
});

for (const l of LEVELS) {
  test(`${l.id}: reference solution wins 3 stars within par ${l.par}`, () => {
    const code = FEED_SOLUTIONS[l.id];
    assert(code, "missing solution");
    const s = scan(l, code);
    assert(!s.runs.some((r) => r.error), `error: ${JSON.stringify(s.runs.map((r) => r.error))}`);
    assert(s.today.ok, `today: ${s.today.problems.join(" ")}`);
    assert(s.tomorrow.ok, `tomorrow: ${s.tomorrow.problems.join(" ")}`);
    assert(countLines(code) <= l.par, `${countLines(code)} lines > par ${l.par}`);
    eq(stars(l, code, true), 3, "stars with the right judgements");
    eq(stars(l, code, false), 1, "stars with a wrong judgement");
  });
  test(`${l.id}: starter earns 0 stars`, () => {
    eq(stars(l, l.starter), 0, "starter stars");
  });
  if (l.tomorrow) {
    test(`${l.id}: hardcoded post numbers fail tomorrow’s feed`, () => {
      const hard = (l.flags ?? []).map((i) => `flag(${i}, "clue");`).join("\n") + (l.report !== undefined ? `\nreport(${l.report});` : "");
      const s = scan(l, hard);
      assert(s.today.ok, `hardcoded answer should pass today: ${s.today.problems.join(" ")}`);
      assert(!s.tomorrow.ok, "hardcoded answer should fail tomorrow");
      eq(stars(l, hard), 0, "hardcoded stars");
    });
  }
}

test("off-by-one opens broken: it crashes past the end of the feed", () => {
  const l = LEVELS.find((x) => x.id === "off-by-one");
  const s = scan(l, l.starter);
  assert(s.runs[0].error, "starter should error");
  assert(/undefined/.test(s.runs[0].error.message), `unexpected error ${s.runs[0].error.message}`);
  assert(!s.runs[0].flags.some((f) => f.i === 0), "starter must skip post 0");
});

test("word-watch without break flags a post twice and fails", () => {
  const l = LEVELS.find((x) => x.id === "word-watch");
  const s = scan(l, FEED_SOLUTIONS["word-watch"].replace(/\n\s*break;/, ""));
  assert(!s.today.ok && s.today.problems.some((p) => /more than once/.test(p)), s.today.problems.join(" "));
});

test("bad flag index stops with a friendly message", () => {
  const { runs } = runFeed({ code: 'flag(99, "x");', feeds: [LEVELS[0].posts], extra: {} });
  eq(runs[0].error.stop, "badflag", "stop");
  assert(/0 to 3/.test(runs[0].error.message), runs[0].error.message);
});

test("infinite loop stops with the loop guard", () => {
  const { runs } = runFeed({ code: guardLoops("while (true) { let x = 1; }"), feeds: [LEVELS[0].posts], extra: {} });
  eq(runs[0].error.stop, "loop", "stop");
});

test("student code cannot change the level data", () => {
  const l = LEVELS[1];
  const before = JSON.stringify(l.posts);
  runFeed({ code: 'posts[0].source = ""; posts.length = 0;', feeds: [l.posts], extra: {} });
  eq(JSON.stringify(l.posts), before, "posts unchanged");
});

test("runner is self-contained (it is stringified into a worker)", () => {
  const fn = new Function(`return (${runFeed.toString()})`)();
  const { runs } = fn({ code: FEED_SOLUTIONS["loop-the-feed"], feeds: [LEVELS[1].posts], extra: {} });
  eq(runs[0].flags.map((f) => f.i), [1, 4], "flags from the stringified runner");
});

test("the loop is visible: look events walk down the feed in order", () => {
  const { runs } = runFeed({ code: guardLoops(FEED_SOLUTIONS["loop-the-feed"]), feeds: [LEVELS[1].posts], extra: {} });
  eq(runs[0].events.filter((e) => e.kind === "look").map((e) => e.i), [0, 1, 2, 3, 4, 5], "looks");
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
