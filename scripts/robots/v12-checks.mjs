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
  };
  test("Explorers v1.2: every class set has Core, Level up and Boss as the class packs say (section 8)", () => {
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
}
