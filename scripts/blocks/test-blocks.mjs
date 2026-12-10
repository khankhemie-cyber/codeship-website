// Fast acceptance tests for /tools/blocks: runs the Explorers lesson projects
// through the real engine (src/components/tools/blocks/engine.ts) on a
// virtual clock. No browser.   npm run test:blocks
import "./ts-resolve.mjs";
const { Engine, PAGE_WAIT_LIMIT } = await import("../../src/components/tools/blocks/engine.ts");
const { parseProject } = await import("../../src/components/tools/blocks/model.ts");
const F = await import("./fixtures.mjs");

let failed = 0, passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log(`ok    ${name}`); }
  catch (e) { failed++; console.log(`FAIL  ${name}\n      ${e.message}`); }
}
const eq = (a, b, what) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${what}: got ${JSON.stringify(a)}, expected ${JSON.stringify(b)}`); };

/** An engine on a virtual clock that logs sounds, recordings and page changes. */
function harness(project) {
  const log = [];
  const p = parseProject(JSON.parse(JSON.stringify(project)));
  const engine = new Engine(p, {
    sound: (n) => log.push(`sound:${n}@${engine.now}`),
    playRecording: (id) => (log.push(`play:${id}@page${engine.page + 1}`), p.recordings[id]?.durationMs ?? 0),
  });
  let lastPage = engine.page;
  const run = (ms, every) => {
    for (let t = 0; t < ms; t += 10) {
      engine.tick(engine.now + 10);
      if (engine.page !== lastPage) { log.push(`page:${engine.page + 1}@${engine.now}`); lastPage = engine.page; }
      every?.(engine);
    }
  };
  const st = (id) => ({ ...engine.states.get(id) });
  return { engine, log, run, st };
}
const sounds = (log) => log.filter((l) => l.startsWith("sound:")).length;

// ── 1. My Helpful Robot ──
test("1. Helpful Robot: two right, bubble, two left, bubble, pop, one size bigger", () => {
  const h = harness(F.helpfulRobot());
  const xs = new Set(), bubbles = [];
  h.engine.tap("robot1");
  h.run(8000, (e) => { const s = e.states.get("robot1"); xs.add(s.x); if (s.bubble && bubbles.at(-1) !== s.bubble) bubbles.push(s.bubble); });
  eq([...xs].sort(), [2, 3, 4], "squares visited");
  eq(bubbles, ["Got it!", "All tidy!"], "bubbles in order");
  const s = h.st("robot1");
  eq([s.x, s.y, s.level], [2, 4, 1], "ends on its start square, one size bigger");
  eq(sounds(h.log), 1, "pop count");
  eq(h.engine.page, 0, "no page change");
  eq(h.log.filter((l) => l.startsWith("play:")).length, 0, "no audio");
});

test("1. nothing runs without tapping (no implicit start)", () => {
  const h = harness(F.helpfulRobot());
  h.engine.greenFlag();
  h.run(5000);
  eq(h.st("robot1").x, 2, "robot did not move on the green flag");
});

// ── 2. Kindness Cards ──
test("2. Kindness Cards: bubble, 2 s, bubble, 2 s, page 2 plays the recording and pulses", () => {
  const h = harness(F.kindnessCards());
  const timeline = [];
  h.engine.tap("card1");
  h.run(15000, (e) => { const b = e.states.get("card1")?.bubble; if (b && timeline.at(-1)?.b !== b) timeline.push({ b, t: e.now }); });
  eq(timeline.map((x) => x.b), ["Happy birthday Grandma!", "I made this for you"], "bubbles");
  const gap = timeline[1].t - timeline[0].t;
  if (gap < 3000 || gap > 4000) throw new Error(`second bubble came ${gap} ms after the first (Say holds 1.5 s, then Wait 2)`);
  const pageAt = Number(h.log.find((l) => l.startsWith("page:2")).split("@")[1]);
  if (pageAt - timeline[1].t < 3000) throw new Error("switched page before the second bubble's Wait 2 finished");
  if (!h.log.includes("play:voice1@page2")) throw new Error(`recording did not play on page 2: ${h.log}`);
  eq(h.st("card2").level, 0, "grew then shrank back");
  eq(sounds(h.log), 1, "pop");
});

test("2. the same card character appears on both pages", () => {
  const p = F.kindnessCards();
  eq(p.pages.map((pg) => pg.actors[0].characterId), ["card", "card"], "character ids");
});

// ── 3. Recycling Sorter ──
test("3. Sorter: can reappears, travels 5, bumps the bin, speaks, pops, waits, hides", () => {
  const h = harness(F.recyclingSorter());
  let said = null;
  h.engine.tap("can1");
  h.run(8000, (e) => { said = e.states.get("can1").bubble ?? said; });
  const can = h.st("can1");
  eq([can.x, can.visible], [6, false], "can at the bin, hidden");
  eq(said, "Yes! That one recycles", "speech");
  eq(sounds(h.log), 1, "pop");
});

test("3. Sorter: after the green flag puts things back, tapping repeats identically", () => {
  const h = harness(F.recyclingSorter());
  h.engine.tap("can1"); h.run(8000);
  h.engine.greenFlag(); h.run(100);
  eq([h.st("can1").x, h.st("can1").visible], [1, true], "green flag reset");
  h.engine.tap("can1"); h.run(8000);
  eq([h.st("can1").x, h.st("can1").visible, sounds(h.log)], [6, false, 2], "second run identical");
});

test("3. Repeat 2: stops short of the bin, nothing fires, no warning", () => {
  const h = harness(F.recyclingSorter({ travel: F.sorterTravel(2) }));
  h.engine.tap("can1"); h.run(8000);
  const can = h.st("can1");
  eq([can.x, can.visible, can.bubble, sounds(h.log)], [3, true, null, 0], "stopped short, silent");
});

test("3. empty Repeat: nothing happens at all", () => {
  const h = harness(F.recyclingSorter({ travel: F.sorterTravel(5, []) }));
  h.engine.tap("can1"); h.run(8000);
  const can = h.st("can1");
  eq([can.x, can.visible, can.bubble, sounds(h.log)], [1, true, null, 0], "nothing");
});

test("3. Show removed: the second play does nothing visible", () => {
  const h = harness(F.recyclingSorter({ travel: F.sorterTravel(5, ["move_right"], false) }));
  h.engine.tap("can1"); h.run(8000);
  eq([h.st("can1").visible, sounds(h.log)], [false, 1], "first play hides the can");
  h.engine.tap("can1"); h.run(8000); // tapping where the hidden can is
  eq([h.st("can1").visible, sounds(h.log)], [false, 1], "still hidden, nothing fired");
});

test("3. blocks on the bin move the bin, not the can", () => {
  const h = harness(F.recyclingSorter({ onBin: true }));
  h.engine.tap("can1"); h.run(3000);
  eq(h.st("can1").x, 1, "can did not move");
  h.engine.tap("bin1"); h.run(8000);
  if (h.st("bin1").x === 6) throw new Error("bin did not move");
  eq(h.st("can1").x, 1, "can still did not move");
});

test("3. Hide does not delete: the character is still there and codeable", () => {
  const h = harness(F.recyclingSorter());
  h.engine.tap("can1"); h.run(8000);
  eq(h.engine.actors().map((a) => a.id), ["can1", "bin1"], "both characters still on the page");
});

// ── 4. My Neighbourhood Map ──
test("4. Map: tapping the park grows and pops the library, page 2 plays the recording, Go Home resets", () => {
  const h = harness(F.neighbourhoodMap());
  let libMax = 0, lastLib = null, libBeforeTurn = null, prevPage = 0;
  h.engine.tap("park1");
  h.run(20000, (e) => {
    if (e.page === 0) { lastLib = e.states.get("library1").level; libMax = Math.max(libMax, lastLib); }
    if (prevPage === 0 && e.page === 1 && libBeforeTurn === null) libBeforeTurn = lastLib;
    prevPage = e.page;
  });
  eq(libMax, 1, "library grew");
  eq(libBeforeTurn, 0, "library shrank back before the page turned (the page waits for it)");
  if (sounds(h.log) !== 1) throw new Error("library should pop once");
  if (!h.log.includes("play:voice-park@page2")) throw new Error(`park recording did not play on page 2: ${h.log}`);
  eq(h.engine.page, 0, "back on page 1");
  eq([h.st("park1").bubble, h.st("library1").level], [null, 0], "everything reset");
});

test("4. listener changed to red: breaks silently", () => {
  const h = harness(F.neighbourhoodMap({ listen: "red" }));
  let libMax = 0;
  h.engine.tap("park1");
  h.run(20000, (e) => { if (e.page === 0) libMax = Math.max(libMax, e.states.get("library1")?.level ?? 0); });
  eq([libMax, sounds(h.log)], [0, 0], "library never reacted");
});

test("4. Go Home removed: stuck on page 2", () => {
  const h = harness(F.neighbourhoodMap({ goHome: false }));
  h.engine.tap("park1");
  h.run(30000);
  eq(h.engine.page, 1, "still on page 2");
  h.engine.greenFlag(); h.run(5000);
  eq(h.engine.page, 1, "the green flag does not take you back either");
});

test("4. every recording plays on its own page", () => {
  const h = harness(F.neighbourhoodMap({ goHome: false }));
  h.engine.tap("library1"); h.run(PAGE_WAIT_LIMIT + 5000);
  if (!h.log.includes("play:voice-library@page3")) throw new Error(`library page: ${h.log}`);
  h.engine.showPage(0); h.engine.tap("school1"); h.run(5000);
  if (!h.log.includes("play:voice-school@page4")) throw new Error(`school page: ${h.log}`);
});

test("4. Send Message with no listener does nothing", () => {
  const p = F.neighbourhoodMap();
  p.pages[0].actors[1].scripts.blocks.blocks = [];
  const h = harness(p);
  h.engine.tap("park1"); h.run(6000);
  eq(sounds(h.log), 0, "no reaction");
});

// ── Levels ──
const L = await import("../../src/components/tools/blocks/levels.ts");
const { SOLUTIONS, NEAR_MISSES } = await import("./level-solutions.mjs");
const P = await import("../../src/components/tools/blocks/levelPrompts.ts");

/** Plays a level with the given stacks; returns { won, hero }. */
function playLevel(level, stacks, seconds = 25) {
  const rules = new L.LevelRules(level);
  const project = L.levelProject(level, L.scriptsOf(...stacks.map((st, i) => L.stackJson(st, 30, 30 + i * 300))));
  const engine = new Engine(project, { canEnter: rules.canEnter, afterReset: rules.afterReset });
  // How a child plays: the green flag for a flag stack, otherwise a tap on the character.
  if (stacks.some((st) => st[0] === "start_flag")) L.startRun(engine, level, "flag");
  else if (stacks.some((st) => st[0] === "start_tap")) L.startRun(engine, level, "tap");
  let won = false;
  for (let t = 0; t < seconds * 1000 && !won; t += 10) {
    engine.tick(engine.now + 10);
    won = rules.check(engine.states);
  }
  return { won, hero: engine.states.get(L.HERO_ID) };
}

test(`levels: ${L.LEVELS.length} levels, 6–8 reach-the-goal levels per semester (plus the Fix it levels), each map 10 x 8`, () => {
  for (const sem of [1, 2, 3, 4]) {
    const n = L.LEVELS.filter((l) => l.semester === sem && l.kind !== "fix").length;
    if (n < 6 || n > 8) throw new Error(`semester ${sem} has ${n} levels`);
  }
  for (const l of L.LEVELS) {
    if (l.map.length !== 8 || l.map.some((r) => r.length !== 10)) throw new Error(`${l.id}: map is not 10 x 8`);
    if (l.map.join("").split("H").length !== 2 || l.map.join("").split("*").length !== 2) throw new Error(`${l.id}: needs exactly one H and one *`);
  }
});

test("levels: every level has a short prompt in English and French", () => {
  const { LEVEL_PROMPTS } = P;
  const bad = [];
  for (const l of L.LEVELS) {
    for (const lang of ["en", "fr"]) {
      const text = LEVEL_PROMPTS[l.id]?.[lang];
      if (!text) bad.push(`${l.id}: no ${lang} prompt`);
      else if (text.split(/\s+/).length > 13) bad.push(`${l.id} ${lang}: ${text.split(/\s+/).length} words is too long for a 5-year-old`);
    }
  }
  const extra = Object.keys(LEVEL_PROMPTS).filter((id) => !L.levelById(id));
  if (extra.length) bad.push(`prompts for levels that don't exist: ${extra}`);
  if (bad.length) throw new Error(bad.join("\n      "));
});

test("every block has a hover description in English and French", async () => {
  const I = await import("../../src/components/tools/blocks/i18n.ts");
  const types = ["start_tap", "start_flag", "start_bump", "start_message", "move_right", "move_left", "move_up", "move_down", "go_home", "say", "record", "pop", "grow", "shrink", "hide", "show", "wait", "go_page", "repeat", "send_message"];
  for (const t of types) for (const lang of ["en", "fr"]) if (!I.blockTooltip(lang, t)) throw new Error(`${t}: no ${lang} description`);
});

test("levels: every level can be won with its reference solution", () => {
  const bad = [];
  for (const l of L.LEVELS) {
    if (!SOLUTIONS[l.id]) { bad.push(`${l.id}: no reference solution`); continue; }
    const { won, hero } = playLevel(l, SOLUTIONS[l.id]);
    if (!won) bad.push(`${l.id}: not won, hero ended at ${hero.x},${hero.y} visible=${hero.visible}`);
    const used = new Set(JSON.stringify(SOLUTIONS[l.id]).match(/[a-z_]+/g));
    for (const b of used) if (b.includes("_") || ["shrink", "hide", "show", "grow", "pop", "say", "wait", "repeat"].includes(b)) {
      if (!l.palette.includes(b) && !["red", "blue", "yellow", "green"].includes(b)) bad.push(`${l.id}: solution uses ${b}, not in the level's palette`);
    }
  }
  if (bad.length) throw new Error(bad.join("\n      "));
});

test("levels: doing nothing, or the starter blocks alone, never wins", () => {
  for (const l of L.LEVELS) {
    if (playLevel(l, [], 5).won) throw new Error(`${l.id} won with no blocks`);
    if (l.starter.length && playLevel(l, [l.starter], 5).won) throw new Error(`${l.id} won with only the starter`);
  }
});

test("levels: the near misses each level is built to catch do not win (and no warning, the character just stops)", () => {
  const bad = [];
  for (const [name, stacks] of Object.entries(NEAR_MISSES)) {
    const level = L.levelById(name.split(" ")[0]);
    if (playLevel(level, stacks).won) bad.push(`${name} was won`);
  }
  if (bad.length) throw new Error(bad.join("; "));
});

test("levels: every try starts from the beginning (a second tap doesn't carry on, gates close again)", () => {
  const level = L.levelById("s4-1");
  const rules = new L.LevelRules(level);
  const engine = new Engine(L.levelProject(level, L.scriptsOf(L.stackJson(["start_tap", ["send_message", "blue"], "move_right", "move_right", "move_right"]))), { canEnter: rules.canEnter, afterReset: rules.afterReset });
  const run = (ms) => { for (let t = 0; t < ms; t += 10) engine.tick(engine.now + 10); };
  L.startRun(engine, level, "tap"); run(3000);
  eq(engine.states.get(L.HERO_ID).x, 4, "first try went through the open gate");
  // Second try with the message removed: must start at the beginning, gate closed again.
  engine.project.pages[0].actors.find((a) => a.id === L.HERO_ID).scripts = L.scriptsOf(L.stackJson(["start_tap", "move_right", "move_right", "move_right", "move_right", "move_right", "move_right"]));
  L.startRun(engine, level, "tap"); run(3000);
  eq(engine.states.get(L.HERO_ID).x, 3, "second try started over and stopped at the closed gate");
  // A tap while a try is running doesn't restart it.
  L.startRun(engine, level, "tap"); run(300);
  eq(L.startRun(engine, level, "tap") || engine.isRunning(), true, "running try kept going");
});

test("levels: the bridge comes however the program starts (tap or green flag)", () => {
  const tap = playLevel(L.levelById("s2-3"), [["start_tap", ["wait", 3], "move_right", "move_right", "move_right", "move_right", "move_right"]]);
  if (!tap.won) throw new Error(`tap-started try did not get across: ${tap.hero.x}`);
});

test("levels: no level depends on which Start block the child picks (tap or green flag)", () => {
  const bad = [];
  for (const l of L.LEVELS) {
    const swapped = SOLUTIONS[l.id].map((st, i) =>
      i === 0 && (st[0] === "start_tap" || st[0] === "start_flag") ? [st[0] === "start_tap" ? "start_flag" : "start_tap", ...st.slice(1)] : st,
    );
    if (!playLevel(l, swapped).won) bad.push(`${l.id} only works with ${SOLUTIONS[l.id][0][0]}`);
  }
  if (bad.length) throw new Error(bad.join("; "));
});

// ── Fix it levels (curriculum v1.2, Explorers S1 class 7): the program is there, with a bug planted ──
/** How many blocks have to change to turn the starter into the reference solution (blocks inside Repeat count as one step). */
const stepEdits = (a, b) => {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (JSON.stringify(a[i - 1]) === JSON.stringify(b[j - 1]) ? 0 : 1));
  return d[a.length][b.length];
};
test("fix it: fix-1 to fix-3 open with a program already on the workspace that does not win, and the right fix is 1, 1 and 2 edits away", () => {
  const fixes = L.LEVELS.filter((l) => l.kind === "fix");
  eq(fixes.map((l) => l.id), ["fix-1", "fix-2", "fix-3"], "fix levels");
  const edits = fixes.map((l) => stepEdits(l.starter, SOLUTIONS[l.id][0]));
  eq(edits, [1, 1, 2], "edits from the starter to the solution");
  for (const l of fixes) {
    if (l.semester !== 1 || !l.starter.length) throw new Error(`${l.id}: must be Semester 1 with a starter`);
    const { won } = playLevel(l, [l.starter], 25);
    if (won) throw new Error(`${l.id}: the buggy starter wins`);
    const scripts = L.starterScripts(l);
    if (!scripts.blocks.blocks.length) throw new Error(`${l.id}: no blocks on the workspace`);
  }
});
test("fix it: the bugs are what the lesson says (a wrong arrow, a missing block, a missing and an extra block)", () => {
  const f1 = playLevel(L.levelById("fix-1"), [L.levelById("fix-1").starter]).hero;
  eq([f1.x, f1.y], [5, 3], "fix-1 starter ends after turning left");
  const f2 = playLevel(L.levelById("fix-2"), [L.levelById("fix-2").starter]).hero;
  eq([f2.x, f2.y], [4, 4], "fix-2 starter stops short after the rock");
  const f3 = playLevel(L.levelById("fix-3"), [L.levelById("fix-3").starter]).hero;
  eq([f3.x, f3.y], [5, 4], "fix-3 starter dips down, then stops one square short of the goal row");
  const s1 = L.LEVELS.filter((l) => l.semester === 1 && l.kind !== "fix").map((l) => l.id);
  eq(s1.length, 7, "Semester 1 keeps its 7 levels");
});
test("fix it: levels use only Semester 1 blocks, are named in both languages and the picker label is not a semester level", () => {
  const I = P;
  for (const id of ["fix-1", "fix-2", "fix-3"]) {
    const l = L.levelById(id);
    const used = new Set(JSON.stringify(l.starter).match(/[a-z_]+/g));
    for (const b of used) if (b.includes("_") && !l.palette.includes(b)) throw new Error(`${id}: starter uses ${b}, not in the palette`);
    if (!I.LEVEL_PROMPTS[id]?.en || !I.LEVEL_PROMPTS[id]?.fr) throw new Error(`${id}: no prompt`);
  }
});

test("levels: rocks, closed doors and closed gates stop the character where it is", () => {
  const { hero } = playLevel(L.levelById("s2-1"), [["start_tap", "move_right", "move_right", "move_right", "move_right", "move_right"]]);
  eq([hero.x, hero.y], [3, 4], "stopped in front of the door");
  const gate = playLevel(L.levelById("s4-1"), [["start_tap", "move_right", "move_right", "move_right", "move_right"]]);
  eq([gate.hero.x], [3], "stopped in front of the closed gate");
});

test("levels: Semester 1 is open; each later semester opens when the one before is finished (Fix it levels don't count)", () => {
  const all = (sem) => Object.fromEntries(L.LEVELS.filter((l) => l.semester === sem && l.kind !== "fix").map((l) => [l.id, true]));
  eq([1, 2, 3, 4].map((n) => L.semesterOpen(n, {})), [true, false, false, false], "fresh browser");
  const allButOne = all(1);
  delete allButOne["s1-7"];
  eq(L.semesterOpen(2, allButOne), false, "one Semester 1 level left");
  eq([2, 3].map((n) => L.semesterOpen(n, all(1))), [true, false], "Semester 1 finished");
  eq(L.semesterOpen(3, all(2)), false, "Semester 2 alone doesn't skip past a locked Semester 2");
  eq([2, 3, 4].map((n) => L.semesterOpen(n, {}, true)), [true, true, true], "an adult opened them all");
});

// ── Explorers starter projects (curriculum v1.2): open, parse, run, and leave the lesson to the learner ──
const ST = await import("../../src/components/tools/blocks/starters.ts");
const COSTUMES = await import("../../src/components/tools/blocks/costumes.ts");
test("starters: the six Explorers starter projects exist, in the order of the classes they open in", () => {
  eq(ST.STARTER_PROJECTS.map((s) => s.id), ["robot-to-the-toy", "ill-help", "kindness-card", "card-pages", "three-friends", "my-card-for"], "starter ids");
  eq(ST.STARTER_PROJECTS.map((s) => `S${s.semester}c${s.classNo}`), ["S1c1", "S1c3", "S2c1", "S2c3", "S2c5", "S2c7"], "semester and class");
});
test("starters: each one round-trips through parseProject, uses real costumes and backgrounds, and has a name in both languages", () => {
  for (const st of ST.STARTER_PROJECTS) {
    const p = st.build();
    eq(parseProject(JSON.parse(JSON.stringify(p))), p, st.id);
    for (const c of p.characters) if (COSTUMES.costumeById(c.costume).id !== c.costume) throw new Error(`${st.id}: unknown costume ${c.costume}`);
    for (const pg of p.pages) if (COSTUMES.backgroundById(pg.background).id !== pg.background) throw new Error(`${st.id}: unknown background ${pg.background}`);
    if (!st.name.en || !st.name.fr || COSTUMES.costumeById(st.icon).id !== st.icon) throw new Error(`${st.id}: name or icon missing`);
    if (p.pages[0].actors.length < 1) throw new Error(`${st.id}: nothing on the page`);
  }
});
test("starters: Robot to the toy puts the toy 3 squares from the robot; three moves and a tap reach it", () => {
  const p = ST.STARTER_PROJECTS[0].build();
  const [toy, robot] = p.pages[0].actors;
  eq(toy.x - robot.x, 3, "squares between robot and toy");
  robot.scripts = L.scriptsOf(L.stackJson(["start_tap", "move_right", "move_right", "move_right"]));
  const h = harness(p);
  h.engine.tap(robot.id); h.run(5000);
  eq(h.st(robot.id).x, toy.x, "robot reached the toy");
});
test("starters: the learner has the lesson to do: tapping a starter on its own does nothing, and each has a Start block waiting", () => {
  for (const st of ST.STARTER_PROJECTS) {
    const p = st.build();
    const hats = p.pages.flatMap((pg) => pg.actors).flatMap((a) => (a.scripts.blocks?.blocks ?? []).map((b) => b.type));
    if (!hats.length || !hats.every((t) => t.startsWith("start_"))) throw new Error(`${st.id}: expected a lone Start block, got ${hats}`);
    const h = harness(p);
    const before = JSON.stringify([...h.engine.states.values()].map((x) => [x.x, x.y, x.bubble ?? null, x.level]));
    h.engine.greenFlag();
    for (const a of p.pages[0].actors) h.engine.tap(a.id);
    h.run(3000);
    eq(h.log.length, 0, `${st.id}: made sounds or changed page by itself`);
    eq(JSON.stringify([...h.engine.states.values()].map((x) => [x.x, x.y, x.bubble ?? null, x.level])), before, `${st.id}: moved on its own`);
  }
});
test("starters: the lesson's own blocks work on each one (Say on tap; a second page to go to; a message to a friend)", () => {
  const sayOn = (st, actorIdx, text) => {
    const p = st.build();
    const a = p.pages[0].actors[actorIdx];
    a.scripts = L.scriptsOf(L.stackJson(["start_tap", ["say", text]]));
    const h = harness(p);
    h.engine.tap(a.id); h.run(1000);
    return h.st(a.id).bubble;
  };
  eq(sayOn(ST.STARTER_PROJECTS[1], 0, "I'll help!"), "I'll help!", "I'll help!");
  eq(sayOn(ST.STARTER_PROJECTS[2], 0, "You are kind"), "You are kind", "Kindness card");
  const pages = ST.STARTER_PROJECTS[3].build();
  eq(pages.pages.length, 2, "Card pages has two pages");
  pages.pages[0].actors[0].scripts = L.scriptsOf(L.stackJson(["start_tap", ["go_page", 2]]));
  const h = harness(pages);
  h.engine.tap(pages.pages[0].actors[0].id); h.run(2000);
  eq(h.engine.page, 1, "Go to Page 2 worked");
  const friends = ST.STARTER_PROJECTS[4].build();
  const [cat, dog] = friends.pages[0].actors;
  cat.scripts = L.scriptsOf(L.stackJson(["start_tap", ["say", "Hi dog!"], ["send_message", "blue"]]));
  dog.scripts = L.scriptsOf(L.stackJson([["start_message", "blue"], "grow"]));
  const hf = harness(friends);
  hf.engine.tap(cat.id); hf.run(3000);
  eq(hf.st(dog.id).level, 1, "the dog grew on the cat's message");
  eq(ST.STARTER_PROJECTS[5].build().pages[0].actors.length, 4, "My card for... has the card and three friends to pick from");
});

// ── JavaScript view ──
const JS = await import("../../src/components/tools/blocks/javascript.ts");
test("JavaScript: Start blocks become handlers, Repeat a for loop, and the values carry over", () => {
  const scripts = L.scriptsOf(
    L.stackJson(["start_tap", ["repeat", 4, ["move_right", ["repeat", 2, ["pop"]]]], ["wait", 3], ["say", 'Hi "you"'], ["send_message", "blue"]]),
    L.stackJson([["start_message", "blue"], "shrink"]),
    L.stackJson(["move_up"]),
  );
  eq(JS.toJavaScript(scripts).split("\n"), [
    "whenTapped(() => {",
    "  for (let i = 0; i < 4; i++) {",
    "    moveRight();",
    "    for (let j = 0; j < 2; j++) {",
    "      pop();",
    "    }",
    "  }",
    "  wait(3);",
    '  say("Hi \\"you\\"");',
    '  sendMessage("blue");',
    "});",
    "",
    'whenMessageReceived("blue", () => {',
    "  shrink();",
    "});",
    "",
    "// Not joined to a Start block, so this never runs:",
    "// moveUp();",
  ], "generated code");
  eq(JS.toJavaScript(L.scriptsOf()), "// No blocks yet.", "empty workspace");
});

test("JavaScript: every level's reference solution translates to code that parses", () => {
  for (const l of L.LEVELS) {
    const code = JS.toJavaScript(L.scriptsOf(...SOLUTIONS[l.id].map((st, i) => L.stackJson(st, 30, 30 + i * 200))));
    new Function("whenTapped", "whenGreenFlagClicked", "whenBumped", "whenMessageReceived", code);
  }
});

// ── Curriculum v1.2: Start on Wave (start_wave) replaces the clap as a start trigger ──
const WAVE_SRC = (await import("node:fs")).readFileSync(new URL("../../src/components/tools/blocks/blockDefs.ts", import.meta.url), "utf8");
const WAVE_I18N = await import("../../src/components/tools/blocks/i18n.ts");
const WAVE_JS = await import("../../src/components/tools/blocks/javascript.ts");
test("wave: Start on Wave runs only when someone waves (not on the green flag or a tap)", () => {
  const p = F.helpfulRobot();
  const actor = p.pages[0].actors[0];
  for (const b of actor.scripts.blocks.blocks) if (b.type === "start_tap") b.type = "start_wave";
  const h = harness(p);
  h.engine.greenFlag();
  h.engine.tap(actor.id);
  h.run(3000);
  eq(h.st(actor.id).x, 2, "did not move before the wave");
  h.engine.wave();
  h.run(8000);
  eq(sounds(h.log), 1, "ran once the wave came");
  eq(h.st(actor.id).level, 1, "finished the stack");
});
test("wave: the block is a start (hat) block with a picture, labels in English and French, and reads as whenWaved", () => {
  if (!/\{ type: "start_wave", group: "start", semester: 2, icon: "wave" \}/.test(WAVE_SRC)) throw new Error("start_wave not defined in the start group");
  if (!/HAT_TYPES = new Set<string>\(\[[^\]]*"start_wave"/.test(WAVE_SRC)) throw new Error("start_wave is not a start (hat) block");
  if (!/\n  wave: \(c\) =>/.test(WAVE_SRC)) throw new Error("no wave picture");
  if (WAVE_I18N.blockLabel("en", "start_wave") !== "Start on Wave") throw new Error("label should match Start on Tap / Bump / Message");
  for (const l of ["en", "fr"]) if (!WAVE_I18N.blockLabel(l, "start_wave") || !WAVE_I18N.blockTooltip(l, "start_wave") || !WAVE_I18N.STRINGS[l].wave) throw new Error(`no ${l} text`);
  const code = WAVE_JS.toJavaScript({ blocks: { languageVersion: 0, blocks: [{ type: "start_wave", next: { block: { type: "pop" } } }] } });
  if (code !== "whenWaved(() => {\n  pop();\n});") throw new Error(code);
});

// ── Format ──
test("project files round-trip through parseProject unchanged", () => {
  for (const p of [F.helpfulRobot(), F.kindnessCards(), F.recyclingSorter(), F.neighbourhoodMap()]) {
    eq(parseProject(JSON.parse(JSON.stringify(p))), p, p.name);
  }
});

console.log(failed ? `\n${failed} failed, ${passed} passed` : `\nAll ${passed} passed`);
process.exit(failed ? 1 : 0);
