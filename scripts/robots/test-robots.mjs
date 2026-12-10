// Acceptance tests for /tools/robots: every mission can be passed, wrong
// programs fail with a helpful message, and the simulator is deterministic.
// No browser.   npm run test:robots
import "../blocks/ts-resolve.mjs";
const { runJs } = await import("../../src/components/tools/robots/run.ts");
const { MISSIONS, SEMESTERS, missionById, checkMission } = await import("../../src/components/tools/robots/missions.ts");
import fs from "node:fs";
const { JS, LINE_FOLLOWER } = await import("./solutions.mjs");
const { blocksToJs } = await import("../../src/components/tools/robots/robotBlocks.ts");

// Builds Blockly's saved-workspace JSON from a compact list, like a student's stack.
const chain = (list) => list.reduceRight((next, b) => ({ ...b, ...(next ? { next: { block: next } } : {}) }), null);
const ws = (...list) => ({ blocks: { languageVersion: 0, blocks: [{ type: "robot_start", x: 0, y: 0, next: { block: chain(list) } }] } });
const blk = (type, fields, inputs) => ({ type, ...(fields ? { fields } : {}), ...(inputs ? { inputs } : {}) });

let failed = 0, passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log(`ok    ${name}`); }
  catch (e) { failed++; console.log(`FAIL  ${name}\n      ${e.message}`); }
}
const assert = (c, m) => { if (!c) throw new Error(m); };

// Every program has exactly one level per semester plus the capstone, and
// the project names match the curriculum (codeship-ops curriculum/INDEX.md).
const PROJECTS = {
  Explorers: ["My Helpful Robot", "Kindness Cards", "Recycling Sorter", "My Neighbourhood Map", "Show-and-Tell App"],
  Builders: ["All About Me Page", "Weather Helper", "Class Pet Care Guide", "Save the Bees Awareness Site", "Community Helper Website"],
  Developers: ["Homework Timer & Focus Tool", "Healthy Snack Calculator", "Fact or Fake? Media-Literacy Quiz", "Budget Buddy", "Problem-Solver App"],
  Engineers: ["Password Strength Checker", "Smart Sorting AI", "Chatbot for Good", "Data Detective", "Innovation Challenge"],
};
const LABS = { Explorers: 4, Builders: 4, Developers: 6, Engineers: 6 };
const { CLASS_SETS } = await import("../../src/components/tools/robots/classSets.ts");
const { classNoFor, TIERS } = await import("../../src/components/tools/robots/kit.ts");
const { buildClassSets } = await import("../../src/components/tools/robots/missions.ts");
for (const [program, projects] of Object.entries(PROJECTS)) {
  test(`${program}: every mission fits its curriculum project; S3, S4 and the capstone keep one mission per Robot Lab`, () => {
    const list = MISSIONS.filter((m) => m.program === program);
    SEMESTERS.forEach((sem, i) => {
      const found = list.filter((m) => m.semester === sem && !m.bonus);
      for (const m of found) assert(m.fits.endsWith(projects[i]), `${m.id} fits "${m.fits}", curriculum project is "${projects[i]}"`);
      // Exactly one big challenge a semester (where it sits in the tiers comes from the class sets).
      const challenges = found.filter((m) => m.challenge);
      assert(challenges.length === 1, `${sem}: challenge ${challenges.map((m) => m.id)}`);
      // Semesters without written class sets (S3, S4, capstone) still have one mission for each Robot Lab, 1 to N.
      if (!CLASS_SETS.some((s) => s.program === program && s.semester === sem)) {
        assert(found.map((m) => m.lab).join(",") === Array.from({ length: LABS[program] }, (_, k) => k + 1).join(","), `${sem}: labs ${found.map((m) => m.lab)}`);
      }
    });
  });
  test(`${program}: class sets cover Robot Labs 1 to ${LABS[program]} of S1 and S2, with the right class numbers and no repeated tier`, () => {
    for (const sem of ["S1", "S2"]) {
      const sets = CLASS_SETS.filter((s) => s.program === program && s.semester === sem);
      assert(sets.map((s) => s.lab).join(",") === Array.from({ length: LABS[program] }, (_, k) => k + 1).join(","), `${sem}: sets ${sets.map((s) => s.id)}`);
      for (const s of sets) {
        assert(s.classNo === classNoFor(program, s.lab), `${s.id}: class ${s.classNo}`);
        const tiers = s.members.map((x) => x.tier);
        assert(new Set(tiers).size === tiers.length && tiers.every((t) => TIERS.includes(t)), `${s.id}: tiers ${tiers}`);
        assert(tiers.join() === TIERS.filter((t) => tiers.includes(t)).join(), `${s.id}: tiers are not in Core, Level up, Boss order`);
        for (const x of s.members) assert(MISSIONS.some((m) => m.id === x.id), `${s.id}: no mission ${x.id}`);
      }
    }
  });
}
test("class numbers: Explorers 2, 4, 6, 8; Builders 1, 3, 5, 7; Developers and Engineers 2 to 7 (curriculum v1.1 class order)", () => {
  const nums = (p, n) => Array.from({ length: n }, (_, k) => classNoFor(p, k + 1)).join();
  assert(nums("Explorers", 4) === "2,4,6,8" && nums("Builders", 4) === "1,3,5,7" && nums("Developers", 6) === "2,3,4,5,6,7" && nums("Engineers", 6) === "2,3,4,5,6,7", "class numbers");
});
test("every mission with a class set has a class number and a tier, and plays in at least one set picture", () => {
  const shown = new Set(buildClassSets().flatMap((s) => s.missions.map((x) => x.mission.id)));
  for (const m of MISSIONS) {
    if (m.id === "sandbox") continue;
    assert(shown.has(m.id), `${m.id} is in no class set`);
    assert(m.classNo >= 1 && m.classNo <= 8, `${m.id}: class ${m.classNo}`);
    if (CLASS_SETS.some((s) => s.members.some((x) => x.id === m.id))) assert(["core", "levelup", "boss"].includes(m.tier), `${m.id}: tier ${m.tier}`);
  }
  assert(missionById("egg-hunt").tier === "core" && missionById("egg-hunt").classNo === 8 && missionById("farm-rooster").classNo === 2 && missionById("dressing-name").classNo === 1 && missionById("control-crew").classNo === 2, "spot checks");
});
test("mission ids are unique and every mission has a solution", () => {
  const ids = MISSIONS.map((m) => m.id);
  assert(new Set(ids).size === ids.length, "duplicate id");
  for (const id of ids) assert(JS[id], `no reference solution for ${id}`);
});

for (const m of MISSIONS) {
  test(`${m.id}: reference solution passes`, () => {
    const { trace, error } = runJs(JS[m.id], m.world);
    assert(!error, `error: ${error}`);
    // Missions with other mats (variants) must pass on every one of them.
    const extras = (m.variants ?? []).map((v) => runJs(JS[m.id], v.world));
    const r = checkMission(m, trace, extras, JS[m.id]);
    const f = trace.frames.at(-1);
    assert(r.ok, `${r.message} (robot at ${f.x},${f.y} h${f.heading}, dist ${f.sensors.distance}, drove ${trace.stats.distance.toFixed(1)})`);
  });
  if (m.id !== "sandbox") test(`${m.id}: starter code does not pass yet`, () => {
    const { trace, error } = runJs(m.starter.js, m.world);
    assert(!error, `starter error: ${error}`);
    assert(!m.check(trace, m.world).ok, "starter already passes the goal");
  });
}

test("blocks: Explorers egg-hunt stack passes", () => {
  const code = blocksToJs(ws(blk("robot_forward", { N: 20 }), blk("robot_beep"), blk("robot_forward", { N: 20 }), blk("robot_beep"), blk("robot_forward", { N: 20 }), blk("robot_beep"), blk("robot_forward", { N: 35 })));
  const m = missionById("egg-hunt");
  const { trace, error } = runJs(code, m.world);
  assert(!error, error);
  assert(m.check(trace, m.world).ok, code);
});
test("blocks: repeat until + sense passes the Recycling run", () => {
  const code = blocksToJs(ws(
    blk("robot_until", null, { COND: { block: blk("robot_sense", { S: "obstacle()" }) }, DO: { block: blk("robot_forward", { N: 2 }) } }),
    blk("robot_drop"),
    blk("robot_led", { C: "green" }),
  ));
  const m = missionById("coral-reef");
  const { trace, error } = runJs(code, m.world);
  assert(!error, error);
  assert(m.check(trace, m.world).ok, code);
});
test("blocks: loose blocks without a start block do nothing", () => {
  assert(blocksToJs({ blocks: { blocks: [blk("robot_forward", { N: 10 })] } }) === "", "generated code without a start block");
});
test("blocks: generated code is readable JavaScript", () => {
  const code = blocksToJs(ws(blk("robot_repeat", { N: 2 }, { DO: { block: blk("robot_turn_left", { N: 90 }) } })));
  assert(code === "for (let i = 0; i < 2; i++) {\n  turnLeft(90);\n}\n", JSON.stringify(code));
});
// Common wrong answers get the right "not yet" message.
const WRONG = [
  ["treasure-vault", `unlock(); forward(90);`, /opened for a weak passcode/],
  ["treasure-vault", `let c = nextCode(); while (c !== "") { if (c.length >= 4) { unlock(); forward(90); break; } beep(); c = nextCode(); }`, /opened for a weak passcode/],
  ["space-station", `const a = { forward: (n) => forward(n), left: (n) => turnLeft(n) }; let m = nextMessage(); while (m !== "") { const [w, n] = m.split(" "); if (w === "photo") photo(); else if (a[w]) a[w](Number(n)); else display("Sorry"); m = nextMessage(); }`, /kept going after "stop"/],
  ["space-station", `let m = nextMessage(); while (m !== "") { const [w, n] = m.split(" "); if (w === "stop") break; if (w === "forward") forward(Number(n)); if (w === "left") turnLeft(Number(n)); if (w === "photo") photo(); m = nextMessage(); }`, /polite refusal/],
  ["rocket-countdown", `for (const n of [5, 4, 3, 2, 1]) display(n); launch(); backward(35);`, /Wait 1 second/],
  ["rocket-countdown", `let t = 5; while (t > 0) { display(t); wait(1); t--; } backward(35);`, /launch\(\)/],
  ["beach-toss", `toss(88);`, /Print the distance/],
  ["beach-toss", `const d = 4 * 20; console.log(d); toss(d);`, /Print the distance|short/],
  ["beach-toss", `console.log(88); toss(70);`, /18 cm short/],
  ["puppy-walk", `for (let i = 0; i < 4; i++) { forward(70); turnLeft(90); }`, /1 of 2 laps/],
  ["puppy-walk", `forward(40); turnLeft(90); forward(60);`, /Splash/],
  ["dance-party", `display("Hi"); led("red"); beep(); turnLeft(360);`, /2 different light colours/],
  ["paint-a-square", `for (let i = 0; i < 4; i++) { forward(30); turnLeft(90); } beep();`, /pen down first/],
  ["paint-a-square", `penDown("red"); for (let i = 0; i < 4; i++) { forward(30); turnLeft(90); }`, /Beep to show it/],
  ["wave-code-lock", `wait(3); let n = 0; while (waved()) n++; if (n >= 2) { unlock(); forward(98); }`, /wrong number of waves/],
  ["wave-code-lock", `for (let r = 0; r < 3; r++) { wait(3); let n = 0; while (waved()) n++; if (n === 3) { unlock(); forward(98); break; } else { display("Too few"); beep(); } }`, /Too many/],
  ["wave-code-lock", `for (let r = 0; r < 3; r++) { wait(3); let n = 0; while (waved()) n++; if (n === 3) { unlock(); break; } else if (n < 3) { display("Too few"); beep(); } else { display("Too many"); beep(); } }`, /grab the chest/],
  ["wave-concert", `forward(55); play("C"); play("E"); play("G");`, /before the wave/],
  ["egg-hunt", `forward(95); beep();`, /counted 0 of 3 eggs/],
  ["fire-rescue", `beep(); forward(85); turnLeft(90); forward(40);`, /spray/],
  ["fire-rescue", `beep(); forward(85); turnLeft(90); forward(80);`, /bumped the building/],
  ["museum-night", `while (!obstacle()) forward(2);`, /turn left/],
  ["museum-night", `let t = 0; while (true) { if (obstacle()) { if (t === 1) break; turnLeft(90); t++; } else forward(2); } photo();`, /Light on in the dark/],
  ["museum-night", `let t = 0; while (true) { if (light() < 30) led("white"); else led("off"); if (obstacle()) { if (t === 1) break; turnLeft(90); t++; } else forward(2); }`, /photo\(\)/],
  ["crystal-mine", `forward(40); turnLeft(90); forward(50); turnRight(90); forward(83);`, /print the total cost/],
  ["solar-farm", `forward(120); turnRight(90); forward(55); turnRight(90); forward(105); record("power", power());`, /before and after|once before/],
  ["mars-flag", `while (distance() > 14) { forward(2); }`, /drop\(\) the flag|Aim for 5 to 20/],
];

for (const [id, code, expect] of WRONG) {
  test(`${id}: wrong answer is caught (${String(expect).slice(1, 30)}...)`, () => {
    const m = missionById(id);
    const { trace, error } = runJs(code, m.world);
    assert(!error, error);
    const r = m.check(trace, m.world);
    assert(!r.ok && expect.test(r.message), r.message);
  });
}

// Blocks: an Explorers or Builders child can finish their levels with blocks alone.
test("blocks: every Explorers and Builders level can be solved with blocks", () => {
  const f = (N) => blk("robot_forward", { N }), L = (N) => blk("robot_turn_left", { N }), R = (N) => blk("robot_turn_right", { N });
  const STACKS = {
    "egg-hunt": [f(20), blk("robot_beep"), f(20), blk("robot_beep"), f(20), blk("robot_beep"), f(35)],
    "wave-concert": [blk("robot_wait_wave"), f(55), blk("robot_play", { N: "C" }), blk("robot_play", { N: "E" }), blk("robot_play", { N: "G" })],
    "coral-reef": [blk("robot_until", null, { COND: { block: blk("robot_sense", { S: "obstacle()" }) }, DO: { block: f(2) } }), blk("robot_drop"), blk("robot_led", { C: "green" })],
    "snowy-igloo": [f(50), L(90), f(55), R(90), f(45)],
    "paint-a-square": [blk("robot_pen_down", { C: "red" }), blk("robot_repeat", { N: 4 }, { DO: { block: chain([f(30), L(90)]) } }), blk("robot_pen_up"), blk("robot_beep")],
    "dance-party": [blk("robot_display", { T: "Hi I'm Bolt" }), blk("robot_led", { C: "blue" }), blk("robot_beep"), blk("robot_led", { C: "purple" }), L(360)],
    "night-train": [blk("robot_repeat", { N: 72 }, { DO: { block: chain([f(2), blk("robot_if_else", null, { COND: { block: blk("robot_sense", { S: "light() < 30" }) }, DO: { block: blk("robot_led", { C: "yellow" }) }, ELSE: { block: blk("robot_led", { C: "off" }) } })]) } })],
    "puppy-walk": [blk("robot_repeat", { N: 8 }, { DO: { block: chain([f(70), L(90)]) } })],
    "bloom-garden": [f(30), blk("robot_wait", { N: 1 }), L(90), f(35), blk("robot_wait", { N: 1 }), R(90), f(50), blk("robot_wait", { N: 1 }), R(90), f(35), L(90), f(50), blk("robot_wait", { N: 1 })],
    "fire-rescue": [blk("robot_beep"), f(85), L(90), f(40), blk("robot_spray")],
  };
  for (const [id, list] of Object.entries(STACKS)) {
    const m = missionById(id);
    const { trace, error } = runJs(blocksToJs(ws(...list)), m.world);
    assert(!error, `${id}: ${error}`);
    const r = m.check(trace, m.world);
    assert(r.ok, `${id}: ${r.message}`);
  }
  // The other Explorers and Builders missions: their reference solution only uses what blocks can make.
  const BLOCK_CALLS = new Set(["forward", "backward", "turnLeft", "turnRight", "setSpeed", "pickUp", "drop", "beep", "play", "led", "display", "penDown", "penUp", "spray", "record", "wait", "waitForWave", "obstacle", "lineLeft", "lineRight", "onLine", "light", "waved", "distance", "colour", "itemColour", "temperature", "power", "photo", "driveFor"]);
  for (const m of MISSIONS.filter((x) => (x.program === "Explorers" || x.program === "Builders") && !STACKS[x.id])) {
    const calls = [...JS[m.id].matchAll(/([A-Za-z_]\w*)\s*\(/g)].map((x) => x[1]).filter((n) => n !== "for" && n !== "while" && n !== "if");
    const bad = calls.filter((n) => !BLOCK_CALLS.has(n));
    assert(!bad.length, `${m.id}: not possible in blocks: ${bad.join(", ")}`);
    assert(!/function|=>|const |\[/.test(JS[m.id]), `${m.id}: solution uses code that blocks can't make`);
  }
});

// Pick-up reach (CEO report 2026-11-18): a toy 4 squares away, on a plain mat.
const toyWorld = () => ({ ...missionById("sandbox").world, lines: [], walls: [], zones: [], start: { x: 15, y: 30, heading: 0 }, robot: "scout", items: [{ id: "toy", x: 55, y: 30, colour: "yellow" }] });
test("pick-up: counting 4 squares onto the toy still picks it up", () => {
  for (const first of [25, 30, 32, 35, 40, 42]) {
    const { trace } = runJs(`forward(${first}); pickUp();`, toyWorld());
    assert(trace.stats.pickUps === 1, `forward(${first}) then pickUp() missed`);
  }
});
test("pick-up: a miss is counted", () => {
  const { trace } = runJs("forward(10); pickUp();", toyWorld());
  assert(trace.stats.missedPickUps === 1, "miss not counted");
});
test("pick-up never grabs an object behind the robot", () => {
  const { trace } = runJs("forward(60); pickUp();", toyWorld());
  assert(trace.stats.pickUps === 0, "grabbed the toy from behind");
});
test("new actions: pen, notes, toss, spray, launch, unlock, photo, temperature, power", () => {
  const w = toyWorld();
  const { trace, error } = runJs('penDown("blue"); forward(10); penUp(); play("G"); toss(50); spray(); launch(); unlock(); photo(); console.log(temperature(), power());', w);
  assert(!error, error);
  const st = trace.stats;
  assert(Math.round(st.inked) === 10 && st.notes.length === 1 && st.tosses.length === 1 && st.launches.length === 1 && st.unlocks.length === 1 && st.photos.length === 1, JSON.stringify(st));
  assert(trace.log[0].text === "20 0", trace.log[0].text);
  assert(/notes C, D/.test(runJs('play("H");', w).error), "bad note not explained");
  assert(/pen can be/.test(runJs('penDown("pink");', w).error), "bad pen colour not explained");
});
test("time limit stops a loop that never ends", () => {
  const { trace, error } = runJs("while (true) { turnLeft(10); }", missionById("sandbox").world);
  assert(!error, error);
  assert(trace.stoppedReason && /Time's up/.test(trace.stoppedReason), "no time-up reason");
});
test("a sensor-only loop still ends (reads take time)", () => {
  const { trace } = runJs("while (true) { distance(); }", missionById("sandbox").world);
  assert(trace.stoppedReason, "did not stop");
});
test("misspelt function names get a hint", () => {
  const { error } = runJs("Forward(10);", missionById("sandbox").world);
  assert(/Did you mean forward\?/.test(error), error);
});
test("NaN distances are explained", () => {
  const { error } = runJs("forward(0 / 0);", missionById("sandbox").world);
  assert(/NaN \(not a number\)/.test(error), error);
});
test("bad LED colour explains the choices", () => {
  const { error } = runJs('led("pink");', missionById("sandbox").world);
  assert(/can be off, red/.test(error), error);
});
test("bumping a wall stops the move and counts a bump", () => {
  const { trace } = runJs("forward(500);", missionById("coral-reef").world);
  assert(trace.stats.bumps === 1, `bumps ${trace.stats.bumps}`);
});
test("runs are deterministic (noisy sensor too)", () => {
  const w = missionById("mars-flag").world;
  const a = JSON.stringify(runJs(JS["mars-flag"], w).trace);
  const b = JSON.stringify(runJs(JS["mars-flag"], w).trace);
  assert(a === b, "two runs differ");
});
test("line follower goes round the Free build oval", () => {
  const w = missionById("sandbox").world;
  const { trace } = runJs(LINE_FOLLOWER, w);
  const onLineFrames = trace.frames.filter((f) => Math.abs(Math.hypot((f.x - 80) / 55, (f.y - 55) / 32) - 1) < 0.08).length;
  const f = trace.frames.at(-1);
  assert(onLineFrames / trace.frames.length > 0.9, `stayed near line ${Math.round(100 * onLineFrames / trace.frames.length)}%`);
  assert(trace.stats.distance > 150, `only drove ${trace.stats.distance}`);
});


// Curriculum v1.2 (CEO, 2026-11-26): the clap is replaced by a hand wave (Edison obstacle sensor).
const { BLOCK_DEFS, withIcons, migrateWorkspace, migrateCode } = await import("../../src/components/tools/robots/robotBlocks.ts");
const { REFERENCE } = await import("../../src/components/tools/robots/reference.ts");
const { PYTHON_NAMES } = await import("../../src/components/tools/robots/sim.ts");
const waveWorld = (waves) => ({ ...missionById("sandbox").world, waves });
test("wave: waitForWave() waits for the wave, then the program carries on", () => {
  const { trace, error } = runJs("waitForWave(); beep();", waveWorld([2]));
  assert(!error, error);
  const beep = trace.sounds.find((x) => x.kind === "beep");
  assert(beep && beep.t >= 1.999, `beeped at ${beep?.t}`);
  assert(trace.sounds.some((x) => x.kind === "wave" && x.t === 2), "wave event not on the timeline");
});
test("wave: waitForWave() with nobody waving gives false and does not hang", () => {
  const { trace, error } = runJs("console.log(waitForWave());", waveWorld([]));
  assert(!error && trace.log[0].text === "false", error ?? trace.log[0]?.text);
});
test("wave: waved() counts waves, so if / elif / else can act on the count (wave-count code)", () => {
  const code = `wait(3); let n = 0; while (waved()) n++; if (n === 3) { unlock(); } else if (n === 2) { beep(); } else { display("Locked"); }`;
  const open = runJs(code, waveWorld([0.5, 1, 1.5])).trace;
  assert(open.stats.unlocks.length === 1, "3 waves should unlock");
  const two = runJs(code, waveWorld([0.5, 1])).trace;
  assert(!two.stats.unlocks.length && two.stats.beeps === 1, "2 waves should beep");
  const one = runJs(code, waveWorld([1])).trace;
  assert(!one.stats.unlocks.length && one.frames.some((f) => f.display === "Locked"), "1 wave should stay locked");
});
test("wave: JS and Python names match (waitForWave / wait_for_wave, waved / waved)", () => {
  assert(PYTHON_NAMES.wait_for_wave === "waitForWave" && PYTHON_NAMES.waved === "waved", JSON.stringify(PYTHON_NAMES));
  assert(!Object.keys(PYTHON_NAMES).some((k) => /clap/i.test(k)), "a clap name is still in the Python API");
});
test("wave: no clap left in student-facing text (missions, reference, blocks)", () => {
  const text = JSON.stringify([MISSIONS.map((m) => [m.id, m.title, m.goal, m.hint, m.story, m.starter]), REFERENCE, BLOCK_DEFS]);
  assert(!/clap/i.test(text), `found: ${text.match(/.{30}clap.{30}/i)?.[0]}`);
  assert(missionById("wave-concert").title === "Wave-start concert", "Explorers S2 challenge not renamed");
});
test("wave: an old clap program still opens and runs (blocks and code are migrated)", () => {
  const old = ws(blk("robot_wait_clap"), blk("robot_if", null, { COND: { block: blk("robot_sense", { S: "clapped()" }) }, DO: { block: blk("robot_beep") } }));
  const js = blocksToJs(old);
  assert(/waitForWave\(\);/.test(js) && /if \(waved\(\)\)/.test(js), js);
  assert(!/clap/.test(JSON.stringify(migrateWorkspace(old))), "workspace not migrated");
  assert(migrateCode("waitForClap();\nwait_for_clap()\nif clapped(): beep()") === "waitForWave();\nwait_for_wave()\nif waved(): beep()", "code not migrated");
  const out = runJs("waitForClap();\nbeep();", waveWorld([1]));
  assert(out.error === null, out.error);
  assert(out.trace.stats.beeps === 1, "old clap program did not run as a wave program");
});

// Pictures-only labels, like CODEship Blocks.
test("pictures only: every block with a picture loses its words but keeps every field", () => {
  const words = withIcons(BLOCK_DEFS, "words"), icons = withIcons(BLOCK_DEFS, "icons");
  for (let i = 0; i < words.length; i++) {
    const w = words[i], p = icons[i];
    const argCount = (d) => (String(d.message0).match(/%\d+/g) ?? []).length;
    assert(argCount(w) === argCount(p) && argCount(p) === (p.args0 ?? []).length, `${p.type}: fields changed`);
    const fieldNames = (d) => (d.args0 ?? []).map((a) => a.name ?? a.type).join(",");
    assert(fieldNames(w) === fieldNames(p), `${p.type}: field names differ`);
    const firstIsPicture = p.args0?.[0]?.type === "field_image";
    if (firstIsPicture) assert(!/[A-Za-z]/.test(String(p.message0)), `${p.type}: words left: ${p.message0}`);
    assert(p.tooltip, `${p.type}: no tooltip for the adult`);
    // Dropdown values never change, so saved work opens in either mode.
    for (let k = 0; k < (w.args0 ?? []).length; k++) {
      if (w.args0[k].type !== "field_dropdown") continue;
      assert(JSON.stringify(w.args0[k].options.map((o) => o[1])) === JSON.stringify(p.args0[k].options.map((o) => o[1])), `${p.type}: dropdown values changed`);
    }
  }
  const sense = icons.find((d) => d.type === "robot_sense").args0[1];
  assert(sense.options.every((o) => typeof o[0] === "object" && o[0].src.startsWith("data:image/svg+xml")), "sense options are not pictures");
  const led = icons.find((d) => d.type === "robot_led").args0[1];
  assert(led.options.every((o) => typeof o[0] === "object"), "light colours are not swatches");
  assert(icons.find((d) => d.type === "robot_if_else").message2 === "else", "else arm label lost");
});

const RB = await import("../../src/components/tools/robots/robotBlocks.ts");
test("pictures: wave, pick up, object colour and repeat-until each have a different picture", () => {
  const icons = RB.withIcons(RB.BLOCK_DEFS, "icons");
  const pic = (type) => icons.find((d) => d.type === type).args0[0].src;
  const pics = ["robot_wait_wave", "robot_pick_up", "robot_until", "robot_repeat"].map(pic);
  assert(new Set(pics).size === pics.length, "two blocks share a picture");
  const sense = icons.find((d) => d.type === "robot_colour_is").args0[0].options.map((o) => o[0].src);
  assert(!pics.includes(sense[1]) && sense[0] !== sense[1], "object colour reuses a picture");
  const tb = RB.toolboxFor("icons");
  assert(tb.contents.every((c) => /rl-cat-icon/.test(c.cssconfig?.icon ?? "")), "category tabs are not pictures");
  assert(!RB.toolboxFor("words").contents.some((c) => c.cssconfig), "words mode changed");
});

test("Wave-code lock: the Level up of Engineers S1 Robot Lab 2 (class 3)", () => {
  const s1 = MISSIONS.filter((m) => m.program === "Engineers" && m.semester === "S1");
  // Class sets (v1.2 packs): GS1-R2 is the Wave-code lock (Core), Wave-sequence lock and Wave lockout.
  const inSet = CLASS_SETS.find((x) => x.id === "GS1-R2");
  assert(inSet.members.map((x) => `${x.id}:${x.tier}`).join(" ") === "wave-code-lock:core wave-sequence-lock:levelup wave-lockout:boss", JSON.stringify(inSet.members));
  assert(missionById("wave-code-lock").lab === 2 && missionById("wave-code-lock").classNo === 3 && s1.length === 12, s1.map((m) => m.id + ":" + m.lab).join(" "));
  assert(missionById("wave-code-lock").title === "Wave-code lock", "title");
});
test("Wave-code lock: solved with blocks alone (nested if/else on waved(), unlock block)", () => {
  const m = missionById("wave-code-lock");
  const no = (text) => [blk("robot_display", { T: text }), blk("robot_beep")];
  const ifElse = (thenList, elseList) => blk("robot_if_else", null, { COND: { block: blk("robot_sense", { S: "waved()" }) }, DO: { block: chain(thenList) }, ELSE: { block: chain(elseList) } });
  const decide = ifElse([ifElse([ifElse([ifElse(no("Too many"), [blk("robot_unlock"), blk("robot_forward", { N: 98 })])], no("Too few"))], no("Too few"))], no("Too few"));
  const program = ws(blk("robot_repeat", { N: 3 }, { DO: { block: chain([blk("robot_wait", { N: 3 }), decide]) } }));
  const js = blocksToJs(program);
  assert(/unlock\(\);/.test(js), js);
  const { trace, error } = runJs(js, m.world);
  assert(!error, error);
  const r = m.check(trace, m.world);
  assert(r.ok, r.message);
});

// ---- Curriculum v1.2 Wave 1: buttons A and B (like CyberPi), noisy colour in dim light, planted-bug blocks starter
const buttonWorld = (presses) => ({ ...missionById("sandbox").world, presses, lightZones: [] });
const PRESSES = [{ t: 2, button: "a" }, { t: 3, button: "b" }, { t: 5, button: "a" }];
test("buttons: waitForButton(\"a\") waits for the next A press and gives its name", () => {
  const { trace, error } = runJs('const b = waitForButton("a"); console.log(b); beep();', buttonWorld(PRESSES));
  assert(!error, error);
  const beep = trace.sounds.find((x) => x.kind === "beep");
  assert(beep && beep.t >= 1.999 && beep.t < 2.5 && trace.log[0].text === "a", `beep at ${beep?.t}, log ${trace.log[0]?.text}`);
  assert(trace.sounds.filter((x) => x.kind === "press").map((x) => `${x.button}@${x.t}`).join() === "a@2,b@3,a@5", "presses not on the timeline");
});
test("buttons: waitForButton(\"b\") skips A, and with no button it takes whichever comes first, one at a time", () => {
  const b = runJs('console.log(waitForButton("b")); beep();', buttonWorld(PRESSES));
  assert(b.trace.sounds.find((x) => x.kind === "beep").t >= 2.999, "B should be the press at 3 s");
  const any = runJs("for (let i = 0; i < 4; i++) console.log(waitForButton() || 'none');", buttonWorld(PRESSES));
  assert(any.trace.log.map((l) => l.text).join() === "a,b,a,none", any.trace.log.map((l) => l.text).join());
});
test("buttons: no more presses gives \"\" after a short wait and never hangs", () => {
  const { trace, error } = runJs('console.log(JSON.stringify(waitForButton("a")));', buttonWorld([]));
  assert(!error && trace.log[0].text === '""' && trace.endTime < 3, error ?? trace.log[0].text);
});
test("buttons: pressed() counts presses of one button; the other keeps its own count", () => {
  const { trace, error } = runJs('wait(6); let a = 0, b = 0; while (pressed("a")) a++; while (pressed("b")) b++; console.log(a, b);', buttonWorld(PRESSES));
  assert(!error && trace.log[0].text === "2 1", error ?? trace.log[0].text);
  const upper = runJs('wait(6); console.log(pressed("A"));', buttonWorld(PRESSES));
  assert(upper.trace.log[0].text === "true", "capital A should work too");
});
test("buttons: one program handles presses in any order (a countdown that B resets)", () => {
  // "Two buttons": A counts down from 5, B resets to 5. Three worlds, three orders.
  const program = `let n = 5; for (let i = 0; i < 400; i++) { if (pressed("a")) n--; if (pressed("b")) n = 5; wait(0.05); } console.log(n);`;
  const want = { "a,a,b": "5", "b,a,a": "3", "a,b,a": "4" };
  for (const [order, expect] of Object.entries(want)) {
    const world = buttonWorld(order.split(",").map((button, k) => ({ t: 1 + k, button })));
    const { trace, error } = runJs(program, world);
    assert(!error && trace.log[0].text === expect, `${order}: ${trace.log[0]?.text ?? error}`);
  }
});
test("buttons: a bad button name is explained", () => {
  assert(/buttons "a" and "b"/.test(runJs('pressed("c");', buttonWorld([])).error), "no explanation");
  assert(/buttons "a" and "b"/.test(runJs('waitForButton("x");', buttonWorld([])).error), "no explanation");
});
test("buttons: Python names, reference card and blocks (wait for button, button pressed) all match", () => {
  assert(PYTHON_NAMES.wait_for_button === "waitForButton" && PYTHON_NAMES.pressed === "pressed", "python names");
  assert(REFERENCE.some((r) => /waitForButton/.test(r.js) && /wait_for_button/.test(r.py)) && REFERENCE.some((r) => /pressed/.test(r.js)), "reference card");
  const js = blocksToJs(ws(blk("robot_wait_button", { BTN: "a" }), blk("robot_wait_button", { BTN: "any" }), blk("robot_if", null, { COND: { block: blk("robot_sense", { S: 'pressed("b")' }) }, DO: { block: blk("robot_beep") } })));
  assert(js === 'waitForButton("a");\nwaitForButton();\nif (pressed("b")) {\n  beep();\n}\n', JSON.stringify(js));
  const { trace, error } = runJs(blocksToJs(ws(blk("robot_wait_button", { BTN: "b" }), blk("robot_beep"))), buttonWorld(PRESSES));
  assert(!error && trace.sounds.find((x) => x.kind === "beep").t >= 2.999, error);
  const icons = RB.withIcons(RB.BLOCK_DEFS, "icons");
  const wait = icons.find((d) => d.type === "robot_wait_button");
  assert(wait.args0[0].type === "field_image" && wait.args0[1].options.every((o) => typeof o[0] === "object"), "button block is not pictures-only ready");
  const pics = icons.find((d) => d.type === "robot_sense").args0[1].options.map((o) => o[0].src);
  assert(new Set(pics).size === pics.length, "two sense options share a picture");
  assert(RB.toolboxFor("words").contents.find((c) => c.name === "Control").contents.some((b) => b.type === "robot_wait_button"), "not in the toolbox");
});
test("buttons: Free build has presses so a learner can try them (A at 2 s, B at 4 s, A at 6 s)", () => {
  const { trace } = runJs("wait(7); console.log(pressed('a'), pressed('a'), pressed('a'), pressed('b'));", missionById("sandbox").world);
  assert(trace.log[0].text === "true true false true", trace.log[0].text);
});

const dimWorld = (light, extra = {}) => ({ ...missionById("sandbox").world, lines: [], walls: [], presses: [], lightZones: [], light, dimColourBelow: 30, zones: [{ x: 0, y: 0, w: 160, h: 110, colour: "red" }], items: [{ id: "f", x: 142, y: 55, colour: "yellow" }], start: { x: 135, y: 55, heading: 0 }, ...extra });
const reads = (code, world) => runJs(code, world).trace.log.map((l) => l.text);
test("noisy colour: bright light reads true every time; dim light sometimes guesses a nearby colour", () => {
  const code = "for (let i = 0; i < 200; i++) console.log(colour());";
  const bright = reads(code, dimWorld(80));
  assert(bright.every((c) => c === "red"), "bright light was noisy");
  const dim = reads(code, dimWorld(10));
  const wrong = dim.filter((c) => c !== "red");
  assert(wrong.length >= 30 && wrong.length <= 90, `dim light: ${wrong.length} of 200 wrong`);
  assert(wrong.every((c) => ["orange", "pink"].includes(c)), `wrong colours: ${new Set(wrong)}`);
  const dark = reads(code, dimWorld(0)).filter((c) => c !== "red").length;
  assert(dark > wrong.length, `darker should be noisier: ${dark} vs ${wrong.length}`);
  assert(reads(code, dimWorld(30)).every((c) => c === "red"), "at the threshold it should not be noisy");
});
test("noisy colour: same run, same mistakes; the picture on screen stays true; worlds without the setting are never noisy", () => {
  const code = "for (let i = 0; i < 60; i++) console.log(colour(), itemColour());";
  assert(JSON.stringify(reads(code, dimWorld(10))) === JSON.stringify(reads(code, dimWorld(10))), "runs differ");
  const { trace } = runJs(code, dimWorld(10));
  assert(trace.frames.every((f) => f.sensors.colour === "red"), "a frame showed a noisy colour");
  assert(reads(code, dimWorld(10, { dimColourBelow: undefined })).every((l) => l === "red yellow"), "world without dimColourBelow is noisy");
  assert(!runJs("console.log(distance(), light());", dimWorld(10)).error, "other sensors affected");
});
test("noisy colour: itemColour() is noisy too, but \"none\" is never guessed; a majority of three readings beats single readings", () => {
  const item = reads("for (let i = 0; i < 200; i++) console.log(itemColour());", dimWorld(5));
  assert(item.some((c) => c !== "yellow") && item.every((c) => ["yellow", "orange", "white"].includes(c)), `${new Set(item)}`);
  const none = reads("for (let i = 0; i < 100; i++) console.log(itemColour());", dimWorld(5, { start: { x: 20, y: 20, heading: 0 } }));
  assert(none.every((c) => c === "none"), "none became a colour");
  const majority = reads(`for (let i = 0; i < 100; i++) { const r = [colour(), colour(), colour()]; const best = r.sort((a, b) => r.filter((x) => x === b).length - r.filter((x) => x === a).length)[0]; console.log(best); }`, dimWorld(10));
  const single = reads("for (let i = 0; i < 100; i++) console.log(colour());", dimWorld(10));
  assert(majority.filter((c) => c !== "red").length < single.filter((c) => c !== "red").length, "majority of three did not help");
});

test("planted bug: Fix the robot opens with blocks already placed (one wrong turn), and swapping that block passes", () => {
  const m = missionById("fix-robot-1");
  assert(m.blocksStarter, "no blocks starter");
  const buggy = blocksToJs(m.blocksStarter);
  assert(buggy === "forward(50);\nturnLeft(90);\nforward(30);\n", JSON.stringify(buggy));
  const first = runJs(buggy, m.world);
  assert(!m.check(first.trace, m.world).ok && /wrong|up|other way/i.test(m.check(first.trace, m.world).message), "starter should fail with a nudge");
  const fixed = JSON.parse(JSON.stringify(m.blocksStarter));
  fixed.blocks.blocks[0].next.block.next.block.type = "robot_turn_right";
  const { trace, error } = runJs(blocksToJs(fixed), m.world);
  assert(!error && m.check(trace, m.world).ok, m.check(trace, m.world).message);
  assert(m.tier === undefined && m.classNo === 8, `free practice in class 8: tier ${m.tier} class ${m.classNo}`);
  assert(!MISSIONS.filter((x) => !["fix-robot-1", "egg-hunt-fix"].includes(x.id)).some((x) => x.blocksStarter), "only planted-bug missions have a blocks starter");
  assert(!/clap/i.test(JSON.stringify(m)), "clap in the mission");
});

// Curriculum v1.2 Wave 2: the new class-pack missions (each in its own file, one section per program)
const { v12 } = await import("./v12-checks.mjs");
v12({ test, assert, runJs, missionById, MISSIONS, CLASS_SETS, blocksToJs, ws, blk, chain, JS, checkMission });

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
