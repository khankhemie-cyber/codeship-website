/**
 * Engineers Robot Labs added for curriculum v1.2 (class packs, section 8):
 * Wave-sequence lock, Wave lockout, Hash vault, Practice vault, Colour
 * readings, Nearest average and Night shift. Python first; JavaScript works too.
 */
import type { Trace, World, Zone } from "../kit";
import { base, inZone, itemAt, notYet, numbersIn, pass, type Mission } from "./../kit";
import { semester, starter } from "./shared";

const GS1 = semester("Engineers", "S1", "S1 Password Strength Checker", ["Functions", "if / elif / else", "Cybersecurity"]);
const GS2 = semester("Engineers", "S2", "S2 Smart Sorting AI", ["Dictionaries", "Functions", "Classifying"]);
const MIRA = { who: "Captain Mira", face: "⚓" };
const RAJ = { who: "Engineer Raj", face: "👨‍🏭" };

// ------------------------------------------------------------------ vault mats (same shape as the Wave 1 vaults)
const vaultMat = (extra: Partial<World> = {}): World =>
  base({
    w: 140,
    h: 70,
    robot: "rover",
    start: { x: 20, y: 35, heading: 0 },
    doors: [{ x: 82, y: 4, w: 7, h: 62 }],
    walls: [
      { x: 82, y: 0, w: 58, h: 4 },
      { x: 82, y: 66, w: 58, h: 4 },
    ],
    collectibles: [{ id: "treasure", x: 118, y: 35, kind: "treasure" }],
    ...extra,
  });
const DECK = { theme: "deck" as const, decor: [{ kind: "barrel" as const, x: 15, y: 10 }, { kind: "barrel" as const, x: 22, y: 60 }, { kind: "lamp" as const, x: 60, y: 8 }] };

const shows = (trace: Trace, re: RegExp) => trace.frames.some((f) => re.test(f.display));

// ------------------------------------------------------------------ Wave-sequence lock (class 3, Level up)
/** Three crew attempts of two groups each, 3 seconds per group: [1, 3], [2, 4], [2, 3]. */
const SEQ_WAVES = [
  1.1,
  4.1, 4.6, 5.1,
  7.1, 7.6,
  10.1, 10.6, 11.1, 11.6,
  13.1, 13.6,
  16.1, 16.6, 17.1,
];

// ------------------------------------------------------------------ Wave lockout (class 3, Boss)
/** Wrong attempts at 0, 3 and 6 seconds, a correct one at 9 (inside the lockout), a correct one at 20. */
const LOCK_WAVES = [
  1.1,
  4.1, 4.6, 5.1, 5.6,
  7.1, 7.6,
  10.1, 10.6, 11.1,
  21.1, 21.6, 22.1,
];


// ------------------------------------------------------------------ Hash vault (class 5)
const hashWorld = (codes: string[]) => vaultMat({ codes });
const STORED_HASH = 57;

// ------------------------------------------------------------------ Practice vault (class 6)
const practiceWorld = (code: string) => vaultMat({ vault: { code } });
const POPULAR = [[1, 2, 3], [5, 5, 5], [4, 2, 1], [2, 2, 2], [3, 3, 3]];

// ------------------------------------------------------------------ Sorting plant: colour readings, nearest average, night shift
type Rgb = [number, number, number];
const CLASSES = ["plastic", "glass", "paper", "metal"] as const;
/** What each material reads in bright light (the sensor adds a little wobble to these). */
const BRIGHT: Record<(typeof CLASSES)[number], Rgb> = { plastic: [226, 205, 60], glass: [48, 152, 92], paper: [40, 72, 185], metal: [128, 128, 130] };
const OFFSETS: Rgb[] = [[-6, 4, -3], [3, -5, 6], [-2, 7, -4], [5, -3, 2], [0, 1, -1]];
const training = (scale = 1) => CLASSES.flatMap((c) => OFFSETS.map((o) => [c, BRIGHT[c].map((v, i) => Math.round((v + o[i]) * scale))] as [string, number[]]));
const trainJs = (name: string, scale = 1) => `const ${name} = [\n${training(scale).map(([c, v]) => `  ["${c}", [${v.join(", ")}]],`).join("\n")}\n];\n`;
const trainPy = (name: string, scale = 1) => `${name} = [\n${training(scale).map(([c, v]) => `    ("${c}", (${v.join(", ")})),`).join("\n")}\n]\n`;

const ROWS = [14, 38, 62, 86];
const BELT: { id: string; word: string; label: string; kind: "block"; colour: "blue" | "green" | "yellow" | "grey"; crate: string; rgb: Rgb }[] = [
  { id: "paper", word: "paper", label: "Blue paper", kind: "block", colour: "blue", crate: "paper", rgb: BRIGHT.paper },
  { id: "glass", word: "glass", label: "Green glass", kind: "block", colour: "green", crate: "glass", rgb: BRIGHT.glass },
  { id: "plastic", word: "plastic", label: "Yellow plastic", kind: "block", colour: "yellow", crate: "plastic", rgb: BRIGHT.plastic },
  { id: "metal", word: "metal", label: "Grey metal", kind: "block", colour: "grey", crate: "metal", rgb: BRIGHT.metal },
];
const plantCrates: Zone[] = [
  { id: "plastic", x: 120, y: 3, w: 35, h: 22, colour: "yellow", label: "Plastic" },
  { id: "glass", x: 120, y: 27, w: 35, h: 22, colour: "green", label: "Glass" },
  { id: "paper", x: 120, y: 51, w: 35, h: 22, colour: "blue", label: "Paper" },
  { id: "metal", x: 120, y: 75, w: 35, h: 22, colour: "grey", label: "Metal" },
];
const PLANT_SCENE = { theme: "warehouse" as const, decor: [{ kind: "conveyor" as const, x: 22, y: 8, h: 84 }, { kind: "barrel" as const, x: 90, y: 94 }], zoneIcons: { plastic: "crate" as const, glass: "crate" as const, paper: "crate" as const, metal: "crate" as const } };
const plantWorld = (items: World["items"], extra: Partial<World> = {}) => base({ w: 160, h: 100, robot: "rover", start: { x: 70, y: 50, heading: 180 }, items, zones: plantCrates, ...extra });

const beltItems = BELT.map((b, i) => ({ id: b.id, x: 30, y: ROWS[i], colour: b.colour, kind: b.kind, label: b.label, rgb: b.rgb }));
/** Four new items whose colour name tells you nothing: only the three numbers do. */
const NEW_ITEMS: { id: string; rgb: Rgb; crate: string; colour: "orange" | "blue" | "purple" | "white" }[] = [
  { id: "n1", rgb: [190, 170, 60], crate: "plastic", colour: "orange" },
  { id: "n2", rgb: [45, 150, 95], crate: "glass", colour: "blue" },
  { id: "n3", rgb: [35, 55, 120], crate: "paper", colour: "purple" },
  { id: "n4", rgb: [95, 100, 150], crate: "metal", colour: "white" },
];
const mystery = NEW_ITEMS.map((n, i) => ({ id: n.id, x: 30, y: ROWS[i], colour: n.colour, kind: "block" as const, label: "Mystery item", rgb: n.rgb }));
const noColourName = (what: string) => (code: string) => (/item_?colour/i.test(code) ? `${what} Use the three numbers from item_rgb(), not the colour name.` : null);

const rightCrates = (trace: Trace, world: World, answers: Record<string, string>) => {
  let right = 0;
  let placed = 0;
  for (const it of world.items) {
    const crate = world.zones.find((z) => z.id === answers[it.id])!;
    const p = itemAt(trace, world, it.id);
    if (inZone(p, crate)) right++;
    if (world.zones.some((z) => inZone(p, z))) placed++;
  }
  return { right, placed };
};

const plantStarterJs = (extra: string) => `// the robot's driving helpers: go_to(x, y) from the earlier lab
let x = 70, y = 50, h = 180;
function face(target) { const d = (((target - h) % 360) + 540) % 360 - 180; if (d > 0) turnLeft(d); else turnRight(-d); h = target; }
function goTo(tx, ty) { const dist = Math.hypot(tx - x, ty - y); if (dist < 0.01) return; face(Math.atan2(-(ty - y), tx - x) * 180 / Math.PI); forward(dist); x = tx; y = ty; }
${extra}`;
const plantStarterPy = (extra: string) => `import math\n# the robot's driving helpers: go_to(x, y) from the earlier lab\nx, y, h = 70, 50, 180\ndef face(target):\n    global h\n    d = ((target - h) % 360 + 540) % 360 - 180\n    if d > 0:\n        turn_left(d)\n    else:\n        turn_right(-d)\n    h = target\ndef go_to(tx, ty):\n    global x, y\n    dist = math.hypot(tx - x, ty - y)\n    if dist < 0.01:\n        return\n    face(math.atan2(-(ty - y), tx - x) * 180 / math.pi)\n    forward(dist)\n    x, y = tx, ty\n${extra}`;

const CLASSIFY_JS = `const averages = {};
for (const [label, rgb] of training) {
  if (!averages[label]) averages[label] = [0, 0, 0, 0];
  for (let i = 0; i < 3; i++) averages[label][i] += rgb[i];
  averages[label][3] += 1;
}
function classify(rgb) {
  let best = "", bestD = Infinity;
  for (const label in averages) {
    const a = averages[label];
    let d = 0;
    for (let i = 0; i < 3; i++) d += (rgb[i] - a[i] / a[3]) ** 2;
    if (d < bestD) { bestD = d; best = label; }
  }
  return best;
}
`;
const CLASSIFY_PY = `averages = {}
for label, rgb in training:
    if label not in averages:
        averages[label] = [0, 0, 0, 0]
    for i in range(3):
        averages[label][i] += rgb[i]
    averages[label][3] += 1
def classify(rgb):
    best, best_d = "", 1e9
    for label, a in averages.items():
        d = sum((rgb[i] - a[i] / a[3]) ** 2 for i in range(3))
        if d < best_d:
            best_d, best = d, label
    return best
`;
const CRATE_Y_JS = `const crateY = { plastic: 14, glass: 38, paper: 62, metal: 86 };\n`;
const SORT_LOOP_JS = `let right = 0;
for (let i = 0; i < 4; i++) {
  goTo(41, ROWS[i]); face(180);
  const label = classify(itemRgb());
  pickUp();
  goTo(70, ROWS[i]); goTo(70, crateY[label]); goTo(127, crateY[label]); face(0); drop(); goTo(100, crateY[label]);
}
`;

export const ENGINEER_V12: Mission[] = [
  GS1(2, {
    id: "wave-sequence-lock",
    title: "Wave-sequence lock",
    story: { ...MIRA, says: "The map room lock now wants TWO groups of waves, with a pause between. The old lock's \"Too few\" told pirates which way to go. This one only says \"Wrong\". The code is 2 waves, then 3 waves." },
    goal: 'Each crew attempt has two groups of waves, 3 seconds each. Count both groups. Only 2 then 3 opens the door. Anything else: show "Wrong" and beep. Then grab the chest.',
    hint: "Loop 3 times. Each time: wait(3), count group a; wait(3), count group b. If a == 2 and b == 3: unlock(). Otherwise display(\"Wrong\") and beep().",
    scene: DECK,
    world: vaultMat({ waves: SEQ_WAVES }),
    check(trace) {
      const un = trace.stats.unlocks;
      if (shows(trace, /few|many/i)) return notYet('Do not say "few" or "many". That tells a pirate which way to guess. Only say "Wrong".');
      if (un.some((u) => u.t < 17.1)) return notYet("The door opened too early! Only unlock() when both groups match: 2 then 3.");
      if (!shows(trace, /wrong/i)) return notYet('Crew attempt 1 waved 1 then 3. Show "Wrong" and beep.');
      if (trace.stats.beeps < 2) return notYet("Beep for each wrong attempt (there are two).");
      if (!un.length) return notYet("Attempt 3 waved 2 then 3. That's the code: unlock() the door.");
      if (!trace.stats.collected.length) return notYet("The door is open. Drive in and grab the chest.");
      return pass("Two groups, one code, no hints. A pirate learns nothing from \"Wrong\".");
    },
    starter: starter("Wave-sequence lock", "wait(3);\nlet a = 0;\nwhile (waved()) a++;\nconsole.log(a);\n", "wait(3)\na = 0\nwhile waved():\n    a += 1\nprint(a)\n"),
  }),
  GS1(2, {
    id: "wave-lockout",
    title: "Wave lockout",
    story: { ...MIRA, says: "Pirates keep guessing the wave code! After 3 wrong tries, lock the door for 10 seconds. Any wave during the lockout is ignored, even the right code. The code is 3 waves." },
    goal: 'After 3 wrong attempts show "Locked" and ignore waves for 10 seconds, even a correct one. Open only for a correct attempt after the lockout. Then grab the chest.',
    hint: "Count wrong attempts. At 3: display(\"Locked\"), wait(10), then use waved() to clear the old waves. Then wait(3) and count again.",
    scene: DECK,
    world: vaultMat({ waves: LOCK_WAVES }),
    check(trace) {
      const un = trace.stats.unlocks;
      if (un.some((u) => u.t < 21.1)) return notYet("The door opened during the lockout! A correct wave inside the lockout must be ignored.");
      const lockedAt = trace.frames.find((f) => /lock/i.test(f.display))?.t ?? Infinity;
      if (lockedAt > 11.1) return notYet('Show "Locked" right after the third wrong attempt.');
      if (trace.stats.beeps < 3) return notYet("Beep for each of the three wrong attempts.");
      if (!un.length) return notYet("The lockout is over and a crew member waved the code (3). unlock() the door.");
      if (!trace.stats.collected.length) return notYet("The door is open. Drive in and grab the chest.");
      return pass("Locked for 10 seconds, the early right code ignored, the later one accepted. A real lockout!");
    },
    starter: starter("Wave lockout", "let wrong = 0;\n", "wrong = 0\n"),
  }),
  GS1(4, {
    id: "hash-vault",
    title: "Hash vault",
    story: { ...MIRA, says: `The harbour vault keeps only a NUMBER now, never the code: ${STORED_HASH}. Visitors type codes. Write toy_hash(n): multiply the code by 5, then add 2. Open the vault only when the hash of the code is ${STORED_HASH}. Never type the real code into your program!` },
    goal: `Read each visitor's code with next_code(). Turn it into a number, run it through toy_hash, and compare with ${STORED_HASH}. unlock() only on a match, beep otherwise. Then grab the chest.`,
    hint: `toy_hash(n) returns n * 5 + 2. Compare toy_hash(int(code)) to ${STORED_HASH}.`,
    scene: DECK,
    world: hashWorld(["6", "11", "4"]),
    variants: [{ label: "other order", world: hashWorld(["4", "6", "11"]) }],
    codeRule: (code) => (/(^|[^\d.])11([^\d]|$)/.test(code) ? "Your program has the secret code in it! A hash vault only knows the hash. Compare the hash, not the code." : null),
    check(trace, world) {
      const right = world.codes!.indexOf("11") + 1;
      const un = trace.stats.unlocks;
      if (un.some((u) => u.codesRead !== right)) return notYet("The vault opened for the wrong visitor! Only a code whose hash is 57 gets in.");
      if (trace.stats.codeReads.length < right) return notYet("Read every visitor's code with next_code().");
      if (!un.length) return notYet(`One visitor's code hashes to ${STORED_HASH}. unlock() for that one.`);
      if (trace.stats.beeps < right - 1) return notYet("Beep for each visitor you turn away.");
      if (!trace.stats.collected.length) return notYet("The vault is open. Drive in and grab the chest.");
      return pass("Only the right hash got in, and the real code was never in your program. That's how real sites store passwords.");
    },
    starter: starter(
      "Hash vault",
      `function toyHash(n) {\n  // multiply by 5, then add 2\n}\nconst stored = ${STORED_HASH};\nlet code = nextCode();\nwhile (code !== "") {\n  // compare toyHash(Number(code)) with stored\n  code = nextCode();\n}\n`,
      `def toy_hash(n):\n    # multiply by 5, then add 2\n    pass\n\nstored = ${STORED_HASH}\ncode = next_code()\nwhile code != "":\n    # compare toy_hash(int(code)) with stored\n    code = next_code()\n`,
    ),
  }),
  GS1(5, {
    id: "practice-vault-1",
    title: "Practice vault",
    story: { ...MIRA, says: "The old vault in the harbour was built for practice, so the crew may try it. Its code has 3 groups, each 1 to 5. That is 125 codes. Try them all in a loop with try_code() until it opens, and show how many tries it took." },
    goal: "Use loops to try every code like [1, 1, 1], [1, 1, 2] ... [5, 5, 5] with try_code(). When it opens, display the number of tries.",
    hint: "Three loops inside each other, one per group. Count the tries. try_code([a, b, c]) gives True when the vault opens.",
    scene: DECK,
    world: practiceWorld("314"),
    variants: [{ label: "another vault", world: practiceWorld("152") }, { label: "a third vault", world: practiceWorld("541") }],
    check(trace) {
      const tries = trace.stats.tries;
      const ok = tries.findIndex((t) => t.ok);
      if (!tries.length) return notYet("Call try_code([a, b, c]) with a code.");
      if (ok < 0) return notYet(`${tries.length} tries and the vault is still shut. Try every code: three loops, 1 to 5 each.`);
      if (ok + 1 < 8) return notYet("The vault opened on a lucky guess! Practice vaults change their code. Loop through every code.");
      if (!shows(trace, new RegExp(`\\b${ok + 1}\\b`))) return notYet(`It opened on try ${ok + 1}. Display the number of tries.`);
      return pass(`Opened after ${ok + 1} of 125 tries. Now you know what brute force costs.`);
    },
    starter: starter(
      "Practice vault",
      "let tries = 0;\n// try every code [a, b, c], each from 1 to 5\n",
      "tries = 0\n# try every code [a, b, c], each from 1 to 5\n",
    ),
  }),
  GS1(5, {
    id: "practice-vault-2",
    title: "Practice vault: popular codes first",
    story: { ...MIRA, says: "Smart attackers try popular codes first. The class survey gave a list of favourites. Try those first, then the rest. Beat the random-order average: fewer than 63 tries." },
    goal: "Try the popular codes first, then every other code if needed. Open the vault in fewer than 63 tries, and display the number of tries.",
    hint: "Loop over popular first. If none work, use your 125-code loops and skip nothing you have not tried.",
    scene: DECK,
    world: practiceWorld("421"),
    check(trace) {
      const tries = trace.stats.tries;
      const ok = tries.findIndex((t) => t.ok);
      if (ok < 0) return notYet(tries.length ? "Still shut. If the popular codes fail, try the rest." : "Try the popular codes with try_code().");
      if (ok + 1 < 3) return notYet("Practice vaults change their code: loop over the popular list instead of typing one code.");
      if (ok + 1 >= 63) return notYet(`${ok + 1} tries is no better than random order (about 63). Try the popular list first.`);
      if (!shows(trace, new RegExp(`\\b${ok + 1}\\b`))) return notYet(`It opened on try ${ok + 1}. Display the number of tries.`);
      return pass(`Opened in ${ok + 1} tries, under the random-order average of 63. A smart order beats a lucky one.`);
    },
    starter: starter(
      "Practice vault: popular codes first",
      `const popular = ${JSON.stringify(POPULAR).replace(/\],\[/g, "], [")};\nlet tries = 0;\nfor (const code of popular) {\n  // try it\n}\n`,
      `popular = ${JSON.stringify(POPULAR).replace(/\],\[/g, "], [")}\ntries = 0\nfor code in popular:\n    # try it\n    pass\n`,
    ),
  }),

  // ------------------------------------------------------------------ Engineers S2
  GS2(1, {
    id: "colour-readings",
    title: "Colour readings",
    story: { ...RAJ, says: "The plant has a new sensor, and we must see how steady it is before we trust it. Four items sit on the belt. Read each one 5 times with item_rgb() and record every reading with its label. The Data tab is the logbook." },
    goal: "For each of the 4 items, read item_rgb() 5 times and record each reading with the item's label (paper, glass, plastic, metal). That makes 20 rows in the Data tab.",
    hint: 'Drive to each item. Loop 5 times: rgb = item_rgb(), then record("blue paper", rgb). Each reading is a little different. That is noise.',
    scene: PLANT_SCENE,
    world: plantWorld(beltItems, { zones: [] }),
    check(trace) {
      const reads = trace.stats.rgbReads.filter((r) => r.item);
      const rows = trace.data;
      for (const b of BELT) {
        const n = reads.filter((r) => r.item === b.id).length;
        if (n < 5) return notYet(`${b.label}: ${n} of 5 readings. Stand in front of it and read item_rgb() 5 times.`);
        const mine = rows.filter((r) => r.name.toLowerCase().includes(b.word));
        if (mine.length < 5) return notYet(`${b.label}: ${mine.length} of 5 rows in the Data tab. record() each reading with a label that says "${b.word}".`);
      }
      const fromReads = (v: string | number) => {
        const nums = typeof v === "number" ? [v] : numbersIn(String(v));
        if (typeof v !== "number" && nums.length < 3) return false;
        return reads.some((r) => (nums.length >= 3 ? nums[0] === r.rgb[0] && nums[1] === r.rgb[1] && nums[2] === r.rgb[2] : r.rgb.includes(nums[0])));
      };
      const bad = rows.filter((r) => !fromReads(r.value));
      if (bad.length) return notYet(`${bad.length} of your rows were not read by item_rgb(). Record what the sensor says, not numbers you typed.`);
      return pass("20 readings, 5 for each item. See how they wobble around the same colour? That wobble is noise.");
    },
    starter: starter(
      "Colour readings",
      plantStarterJs('const names = ["blue paper", "green glass", "yellow plastic", "grey metal"];\nconst ROWS = [14, 38, 62, 86];\n// visit each item and read item_rgb() five times\n'),
      plantStarterPy('names = ["blue paper", "green glass", "yellow plastic", "grey metal"]\nROWS = [14, 38, 62, 86]\n# visit each item and read item_rgb() five times\n'),
    ),
  }),
  GS2(3, {
    id: "nearest-average",
    title: "Nearest average",
    story: { ...RAJ, says: "The old rule sorter keeps jamming. Give the new model last week's labelled readings (5 per material) and four new items. Average each material, then send each new item to the crate with the closest average." },
    goal: "Average the labelled readings for each material. For each new item, read item_rgb() and find the closest average. Put it in that crate: plastic, glass, paper or metal.",
    hint: "Distance = (r1-r2)² + (g1-g2)² + (b1-b2)². The smallest distance wins. Do not use item_colour(): the names are no help here.",
    scene: PLANT_SCENE,
    world: plantWorld(mystery),
    codeRule: noColourName("This item's colour name does not tell you the material."),
    check(trace, world) {
      const { right, placed } = rightCrates(trace, world, Object.fromEntries(NEW_ITEMS.map((n) => [n.id, n.crate])));
      if (placed < 4) return notYet(`${placed} of 4 items in a crate. Pick each one up and drop it in a crate.`);
      if (trace.stats.rgbReads.filter((r) => r.item).length < 4) return notYet("Read each item with item_rgb().");
      return right === 4 ? pass("4 of 4 in the right crate, sorted by the closest average. Your model beat the rule sorter!") : notYet(`${right} of 4 in the right crate. Check your averages and your distances.`);
    },
    starter: starter(
      "Nearest average",
      plantStarterJs(`${CRATE_Y_JS}const ROWS = [14, 38, 62, 86];\n${trainJs("training")}// average each material, then classify the new items\n`),
      plantStarterPy(`crate_y = {"plastic": 14, "glass": 38, "paper": 62, "metal": 86}\nROWS = [14, 38, 62, 86]\n${trainPy("training")}# average each material, then classify the new items\n`),
    ),
  }),
  GS2(5, {
    id: "night-shift-1",
    title: "Night shift",
    story: { ...RAJ, says: "The night shift works under dim lamps, and the day shift's classifier keeps getting items wrong. Run it as it is. It sorts the four materials. Then print how many of the 4 it got right." },
    goal: "Run the given classifier on the four items in the dim plant. Sort them, then print how many of 4 went in the right crate.",
    hint: "Finish the program: count each item you put in its true crate, then print the count. Under dim lamps every reading is darker, so the day averages get confused.",
    scene: { ...PLANT_SCENE, theme: "warehouse" },
    world: plantWorld(beltItems, { light: 15, rgbDim: { below: 40, factor: 0.3 } }),
    codeRule: noColourName("The night shift can't trust colour names either."),
    check(trace, world) {
      const answers = Object.fromEntries(BELT.map((b) => [b.id, b.crate]));
      const { right, placed } = rightCrates(trace, world, answers);
      if (placed < 4) return notYet(`${placed} of 4 items in a crate. Run the whole sorter.`);
      const printedN = trace.log.some((l) => numbersIn(l.text).includes(right));
      if (!printedN) return notYet(`Print how many of 4 went in the right crate. Check each crate: the answer is ${right} (but count it in your program).`);
      return pass(`${right} of 4 right in the dim light. The day classifier was trained in bright light. The data was different at night.`);
    },
    starter: starter(
      "Night shift",
      plantStarterJs(`${CRATE_Y_JS}const ROWS = [14, 38, 62, 86];\nconst truth = ["paper", "glass", "plastic", "metal"];\n${trainJs("training")}${CLASSIFY_JS}${SORT_LOOP_JS}// how many of 4 went in the right crate? print it\n`),
      plantStarterPy(`crate_y = {"plastic": 14, "glass": 38, "paper": 62, "metal": 86}\nROWS = [14, 38, 62, 86]\ntruth = ["paper", "glass", "plastic", "metal"]\n${trainPy("training")}${CLASSIFY_PY}right = 0\nfor i in range(4):\n    go_to(41, ROWS[i])\n    face(180)\n    label = classify(item_rgb())\n    pick_up()\n    go_to(70, ROWS[i])\n    go_to(70, crate_y[label])\n    go_to(127, crate_y[label])\n    face(0)\n    drop()\n    go_to(100, crate_y[label])\n# how many of 4 went in the right crate? print it\n`),
    ),
  }),
  GS2(5, {
    id: "night-shift-2",
    title: "Night shift: dim samples",
    story: { ...RAJ, says: "Now repair it. The night crew measured dim readings for each material and gave you the list (dim_samples). Add them to the training data, recompute the averages, and run the sorter again. 3 of 4 or better!" },
    goal: "Add the dim samples to the training data so the averages cover dim light. Sort the four items again and get at least 3 of 4 in the right crates.",
    hint: "training = training + dim_samples (or training.extend(dim_samples)). Then average again, and the closest average will be right.",
    scene: PLANT_SCENE,
    world: plantWorld(beltItems, { light: 15, rgbDim: { below: 40, factor: 0.3 } }),
    codeRule: noColourName("The night shift can't trust colour names either."),
    check(trace, world) {
      const answers = Object.fromEntries(BELT.map((b) => [b.id, b.crate]));
      const { right, placed } = rightCrates(trace, world, answers);
      if (placed < 4) return notYet(`${placed} of 4 items in a crate. Run the whole sorter.`);
      return right >= 3 ? pass(`${right} of 4 right in dim light. More varied data repaired the model.`) : notYet(`${right} of 4 right. Add the dim samples to the training data before you average.`);
    },
    starter: starter(
      "Night shift: dim samples",
      plantStarterJs(`${CRATE_Y_JS}const ROWS = [14, 38, 62, 86];\n${trainJs("training")}${trainJs("dimSamples", 0.3)}// add dimSamples to training, then average and sort\n`),
      plantStarterPy(`crate_y = {"plastic": 14, "glass": 38, "paper": 62, "metal": 86}\nROWS = [14, 38, 62, 86]\n${trainPy("training")}${trainPy("dim_samples", 0.3)}# add dim_samples to training, then average and sort\n`),
    ),
  }),
];
