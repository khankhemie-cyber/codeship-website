/**
 * Developers Robot Labs added for curriculum v1.2 (class packs, section 8):
 * Focus pod countdown, Reset wave, Serving counter, Measuring tape and Snack
 * cart. JavaScript or picture blocks; the cart uses the new driveFor(seconds).
 */
import type { Trace } from "../kit";
import { base, inZone, last, notYet, numbersIn, pass, type Mission, type World } from "../kit";
import { screenSeq, semester, spotAt, starter } from "./shared";

const DS1 = semester("Developers", "S1", "S1 Homework Timer & Focus Tool", ["Variables", "Functions"]);
const DS2 = semester("Developers", "S2", "S2 Healthy Snack Calculator", ["Operators", "Input and output"]);
const KAI = { who: "Coach Kai", face: "🧑‍🏫" };
const ANA = { who: "Chef Ana", face: "👩‍🍳" };

// ------------------------------------------------------------------ Focus pod countdown (class 3)
const POD_SCENE = { theme: "control" as const, decor: [{ kind: "console" as const, x: 14, y: 8 }, { kind: "desk" as const, x: 85, y: 50 }], zoneIcons: { pod: "lab" as const } };
const podWorld = (waves: number[]): World =>
  base({ w: 100, h: 60, robot: "racer", start: { x: 10, y: 30, heading: 0 }, waves, zones: [{ id: "pod", x: 46, y: 16, w: 30, h: 28, colour: "blue", label: "Focus pod" }] });

/** When each text first showed on the screen, in order. */
const shownAt = (trace: Trace) => {
  const out: { text: string; t: number }[] = [];
  for (const f of trace.frames) if (f.display && f.display !== out[out.length - 1]?.text) out.push({ text: f.display, t: f.t });
  return out;
};
const countdownCheck = (want: string[], what: string) => (trace: Trace, world: World) => {
  const seen = shownAt(trace);
  if (trace.stats.beeps < want.length - 1 && seen.length) return notYet(`Beep once each second of the count (${want.length - 1} beeps). ${trace.stats.beeps} so far.`);
  const first = world.waves[0] ?? 0;
  if (seen.length && seen[0].t < first - 0.01) return notYet("The screen changed before the wave. Wait for the wave first.");
  if (trace.stats.firstMoveAt >= 0 && trace.stats.firstMoveAt < first - 0.01) return notYet("The robot moved before the wave. Wait first.");
  const got = seen.map((s) => s.text).join(" ");
  if (got !== want.join(" ")) return notYet(`The screen showed: ${got || "nothing"}. It should show: ${want.join(" ")}.`);
  const gaps = seen.slice(1, -1).map((s, i) => s.t - seen[i].t);
  if (gaps.some((g) => g < 0.9)) return notYet("One number per second. Wait 1 second after each number.");
  const go = seen[seen.length - 1].t;
  if (trace.stats.firstMoveAt >= 0 && trace.stats.firstMoveAt < go - 0.01) return notYet("The robot moved before Go! Drive after the count ends.");
  if (Math.abs(trace.stats.distance - 40) > 2 || !inZone(last(trace), world.zones[0])) return notYet(`After Go!, drive 40 cm into the focus pod. You drove ${Math.round(trace.stats.distance)}.`);
  return pass(what);
};

// ------------------------------------------------------------------ Reset wave (class 4)
/** What the screen shows for the reset-wave program: waved() is true once for each wave seen since the last check. */
export function expectedReset(waves: number[]): string[] {
  const out: string[] = [];
  let t = waves[0];
  let next = 1;
  let seconds = 5;
  while (seconds > 0 && out.length < 60) {
    out.push(String(seconds));
    t += 1 + 0.02;
    if (waves[next] !== undefined && waves[next] <= t) {
      next++;
      seconds = 5;
    } else seconds -= 1;
  }
  out.push("Go!");
  return out;
}
const resetCheck = (trace: Trace, world: World) => {
  const seen = shownAt(trace);
  if (seen.length && seen[0].t < world.waves[0] - 0.01) return notYet("The count started before the first wave. Wait for the wave.");
  const want = expectedReset(world.waves);
  const got = seen.map((s) => s.text);
  if (got.join(" ") !== want.join(" ")) return notYet(`The screen showed: ${got.join(" ") || "nothing"}. It should show: ${want.join(" ")}. A second wave starts the count over from 5.`);
  return pass("Each new wave started the count over. The reset works!");
};

// ------------------------------------------------------------------ Serving counter (class 2)
const servingWorld = (presses: number): World =>
  base({ w: 100, h: 50, robot: "racer", start: { x: 50, y: 28, heading: 90 }, grid: false, presses: Array.from({ length: presses }, (_, i) => ({ t: 1 + i * 1.2, button: "a" as const })) });

// ------------------------------------------------------------------ Measuring tape (class 5)
const TAPE_WORLD = base({ w: 170, h: 50, robot: "racer", start: { x: 20, y: 25, heading: 0 }, walls: [{ x: 150, y: 0, w: 20, h: 50 }], distanceNoise: 1 });
const TAPE_SCENE = { theme: "snackbar" as const, decor: [{ kind: "umbrella" as const, x: 130, y: 8 }, { kind: "cart" as const, x: 14, y: 40 }] };
const nums = (trace: Trace) => trace.log.flatMap((l) => numbersIn(l.text));
const near = (list: number[], target: number, tol = 3) => list.findIndex((n) => Math.abs(n - target) <= tol);

// ------------------------------------------------------------------ Snack cart (class 6)
const CART_SCENE = { theme: "boardwalk" as const, decor: [{ kind: "umbrella" as const, x: 92, y: 10 }, { kind: "friend" as const, x: 100, y: 46 }], zoneIcons: { blanket: "park" as const, b1: "park" as const, b2: "park" as const } };
const cartWorld = (zones: { x: number; label: string }[]): World =>
  base({ w: 130, h: 60, robot: "racer", start: { x: 10, y: 30, heading: 0 }, zones: zones.map((z, i) => ({ id: zones.length > 1 ? `b${i + 1}` : "blanket", x: z.x - 8, y: 16, w: 16, h: 28, colour: "red" as const, label: z.label })) });

export const DEVELOPER_V12: Mission[] = [
  DS1(2, {
    id: "focus-pod-1",
    title: "Focus pod countdown",
    story: { ...KAI, says: "When I wave, count me down from 5 so I can get focused. Then drive me into the focus pod. Write one function, countdown(), that shows 5 to 1, one per second, and then Go!" },
    goal: 'Wait for the wave. Call countdown(): show 5, 4, 3, 2, 1 (one per second, with a beep each time), then "Go!". Then drive 40 cm into the pod.',
    hint: 'function countdown() { let seconds = 5; while (seconds > 0) { display(seconds); beep(); wait(1); seconds = seconds - 1; } display("Go!"); }  Then waitForWave(); countdown(); forward(40);',
    scene: POD_SCENE,
    world: podWorld([2]),
    check: countdownCheck(["5", "4", "3", "2", "1", "Go!"], "5, 4, 3, 2, 1, Go! One function did the whole count, and the wave started it."),
    starter: starter("Focus pod countdown", 'function countdown() {\n  // show 5 to 1, one per second, a beep each time, then "Go!"\n}\nwaitForWave();\ncountdown();\nforward(40);\n', 'def countdown():\n    # show 5 to 1, one per second, then "Go!"\n    pass\n\nwait_for_wave()\ncountdown()\nforward(40)\n'),
  }),
  DS1(2, {
    id: "focus-pod-2",
    title: "Focus pod: countdown(n)",
    story: { ...KAI, says: "Now countdown needs a parameter, n. I'll wave once for a quick 3-second test. Then I'll wave again for the real 6-second count. Two waves, two calls, one function." },
    goal: 'Make countdown(n). After the first wave, count down from 3. After the second wave, count down from 6. Then drive 40 cm into the pod.',
    hint: "function countdown(n) { ... } Then waitForWave(); countdown(3); waitForWave(); countdown(6); forward(40);",
    scene: POD_SCENE,
    world: podWorld([2, 8]),
    check(trace, world) {
      const want = ["3", "2", "1", "Go!", "6", "5", "4", "3", "2", "1", "Go!"];
      const seen = shownAt(trace);
      if (seen.length && seen[0].t < 1.99) return notYet("The screen changed before the first wave. Wait for the wave.");
      if (seen.some((s, i) => s.text === "6" && i > 0 && s.t < 7.99)) return notYet("The real count should start at the second wave.");
      const got = seen.map((s) => s.text).join(" ");
      if (got !== want.join(" ")) return notYet(`The screen showed: ${got || "nothing"}. It should show: ${want.join(" ")}.`);
      const go = seen[seen.length - 1].t;
      if (trace.stats.firstMoveAt >= 0 && trace.stats.firstMoveAt < go - 0.01) return notYet("The robot moved before the last Go! Drive after the real count.");
      return Math.abs(trace.stats.distance - 40) <= 2 && inZone(last(trace), world.zones[0]) ? pass("A test count of 3, then the real count of 6, from one function with a parameter!") : notYet("After the last Go!, drive 40 cm into the focus pod.");
    },
    starter: starter("Focus pod: countdown(n)", 'function countdown(n) {\n  // count down from n, then "Go!"\n}\nwaitForWave();\ncountdown(3);\n', 'def countdown(n):\n    # count down from n, then "Go!"\n    pass\n\nwait_for_wave()\ncountdown(3)\n'),
  }),
  DS1(2, {
    id: "focus-pod-3",
    title: "Focus pod: count the waves",
    story: { ...KAI, says: "Today I will wave as many times as I like in 3 seconds. Count my waves with waved(). The number of waves is where the countdown starts!" },
    goal: 'Wait 3 seconds, counting every wave with waved(). Then countdown(n) from that number, show "Go!", and drive 40 cm into the pod.',
    hint: "wait(3); let n = 0; while (waved()) { n = n + 1; } then countdown(n); forward(40);",
    scene: POD_SCENE,
    world: podWorld([0.5, 1.2, 1.9, 2.6]),
    variants: [{ label: "two-wave", world: podWorld([1.1, 2.3]) }],
    check(trace, world) {
      const n = world.waves.filter((w) => w <= 3).length;
      const want = [...Array.from({ length: n }, (_, i) => String(n - i)), "Go!"];
      const seen = shownAt(trace);
      if (seen.length && seen[0].t < 2.99) return notYet("Count the waves for 3 seconds first, then start the countdown.");
      const got = seen.map((s) => s.text).join(" ");
      if (got !== want.join(" ")) return notYet(`Kai waved ${n} times, so the screen should show: ${want.join(" ")}. It showed: ${got || "nothing"}.`);
      return Math.abs(trace.stats.distance - 40) <= 2 && inZone(last(trace), world.zones[0]) ? pass(`${n} waves, a countdown from ${n}. The number came from the world, not from you!`) : notYet("After Go!, drive 40 cm into the focus pod.");
    },
    starter: starter("Focus pod: count the waves", 'function countdown(n) {\n  // count down from n, then "Go!"\n}\nwait(3);\nlet n = 0;\nwhile (waved()) {\n  n = n + 1;\n}\n', 'def countdown(n):\n    # count down from n, then "Go!"\n    pass\n\nwait(3)\nn = 0\nwhile waved():\n    n = n + 1\n'),
  }),
  DS1(3, {
    id: "reset-wave-1",
    title: "Reset wave",
    story: { ...KAI, says: "Wave to start my five-second focus count. If I get distracted and wave again, start me over from 5! Check for a wave every second." },
    goal: "Wait for a wave, then count down from 5, checking for a wave each second. A new wave starts the count over at 5. At 0 show Go!",
    hint: "waitForWave(); let seconds = 5; while (seconds > 0) { display(seconds); wait(1); if (waved()) { seconds = 5; } else { seconds = seconds - 1; } } display(\"Go!\");",
    scene: { theme: "control", decor: [{ kind: "console", x: 14, y: 8 }, { kind: "desk", x: 85, y: 50 }] },
    world: base({ w: 100, h: 60, robot: "racer", start: { x: 50, y: 32, heading: 90 }, waves: [1, 3.5] }),
    check: resetCheck,
    starter: starter("Reset wave", "waitForWave();\nlet seconds = 5;\n", "wait_for_wave()\nseconds = 5\n"),
  }),
  DS1(3, {
    id: "reset-wave-2",
    title: "Reset wave: other days",
    story: { ...KAI, says: "Kai gets distracted at different times on different days. One program has to work on every day. Run it on both mats." },
    goal: "The same reset-wave program must work when the waves come at different times. It has to pass on both mats.",
    hint: "Don't hard-code when the wave comes. Check waved() every second, whatever the day.",
    scene: { theme: "control", decor: [{ kind: "console", x: 14, y: 8 }, { kind: "desk", x: 85, y: 50 }] },
    world: base({ w: 100, h: 60, robot: "racer", start: { x: 50, y: 32, heading: 90 }, waves: [1, 3.5] }),
    variants: [{ label: "second day", world: base({ w: 100, h: 60, robot: "racer", start: { x: 50, y: 32, heading: 90 }, waves: [0.5, 2.2, 6] }) }],
    check: resetCheck,
    starter: starter("Reset wave: other days", "waitForWave();\nlet seconds = 5;\n", "wait_for_wave()\nseconds = 5\n"),
  }),

  // ------------------------------------------------------------------ Developers S2
  DS2(1, {
    id: "serving-counter",
    title: "Serving counter",
    story: { who: "Chef Ana", face: "👩‍🍳", says: "My snack stand has a clicker: button A counts one serving each press. Count the presses, show how many servings, then show the grams: each serving is 90 g." },
    goal: "Count the presses of button A. Show the number of servings, then show servings × 90 g. It has to work for 1, 3 and 5 presses.",
    hint: 'wait(7); let servings = 0; while (pressed("a")) { servings = servings + 1; } display(servings); wait(1); display(servings * 90);',
    scene: { theme: "snackbar", decor: [{ kind: "umbrella", x: 14, y: 8 }, { kind: "cart", x: 80, y: 42 }] },
    world: servingWorld(3),
    variants: [{ label: "1-press", world: servingWorld(1) }, { label: "5-press", world: servingWorld(5) }],
    check(trace, world) {
      const n = world.presses!.length;
      const seen = screenSeq(trace);
      const at = seen.findIndex((s) => numbersIn(s)[0] === n && !numbersIn(s)[1]);
      if (at < 0) return notYet(`${world.presses!.length} presses. Show the number of servings: ${n}.`);
      const grams = seen.slice(at + 1).some((s) => numbersIn(s).includes(n * 90));
      return grams ? pass(`${n} servings is ${n * 90} g. Counting and multiplying, in code!`) : notYet(`Now show the grams: ${n} × 90 = ${n * 90}.`);
    },
    starter: starter("Serving counter", 'wait(7);\nlet servings = 0;\nwhile (pressed("a")) {\n  servings = servings + 1;\n}\n', 'wait(7)\nservings = 0\nwhile pressed("a"):\n    servings = servings + 1\n'),
  }),
  DS2(4, {
    id: "measuring-tape",
    title: "Measuring tape",
    story: { ...ANA, says: "How far does my cart roll? Print the distance to the wall, drive, print it again, and tell me how far it went." },
    goal: "Print distance() to the wall. Drive forward(30). Print distance() again. Then print how far the robot moved by subtraction (before minus after).",
    hint: "let before = distance(); print it; forward(30); let after = distance(); print it; print(before - after).",
    scene: TAPE_SCENE,
    world: TAPE_WORLD,
    check(trace) {
      if (Math.abs(trace.stats.distance - 30) > 1) return notYet(`Drive forward(30). You drove ${Math.round(trace.stats.distance)}.`);
      const list = nums(trace);
      if (list.length < 3) return notYet("Print three numbers: the distance before, the distance after, and the gap.");
      if (near(list, 30) < 0) return notYet("The printed gap should be about 30. Subtract the two readings: before - after.");
      return pass("Before, after, and the gap: about 30 cm. You measured with the sensor!");
    },
    starter: starter("Measuring tape", "let before = distance();\nconsole.log(before);\n", "before = distance()\nprint(before)\n"),
  }),
  DS2(4, {
    id: "measure-function",
    title: "Measuring tape: measure(cm)",
    story: { ...ANA, says: "Let's measure three trips, 10, 20 and 30 cm, with one function. measure(cm) drives that far and prints how far the sensor says it moved." },
    goal: "Write measure(cm): read distance(), drive forward(cm), read again, print the gap. Call it for 10, 20 and 30.",
    hint: "function measure(cm) { let before = distance(); forward(cm); let after = distance(); console.log(before - after); }",
    scene: TAPE_SCENE,
    world: TAPE_WORLD,
    check(trace) {
      if (Math.abs(trace.stats.distance - 60) > 2) return notYet(`Three trips of 10, 20 and 30 add up to 60. You drove ${Math.round(trace.stats.distance)}.`);
      const list = nums(trace);
      let from = 0;
      for (const want of [10, 20, 30]) {
        const i = near(list.slice(from), want, 2.5);
        if (i < 0) return notYet(`No printed gap of about ${want}. Print the gap for each trip.`);
        from += i + 1;
      }
      return pass("10, 20, 30: one function measured all three trips.");
    },
    starter: starter("Measuring tape: measure(cm)", "function measure(cm) {\n  // read distance, drive, read again, print the gap\n}\nmeasure(10);\n", "def measure(cm):\n    # read distance, drive, read again, print the gap\n    pass\n\nmeasure(10)\n"),
  }),
  DS2(4, {
    id: "measure-error",
    title: "Measuring tape: how far off?",
    story: { ...ANA, says: "No robot is perfect. After each trip, print the error: how far it really moved (before minus after) minus how far you asked it to go. Zero is perfect!" },
    goal: "In measure(cm), also print the error: (before - after) - cm. Call it for 10, 20 and 30.",
    hint: "console.log((before - after) - cm); An error close to 0 means a good measurement.",
    scene: TAPE_SCENE,
    world: TAPE_WORLD,
    check(trace) {
      if (Math.abs(trace.stats.distance - 60) > 2) return notYet(`Three trips of 10, 20 and 30 add up to 60. You drove ${Math.round(trace.stats.distance)}.`);
      const list = nums(trace);
      const gaps = [10, 20, 30].every((w) => near(list, w, 2.5) >= 0);
      const errors = list.filter((n) => Math.abs(n) <= 3).length;
      if (!gaps) return notYet("Print the gap for each trip (about 10, 20 and 30) as well as the error.");
      return errors >= 3 ? pass("Three errors, all close to 0. Now you know how good your tape is.") : notYet(`${errors} of 3 errors printed. Print (before - after) - cm for every trip.`);
    },
    starter: starter("Measuring tape: how far off?", "function measure(cm) {\n  // print the gap, then the error\n}\nmeasure(10);\n", "def measure(cm):\n    # print the gap, then the error\n    pass\n\nmeasure(10)\n"),
  }),
  DS2(5, {
    id: "snack-cart-1",
    title: "Snack cart",
    story: { ...ANA, says: "My cart goes 20 centimetres a second. Get the snack onto the blanket, and print the distance you expect BEFORE you start. Speed times seconds!" },
    goal: "Predict the distance (speed × seconds) and print it. Then driveFor(3) so the cart stops on the blanket, 60 cm away.",
    hint: "let speed = 20; let seconds = 3; console.log(speed * seconds); driveFor(seconds);",
    scene: CART_SCENE,
    world: cartWorld([{ x: 70, label: "Blanket" }]),
    check(trace, world) {
      const printed = trace.log.find((l) => numbersIn(l.text).some((n) => Math.abs(n - 60) < 0.5));
      if (!printed) return notYet("Print your prediction first: speed × seconds should be 60.");
      if (trace.stats.firstMoveAt >= 0 && printed.t > trace.stats.firstMoveAt + 0.01) return notYet("Print the prediction BEFORE the cart drives, not after.");
      const f = last(trace);
      if (f.x > world.zones[0].x + world.zones[0].w) return notYet("The cart overshot the blanket. Check speed × seconds.");
      return inZone(f, world.zones[0]) ? pass("Predicted 60 cm, drove 3 seconds, landed on the blanket. Speed × time works!") : notYet("The cart stopped short of the blanket. Use driveFor(seconds).");
    },
    starter: starter("Snack cart", "let speed = 20;\nlet seconds = 3;\n", "speed = 20\nseconds = 3\n"),
  }),
  DS2(5, {
    id: "snack-cart-2",
    title: "Snack cart: how long?",
    story: { ...ANA, says: "A farther blanket today: 70 cm away. The cart still goes 20 cm a second. Work out the time with distance ÷ speed, then driveFor that many seconds." },
    goal: "The blanket is 70 cm away and the cart goes 20 cm a second. Calculate the time (distance / speed) and driveFor it.",
    hint: "let seconds = 70 / 20; driveFor(seconds);",
    scene: CART_SCENE,
    world: cartWorld([{ x: 80, label: "Blanket" }]),
    check(trace, world) {
      const f = last(trace);
      if (f.x > world.zones[0].x + world.zones[0].w) return notYet("The cart overshot the blanket. Time = distance ÷ speed = 70 ÷ 20.");
      return inZone(f, world.zones[0]) ? pass("70 ÷ 20 = 3.5 seconds. Right on the blanket!") : notYet("The cart stopped short. Time = distance ÷ speed.");
    },
    starter: starter("Snack cart: how long?", "let far = 70;\nlet speed = 20;\n", "far = 70\nspeed = 20\n"),
  }),
  DS2(5, {
    id: "snack-cart-3",
    title: "Snack cart: two blankets",
    story: { ...ANA, says: "Two blankets, 40 cm and 90 cm from the start. Stop on the first for a second so the first friend can grab a snack, then roll on to the second blanket." },
    goal: "Stop on blanket 1 (40 cm) and wait 1 second. Then drive on to blanket 2 (90 cm from the start).",
    hint: "driveFor(2); wait(1); driveFor(2.5); The second trip is 50 cm.",
    scene: CART_SCENE,
    world: cartWorld([{ x: 50, label: "Blanket 1" }, { x: 100, label: "Blanket 2" }]),
    check(trace, world) {
      const [b1, b2] = world.zones;
      const stops = trace.frames.filter((f) => inZone(f, b1));
      if (!stops.length) return notYet("The cart never stopped on blanket 1.");
      const stay = stops[stops.length - 1].t - stops[0].t;
      const last2 = last(trace);
      if (last2.x > b2.x + b2.w) return notYet("The cart overshot blanket 2.");
      if (!inZone(last2, b2)) return notYet("Roll on to blanket 2 after the wait.");
      return stay >= 1 ? pass("Two blankets, one stop, one wait. The cart delivered!") : notYet("Stay on blanket 1 for 1 second before you roll on.");
    },
    starter: starter("Snack cart: two blankets", "driveFor(2);\n", "drive_for(2)\n"),
  }),
];
void spotAt;
