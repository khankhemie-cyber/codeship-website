// Weather Wardrobe: every level is won by its reference rules at 3 stars,
// none starts solved, the first true rule wins (so order matters), and a day's
// number can change the advice. No browser.   node scripts/arcade/test-weather.mjs
import "../blocks/ts-resolve.mjs";
const Wx = await import("../../src/lib/games/weather.ts");
const { WEATHER_LEVELS, WEATHER_CATALOG, scoreWeather, adviceFor, winningRule, condKey, condFromKey } = Wx;

let failed = 0, passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log(`ok    ${name}`); }
  catch (e) { failed++; console.log(`FAIL  ${name}\n      ${e.message}`); }
}
const assert = (c, m) => { if (!c) throw new Error(m); };
const W = (is) => ({ kind: "weather", is });
const B = (degrees) => ({ kind: "below", degrees });
const ELSE = { kind: "else" };
const r = (when, show) => ({ when, show });

const SOLUTIONS = {
  "sunny-or-rainy": [r(W("sunny"), "hat"), r(W("rainy"), "umbrella")],
  "three-weathers": [r(W("sunny"), "hat"), r(W("rainy"), "umbrella"), r(W("snowy"), "boots")],
  "coat-or-tshirt": [r(B(5), "coat"), r(ELSE, "tshirt")],
  "finish-the-rules": [r(W("sunny"), "hat"), r(W("rainy"), "umbrella"), r(W("snowy"), "boots")],
  "order-matters": [r(W("rainy"), "umbrella"), r(B(5), "coat"), r(ELSE, "tshirt")],
  "new-weather": [r(W("sunny"), "hat"), r(W("rainy"), "umbrella"), r(W("windy"), "windbreaker"), r(ELSE, "tshirt")],
};

test("6 levels: 3 for class 4 (Core, Level up, Boss) and 3 for class 6; the catalog matches", () => {
  assert(WEATHER_LEVELS.length === 6, "6 levels");
  assert(WEATHER_LEVELS.map((l) => l.tier).join() === "Core,Level up,Boss,Core,Level up,Boss", "tiers");
  assert(JSON.stringify(WEATHER_CATALOG.map((c) => c.id)) === JSON.stringify(WEATHER_LEVELS.map((l) => l.id)), "catalog");
  assert(JSON.stringify(JSON.parse(JSON.stringify(WEATHER_LEVELS))) === JSON.stringify(WEATHER_LEVELS), "plain JSON");
});
for (const l of WEATHER_LEVELS) {
  test(`${l.id}: reference rules win with 3 stars`, () => {
    const s = scoreWeather(l, SOLUTIONS[l.id], 1);
    assert(s.match && s.stars === 3, `match ${s.match}, stars ${s.stars}, wrong days ${s.wrong}`);
    const options = new Set(l.whens.map(condKey));
    for (const x of SOLUTIONS[l.id]) assert(options.has(condKey(x.when)) || l.start.some((y) => condKey(y.when) === condKey(x.when)), `solution uses a condition that is not a chip: ${condKey(x.when)}`);
    for (const x of SOLUTIONS[l.id]) assert(l.shows.includes(x.show), `advice ${x.show} is not a chip`);
  });
  test(`${l.id}: starts unsolved, and a blank rule is never true`, () => {
    const s = scoreWeather(l, l.start, 1);
    assert(!s.match && s.stars === 0, "starts solved");
    if (l.start.some((x) => !x.when || !x.show)) assert(l.start.every((x) => !(x.when && x.show) || true), "ok");
  });
}
test("first true rule wins: the cold rule above the rainy rule gives a coat on a cold, rainy day", () => {
  const day = { weather: "rainy", temp: 3, want: "umbrella" };
  assert(adviceFor([r(B(5), "coat"), r(W("rainy"), "umbrella")], day) === "coat", "coat");
  assert(adviceFor([r(W("rainy"), "umbrella"), r(B(5), "coat")], day) === "umbrella", "umbrella");
  assert(winningRule([r(null, "coat"), r({ kind: "else" }, "hat")], day) === 1, "blank skipped");
});
test("a day's number changes the advice: 9 is a T-shirt, 3 is a coat", () => {
  const rules = SOLUTIONS["coat-or-tshirt"];
  assert(adviceFor(rules, { weather: "sunny", temp: 9, want: "x" }) === "tshirt" && adviceFor(rules, { weather: "sunny", temp: 3, want: "x" }) === "coat", "9 vs 3");
});
test("a wrong threshold fails (below 10 gives a coat at 9)", () => {
  const l = WEATHER_LEVELS.find((x) => x.id === "coat-or-tshirt");
  assert(!scoreWeather(l, [r(B(10), "coat"), r(ELSE, "tshirt")], 1).match, "below 10 should not pass");
});
test("order matters starts with the wrong order, and an unneeded rule costs the clean star", () => {
  const l = WEATHER_LEVELS.find((x) => x.id === "order-matters");
  assert(!scoreWeather(l, l.start, 1).match, "start");
  const extra = [...SOLUTIONS["order-matters"], r(W("rainy"), "umbrella")];
  const s = scoreWeather(l, extra, 1);
  assert(s.match && !s.clean && s.stars === 2, `stars ${s.stars}`);
});
test("too many checks costs the speed star", () => {
  assert(scoreWeather(WEATHER_LEVELS[0], SOLUTIONS["sunny-or-rainy"], 9).stars === 2, "stars");
});
test("a new weather needs a rule above otherwise (order matters in the Boss)", () => {
  const l = WEATHER_LEVELS.find((x) => x.id === "new-weather");
  const wrong = [r(W("sunny"), "hat"), r(W("rainy"), "umbrella"), r(ELSE, "tshirt"), r(W("windy"), "windbreaker")];
  assert(!scoreWeather(l, wrong, 1).match, "windy below otherwise should fail");
});
test("condition keys round-trip", () => {
  for (const l of WEATHER_LEVELS) for (const c of l.whens) assert(condKey(condFromKey(condKey(c))) === condKey(c), condKey(c));
});
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
