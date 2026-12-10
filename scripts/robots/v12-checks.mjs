// Extra acceptance checks for the curriculum v1.2 Wave 2 Robot Lab missions: the new tiers of each class set,
// the wrong answers each one explains, and the planted-bug starters. Called from test-robots.mjs.

export function v12(t) {
  const { test, assert, runJs, missionById, MISSIONS, CLASS_SETS, blocksToJs, JS, checkMission } = t;
  const run = (id, code) => { const m = missionById(id); const { trace, error } = runJs(code, m.world); assert(!error, `${id}: ${error}`); return { m, trace, r: checkMission(m, trace, (m.variants ?? []).map((v) => runJs(code, v.world))) }; };
  const nope = (id, code, re) => { const { r } = run(id, code); assert(!r.ok && re.test(r.message), `${id}: expected a nudge ${re}, got ${r.ok ? "a pass" : r.message}`); };

  // ---------------------------------------------------------------- the class sets
  const SETS = {
    "ES1-R1": "farm-rooster:core rooster-back:levelup hen-corner:boss",
    "ES1-R2": "wave-go:core wave-back:levelup wave-code:boss",
    "ES1-R3": "farm-backward:core hay-wave:levelup two-bales:boss",
    "ES1-R4": "egg-hunt:core egg-hunt-wave:levelup egg-hunt-fix:boss",
    "ES2-R1": "music-hello:core light-song:levelup hello-three:boss",
    "ES2-R2": "gym-steps:core feeling-spots:levelup guess-feeling:boss",
    "ES2-R3": "party-surprise:core wave-count-delivery:levelup three-waves:boss",
    "ES2-R4": "wave-concert:core concert-for-two:levelup encore-code:boss",
    "BS1-R1": "mebot-hello-1:core mebot-hello-2:levelup mebot-hello-3:boss",
    "BS1-R2": "rooftop-colours:core classroom-intro:levelup dance-party:boss",
    "BS1-R3": "photo-spot-1:core photo-spot-2:levelup photo-spot-3:boss",
    "BS1-R4": "dance-party:core dance-caption:levelup dance-twice:boss",
    "BS2-R1": "meadow-shade:core shade-record:levelup firefly-forest:boss",
    "BS2-R2": "firefly-forest:core owl-watch:levelup night-train:boss",
    "BS2-R3": "owl-watch:core go-outside-1:levelup go-outside-2:boss",
    "BS2-R4": "night-train:core train-record:levelup go-outside-2:boss",
    "DS1-R1": "control-crew:core hangar-trip:levelup lab-beacon:boss",
    "DS1-R2": "focus-pod-1:core focus-pod-2:levelup focus-pod-3:boss",
    "DS1-R3": "reset-wave-1:core reset-wave-2:levelup bridge-signal:boss",
    "DS1-R4": "bridge-signal:core signal-loop:levelup rocket-alert:boss",
    "DS1-R5": "depot-fuel:core",
    "DS1-R6": "rocket-countdown:core rocket-log:levelup rocket-alert:boss",
    "DS2-R2": "pier-add:core snackbar-total:levelup picnic-share:boss",
    "DS2-R4": "measuring-tape:core measure-function:levelup measure-error:boss",
    "DS2-R5": "snack-cart-1:core snack-cart-2:levelup snack-cart-3:boss",
  };
  test("v1.2 Explorers and Builders: every class set has Core, Level up and Boss as the class packs say (section 8)", () => {
    for (const [id, want] of Object.entries(SETS)) {
      const s = CLASS_SETS.find((x) => x.id === id);
      assert(s && s.members.map((x) => `${x.id}:${x.tier}`).join(" ") === want, `${id}: ${s?.members.map((x) => `${x.id}:${x.tier}`).join(" ")}`);
    }
  });

  // ---------------------------------------------------------------- Explorers S1
  test("Explorers S1: wrong answers get a kind nudge", () => {
    nope("rooster-back", "forward(30); beep();", /come home|backward/);
    nope("hen-corner", "forward(40); turnRight(90); forward(20); beep();", /other turn/);
    nope("hen-corner", "forward(60); beep();", /turn/);
    nope("wave-go", "forward(30); beep();", /left before the wave/);
    nope("wave-go", "waitForWave(); forward(30);", /beep/);
    nope("wave-back", "waitForWave(); forward(45); beep(); backward(45);", /second wave|before the second/);
    nope("wave-code", "waitForWave(); forward(55); beep(); beep();", /two waves/);
    nope("hay-wave", "forward(10); pickUp(); backward(55); drop();", /before the wave/);
    nope("two-bales", "forward(10); pickUp(); backward(55); drop();", /still in the field/);
    nope("egg-hunt-wave", "forward(20); beep(); forward(20); beep(); forward(20); beep(); forward(35);", /before the wave/);
  });
  test("Fix the egg hunt: opens with blocks that miss one beep; adding the beep passes", () => {
    const m = missionById("egg-hunt-fix");
    assert(m.blocksStarter && m.tier === "boss" && m.classNo === 8, "starter / tier");
    const buggy = blocksToJs(m.blocksStarter);
    assert(buggy === "forward(20);\nbeep();\nforward(20);\nbeep();\nforward(20);\nforward(35);\n", JSON.stringify(buggy));
    const first = runJs(buggy, m.world);
    const r = m.check(first.trace, m.world);
    assert(!r.ok && /Something is wrong in the blocks/.test(r.message), r.message);
    const fixed = JSON.parse(JSON.stringify(m.blocksStarter));
    const third = fixed.blocks.blocks[0].next.block.next.block.next.block.next.block.next.block; // the 3rd forward
    third.next = { block: { type: "robot_beep", next: third.next } };
    const out = runJs(blocksToJs(fixed), m.world);
    assert(m.check(out.trace, m.world).ok, m.check(out.trace, m.world).message);
  });

  // ---------------------------------------------------------------- Explorers S2
  test("Explorers S2: wrong answers get a kind nudge", () => {
    nope("light-song", `led("red"); play("C");`, /before the wave/);
    nope("light-song", `waitForWave(); play("C"); play("D"); play("C"); play("D");`, /red, blue, red, blue/);
    nope("hello-three", `for (let i = 0; i < 3; i++) { waitForWave(); led("green"); play("C"); play("D"); play("E"); }`, /Move the wait above/);
    nope("hello-three", `waitForWave(); led("green"); play("C"); play("D"); play("E");`, /of 9 notes/);
    nope("feeling-spots", `forward(22); led("yellow"); play("E"); play("G"); forward(36); led("yellow"); play("E"); play("G");`, /same pattern|calm/);
    nope("guess-feeling", `forward(20); led("blue"); play("C");`, /Which feeling fits|Mo's pattern/);
    nope("wave-count-delivery", `waitForWave(); forward(28); beep(); forward(28); beep(); forward(28); beep();`, /two waves/);
    nope("three-waves", `waitForWave(); for (let i = 0; i < 3; i++) { forward(28); beep(); }`, /wait inside the repeat/);
    nope("concert-for-two", `waitForWave(); forward(110); play("C"); play("E"); play("G");`, /second spotlight before|notes in spotlight 1/);
    nope("encore-code", `waitForWave(); forward(55); play("C"); play("E"); play("G"); play("C"); play("E"); play("G");`, /two waves/);
  });


  // ---------------------------------------------------------------- Builders
  test("Builders S1: Me-Bot hello, photo spots and the dance stretches explain wrong answers", () => {
    nope("mebot-hello-1", `led("blue"); display("Bolt"); forward(20); turnLeft(360); beep();`, /different order/);
    nope("mebot-hello-1", `display("Bolt"); led("blue"); forward(20); turnLeft(180); beep();`, /all the way round/);
    nope("mebot-hello-2", `display("Bolt"); led("blue"); forward(20); beep();`, /7 or more/);
    nope("mebot-hello-2", `display("Bolt"); led("blue"); forward(20); play("C"); led("green"); beep(); play("D");`, /wait/);
    nope("mebot-hello-3", `display("Bolt"); waitForWave(); forward(20); turnLeft(360); beep();`, /moved before the wave|start square/);
    nope("mebot-hello-3", `waitForWave(); led("blue"); forward(20); beep();`, /Not back on the start square/);
    nope("mebot-hello-3", `waitForWave(); led("blue"); turnLeft(90); beep();`, /facing a different way/);
    nope("photo-spot-1", `photo(); forward(40);`, /not on the spot/);
    nope("photo-spot-2", `forward(30); photo();`, /spot 2/);
    nope("photo-spot-3", `forward(25); photo(); forward(35); photo(); forward(35); photo();`, /No faces in photos/);
    nope("dance-caption", `display("Hi, I'm Bolt"); led("blue"); beep(); led("purple"); turnLeft(360);`, /caption/);
    nope("dance-twice", `display("Hi"); led("blue"); beep(); led("purple"); turnLeft(360); beep(); led("blue"); turnLeft(360);`, /different|colour/);
  });
  test("Builders S2: shade readings, Go outside? on every mat, and the train logbook", () => {
    nope("shade-record", `while (!(light() < 30)) { forward(2); } led("yellow");`, /twice/);
    nope("shade-record", `record("light", light()); while (!(light() < 30)) { forward(2); } led("yellow"); record("light", 99);`, /darker/);
    nope("go-outside-1", `forward(60);`, /dark: don't drive|dark/i);
    nope("go-outside-1", `if (light() >= 30) { forward(60); }`, /dark/i);
    nope("go-outside-2", `if (light() >= 30) { forward(65); } else { led("yellow"); }`, /umbrella spot/);
    nope("train-record", `for (let i = 0; i < 72; i++) { forward(2); if (light() < 30) { led("yellow"); } else { led("off"); } }`, /No light reading from tunnel 1/);
    const m = missionById("go-outside-2");
    assert(m.variants.length === 2 && missionById("go-outside-1").variants.length === 1, "variants");
    // The page replays only the first mat, so an unfinished set of runs must not pass.
    const solo = runJs(JS["go-outside-2"], m.world);
    assert(!checkMission(m, solo.trace, []).ok, "passed without running the other mats");
  });

  test("Developers: focus pod, reset wave, measuring tape and snack cart explain wrong answers", () => {
    nope("focus-pod-1", `function countdown() { let s = 5; while (s > 0) { display(s); wait(1); s = s - 1; } display("Go!"); } countdown(); forward(40);`, /before the wave|Wait/i);
    nope("focus-pod-2", `function countdown(n) { let s = n; while (s > 0) { display(s); wait(1); s = s - 1; } display("Go!"); } waitForWave(); countdown(6); waitForWave(); countdown(3); forward(40);`, /screen showed/);
    nope("focus-pod-3", `function countdown(n) { let s = n; while (s > 0) { display(s); wait(1); s = s - 1; } display("Go!"); } wait(3); countdown(3); forward(40);`, /waved|screen should show/);
    nope("reset-wave-1", `waitForWave(); let s = 5; while (s > 0) { display(s); wait(1); s = s - 1; } display("Go!");`, /starts the count over/);
    nope("reset-wave-2", `waitForWave(); let s = 5; while (s > 0) { display(s); wait(1); if (s == 3) { s = 5; } else { s = s - 1; } if (s == 0) { s = 0; } } display("Go!");`, /screen showed/);
    nope("serving-counter", `wait(7); display(3); wait(1); display(270);`, /presses|servings/i);
    nope("measuring-tape", `forward(30);`, /Print three numbers/);
    nope("measure-error", `function measure(cm) { let b = distance(); forward(cm); let a = distance(); console.log(b - a); } measure(10); measure(20); measure(30);`, /errors/);
    nope("snack-cart-1", `forward(60);`, /prediction/);
    nope("snack-cart-1", `console.log(60); driveFor(4);`, /overshot/);
    nope("snack-cart-1", `driveFor(3); console.log(60);`, /BEFORE/);
    nope("snack-cart-2", `driveFor(3);`, /short/);
    nope("snack-cart-3", `driveFor(2); driveFor(2.5);`, /1 second/);
    nope("signal-loop", `function flash(c) { led(c); wait(0.5); led("off"); wait(0.2); } flash("red"); flash("green"); flash("blue");`, /three times/);
    nope("rocket-alert", `let t = 5; while (t > 0) { display(t); wait(1); t = t - 1; } launch(); backward(35);`, /3 notes/);
    nope("rocket-log", `let t = 5; while (t > 0) { display(t); wait(1); t = t - 1; } launch(); backward(35);`, /log line/);
  });
}
