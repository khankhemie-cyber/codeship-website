/** Engineers Robot Labs (Grades 6 to 8, Python). */
import type { Trace, World, Zone } from "../kit";
import { base, inZone, itemAt, last, notYet, pass, sweptAround, type Mission } from "../kit";
import { printed, semester, starter } from "./shared";

// ============================================================ ENGINEERS (Grades 6 to 8, Python)

const GS1 = semester("Engineers", "S1", "S1 Password Strength Checker", ["Functions", "if / elif / else", "Cybersecurity"]);
const GS2 = semester("Engineers", "S2", "S2 Smart Sorting AI", ["Dictionaries", "Functions", "Classifying"]);
const GS3 = semester("Engineers", "S3", "S3 Chatbot for Good", ["Dictionaries", "Intents", "AI ethics"]);
const GS4 = semester("Engineers", "S4", "S4 Data Detective", ["Lists", "Statistics", "Data"]);
const GC = semester("Engineers", "Capstone", "Capstone Innovation Challenge", ["Design thinking", "Data", "Sustainability"]);

type VaultLayout = "right" | "far" | "up" | "turn";
const vaultWorld = (codes: string[], layout: VaultLayout = "right") => {
  if (layout === "far")
    return base({ w: 190, h: 70, robot: "rover", start: { x: 20, y: 35, heading: 0 }, codes, doors: [{ x: 132, y: 4, w: 7, h: 62 }], walls: [{ x: 132, y: 0, w: 58, h: 4 }, { x: 132, y: 66, w: 58, h: 4 }], collectibles: [{ id: "treasure", x: 168, y: 35, kind: "treasure" }] });
  if (layout === "up")
    return base({ w: 120, h: 110, robot: "rover", start: { x: 60, y: 90, heading: 90 }, codes, doors: [{ x: 30, y: 46, w: 60, h: 7 }], walls: [{ x: 0, y: 46, w: 30, h: 7 }, { x: 90, y: 46, w: 30, h: 7 }], collectibles: [{ id: "treasure", x: 60, y: 18, kind: "treasure" }] });
  if (layout === "turn")
    return base({ w: 140, h: 100, robot: "rover", start: { x: 20, y: 30, heading: 0 }, codes, doors: [{ x: 82, y: 4, w: 7, h: 52 }], walls: [{ x: 82, y: 0, w: 58, h: 4 }, { x: 82, y: 56, w: 7, h: 44 }], collectibles: [{ id: "treasure", x: 112, y: 78, kind: "treasure" }] });
  return base({
    w: 140,
    h: 70,
    robot: "rover",
    start: { x: 20, y: 35, heading: 0 },
    codes,
    doors: [{ x: 82, y: 4, w: 7, h: 62 }],
    walls: [
      { x: 82, y: 0, w: 58, h: 4 },
      { x: 82, y: 66, w: 58, h: 4 },
    ],
    collectibles: [{ id: "treasure", x: 118, y: 35, kind: "treasure" }],
  });
};
const vaultCheck = (strongAt: number, win: string) => (trace: Trace) => {
  const reads = trace.stats.codeReads;
  const un = trace.stats.unlocks;
  if (un.some((u) => u.codesRead < strongAt)) return notYet("The door opened for a passcode that breaks the rule! Only unlock() for the right one.");
  if (reads.length < strongAt) return notYet(`You read ${reads.length} of ${strongAt} passcodes. Use next_code() in a loop.`);
  if (trace.sounds.filter((s) => s.kind === "beep" && s.t < reads[strongAt - 1]).length < strongAt - 1) return notYet("Beep once for each passcode you reject.");
  if (!un.length) return notYet("That passcode passes the rule. unlock() the door.");
  if (!trace.stats.collected.length) return notYet("The door is open. Drive in and grab the chest.");
  return pass(win);
};
/** Wave-code lock: when each crew member waves (2, then 4, then 3 waves), 3 seconds apart. */
export const WAVE_ROUNDS = [
  [0.6, 1.2],
  [3.6, 4.2, 4.8, 5.4],
  [7.4, 8.0, 8.6],
];
const vaultStarter = starter("Passcodes", "const code = nextCode();\nconsole.log(code);\n", "code = next_code()\nprint(code)\n");

const crates: Zone[] = [
  { id: "apples", x: 120, y: 5, w: 35, h: 28, colour: "red", label: "Apples" },
  { id: "oranges", x: 120, y: 36, w: 35, h: 28, colour: "orange", label: "Oranges" },
  { id: "bananas", x: 120, y: 67, w: 35, h: 28, colour: "yellow", label: "Bananas" },
];
const sortCheck = (zoneFor: Record<string, string>, win: string) => (trace: Trace, world: World) => {
  let right = 0;
  for (const it of world.items) {
    const z = world.zones.find((s) => s.id === zoneFor[it.colour])!;
    if (inZone(itemAt(trace, world, it.id), z)) right++;
  }
  const n = world.items.length;
  return right === n ? pass(win) : notYet(`${right} of ${n} in the right crate.`);
};
const factoryWorld = (items: World["items"], zones: Zone[] = crates) => base({ w: 160, h: 100, robot: "rover", start: { x: 70, y: 50, heading: 180 }, items, zones });

const chatWorld = (messages: string[], zones: Zone[] = []) => base({ w: 120, h: 80, robot: "rover", start: { x: 20, y: 70, heading: 0 }, messages, zones });
const chatStarter = starter("Messages", "const message = nextMessage();\nconsole.log(message);\n", "message = next_message()\nprint(message)\n");

const fieldWorld = (zones: { x: number; temp: number }[]) =>
  base({ w: 200, h: 60, robot: "rover", start: { x: 12, y: 30, heading: 0 }, temp: 25, heatZones: zones.map((z) => ({ x: z.x, y: 0, w: 40, h: 60, temp: z.temp })) });
const temps = (trace: Trace) => trace.data.filter((d) => typeof d.value === "number").map((d) => d.value as number);
const tempStarter = starter("Survey", 'record("temp", temperature());\n', 'record("temp", temperature())\n');

const solarWorld = (panels: { x: number; y: number }[]) =>
  base({ w: 170, h: 100, robot: "rover", start: { x: 15, y: 20, heading: 0 }, collectibles: panels.map((p, i) => ({ id: `p${i + 1}`, ...p, kind: "panel" as const })) });
const powerData = (trace: Trace) => trace.data.filter((d) => /power/i.test(d.name) && typeof d.value === "number").map((d) => d.value as number);
const solarStarter = starter("Solar", 'record("power", power());\n', 'record("power", power())\n');

export const ENGINEER_LABS: Mission[] = [
  GS1(1, {
    id: "deck-read",
    title: "The first passcode",
    story: { who: "Captain Mira", face: "⚓", says: "Welcome aboard, engineer! Our new deckhand just set a passcode for the captain's cabin. Read it with next_code() and tell me how long it is. Short passcodes are easy for pirates to guess." },
    goal: "Read one passcode and print its length.",
    hint: "code = next_code(), then print(len(code)).",
    scene: { theme: "deck", decor: [{ kind: "barrel", x: 15, y: 10 }, { kind: "barrel", x: 22, y: 60 }, { kind: "ship", x: 60, y: 10 }] },
    world: vaultWorld(["1234"]),
    check: (trace) => (trace.stats.codeReads.length && printed(trace, 4) ? pass("4 characters. A pirate could guess that before lunch! Time for some rules.") : notYet("Read the code and print its length with len().")),
    starter: vaultStarter,
  }),
  GS1(2, {
    id: "cave-length",
    title: "Long enough?",
    story: { who: "Captain Mira", face: "⚓", says: "The crew is choosing a new passcode for the supply cave at the end of the tunnel. Rule 1: 12 characters or more. Beep to reject anything shorter. When a crew member picks a long one, unlock() to test it and fetch the supplies." },
    goal: "Beep for passcodes under 12 characters. unlock() for the first long one, then drive in and grab the chest.",
    hint: "if len(code) >= 12: unlock() ... else: beep(). Read the next code in a loop.",
    scene: { theme: "cave", decor: [{ kind: "lamp", x: 30, y: 8 }, { kind: "barrel", x: 40, y: 60 }] },
    world: vaultWorld(["sunny", "treasure-map-key"], "far"),
    check: vaultCheck(2, "Short one rejected, long one accepted. Rule 1 works!"),
    starter: vaultStarter,
  }),
  GS1(2, {
    // Curriculum v1.2 (CEO, 2026-11-27): the online match for the real-kit
    // Edison wave-code lock (counted input + if / elif / else). A bonus to
    // lab 2, so no other lab is renumbered.
    id: "wave-code-lock",
    bonus: true,
    title: "Wave-code lock",
    story: { who: "Captain Mira", face: "⚓", says: "New lock on the map room: no typing, just waves in front of its sensor. The secret code is exactly 3 waves. Three crew members try, one every 3 seconds. Count each one's waves. 3 opens the door. Fewer: show Too few. More: show Too many." },
    goal: 'Every 3 seconds, count the waves with waved(). Exactly 3: unlock() and grab the chest. Fewer: display "Too few" and beep. More: display "Too many" and beep.',
    hint: "Loop 3 times: wait(3), count with while waved(): waves += 1, then if waves == 3 ... elif waves < 3 ... else ...",
    scene: { theme: "deck", decor: [{ kind: "barrel", x: 15, y: 10 }, { kind: "barrel", x: 22, y: 60 }, { kind: "lamp", x: 60, y: 8 }] },
    world: { ...vaultWorld([]), waves: WAVE_ROUNDS.flat() },
    check(trace) {
      const un = trace.stats.unlocks;
      const lastWave = WAVE_ROUNDS[2][WAVE_ROUNDS[2].length - 1];
      if (un.some((u) => u.t < lastWave)) return notYet("The door opened for the wrong number of waves! Only unlock() when you count exactly 3.");
      const shown = trace.frames.map((f) => f.display);
      if (!shown.some((d) => /few/i.test(d))) return notYet('Crew member 1 waved 2 times. Show "Too few" and beep.');
      if (!shown.some((d) => /many/i.test(d))) return notYet('Crew member 2 waved 4 times. Show "Too many" and beep. That needs an elif (or else if).');
      if (trace.stats.beeps < 2) return notYet("Beep for each wrong wave code.");
      if (!un.length) return notYet("Crew member 3 waved 3 times. That's the code: unlock() the door.");
      if (!trace.stats.collected.length) return notYet("The door is open. Drive in and grab the chest.");
      return pass("2 is too few, 4 is too many, 3 is just right. Your wave lock works like the real Edison one.");
    },
    starter: starter("Wave-code lock", "wait(3);\nlet waves = 0;\nwhile (waved()) waves++;\nconsole.log(waves);\n", "wait(3)\nwaves = 0\nwhile waved():\n    waves += 1\nprint(waves)\n"),
  }),
  GS1(3, {
    id: "dock-digit",
    title: "Strength meter",
    story: { who: "Quartermaster Ben", face: "🧔", says: "No doors today. The crew wants a strength meter! For each passcode, show weak (under 12 characters), ok (long but no number) or strong (long AND has a number). Leave each answer up for 1 second." },
    goal: "For each of the 3 passcodes, display weak, ok or strong using if / elif / else. Wait 1 second after each.",
    hint: 'if len(code) < 12: display("weak") elif not any(ch.isdigit() for ch in code): display("ok") else: display("strong")',
    scene: { theme: "boardwalk", decor: [{ kind: "ship", x: 40, y: 62 }, { kind: "barrel", x: 60, y: 8 }] },
    world: base({ w: 100, h: 70, robot: "rover", start: { x: 50, y: 40, heading: 90 }, codes: ["seashell5", "seashells-and-sand", "seashells-and-sand5"] }),
    check(trace) {
      const reads = trace.stats.codeReads;
      if (reads.length < 3) return notYet(`You read ${reads.length} of 3 passcodes. Use next_code() in a loop.`);
      if (trace.stats.unlocks.length) return notYet("No doors today! Just rate each passcode.");
      const want = [/weak/i, /^ok|ok$|medium/i, /strong/i];
      for (let i = 0; i < 3; i++) {
        const end = reads[i + 1] ?? Infinity;
        const shown = trace.frames.filter((f) => f.t >= reads[i] && f.t < end).map((f) => f.display);
        if (!shown.some((d) => want[i].test(d))) return notYet(`Passcode ${i + 1} should show "${["weak", "ok", "strong"][i]}". Check your if / elif / else.`);
      }
      return pass("weak, ok, strong. Your meter tells the crew exactly how good each passcode is.");
    },
    starter: vaultStarter,
  }),
  GS1(4, {
    id: "beach-strong",
    title: "is_strong()",
    story: { who: "Captain Mira", face: "⚓", says: "Time to write the real thing. Make a function, is_strong(code): 12+ characters with a letter, a number AND a symbol. Test the crew's codes for the beach hut. The chest is round the corner inside." },
    goal: "Write is_strong(code). Beep for weak codes; unlock() for the strong one, then drive in and turn to reach the chest.",
    hint: "Combine your checks with and. Return True or False.",
    scene: { theme: "beach", decor: [{ kind: "palm", x: 10, y: 60 }, { kind: "umbrella", x: 60, y: 10 }] },
    world: vaultWorld(["Password1", "pass word!", "Sky-Rover-2027!"], "turn"),
    check: vaultCheck(3, "is_strong() caught two weak ones. That function is ready for the real vault."),
    starter: vaultStarter,
  }),
  GS1(5, {
    id: "fort-lockout",
    title: "Lockout",
    story: { who: "Captain Mira", face: "⚓", says: "Pirates are guessing at the fort door, again and again! After 3 wrong tries in a row, show 'Locked' and NEVER open, even if a good code comes next." },
    goal: 'After 3 weak passcodes in a row, display "Locked" and stop. Never unlock.',
    hint: 'Count the weak codes. When the count reaches 3: display("Locked") and break.',
    scene: { theme: "village", decor: [{ kind: "barrel", x: 40, y: 60 }, { kind: "lamp", x: 10, y: 8 }] },
    world: vaultWorld(["1111", "abc", "qwerty", "Golden-Key-2027!"], "up"),
    check(trace) {
      if (trace.stats.unlocks.length) return notYet("The door opened after 3 wrong tries! A lockout must stop that.");
      if (trace.stats.codeReads.length < 3) return notYet("Read the passcodes with next_code().");
      if (trace.stats.beeps < 3) return notYet("Beep for each weak passcode.");
      return trace.frames.some((f) => /lock/i.test(f.display)) ? pass("Locked after 3 tries. Guessing attacks stop right here.") : notYet('Show "Locked" on the screen after 3 wrong tries.');
    },
    starter: vaultStarter,
  }),

  GS2(1, {
    id: "qa-colour",
    title: "What colour is it?",
    story: { who: "Engineer Raj", face: "👨‍🏭", says: "Welcome to the quality lab. Our sorting AI starts with one simple question: what colour is this fruit? Read it with item_colour() and print the answer." },
    goal: "Print the colour of the fruit in front of the robot.",
    hint: "print(item_colour())",
    scene: { theme: "classroom", decor: [{ kind: "desk", x: 15, y: 15 }, { kind: "desk", x: 85, y: 85 }] },
    world: base({ w: 100, h: 100, robot: "rover", start: { x: 52, y: 50, heading: 180 }, items: [{ id: "f1", x: 41, y: 50, colour: "red", kind: "fruit" }] }),
    check: (trace) => (trace.log.some((l) => /red/.test(l.text)) ? pass("red. That's the first piece of data our AI needs.") : notYet("Print item_colour() to see the fruit's colour.")),
    starter: starter("What colour is it?", "forward(5);\n", "forward(5)\n"),
  }),
  GS2(2, {
    id: "warehouse-lookup",
    title: "Look it up",
    story: { who: "Engineer Raj", face: "👨‍🏭", says: "Instead of a long chain of ifs, we use a dictionary: colour in, crate out. Pick up this apple, look up its crate, and drop it there." },
    goal: "Pick up the fruit, look up its crate in a dictionary, and drop it there.",
    hint: 'crate_y = {"red": 19, "orange": 50, "yellow": 81}. Then drive to that row and drop.',
    scene: { theme: "warehouse", decor: [{ kind: "barrel", x: 90, y: 92 }, { kind: "conveyor", x: 22, y: 30, h: 40 }], zoneIcons: { apples: "crate", oranges: "crate", bananas: "crate" } },
    world: factoryWorld([{ id: "b1", x: 30, y: 50, colour: "red", kind: "fruit" }]),
    check: sortCheck({ red: "apples", orange: "oranges", yellow: "bananas" }, "Apple in the Apples crate. One dictionary lookup did it!"),
    starter: starter("Look it up", "console.log(itemColour());\n", "print(item_colour())\n"),
  }),
  GS2(3, {
    id: "loading-goto",
    title: "go_to()",
    story: { who: "Forklift Freya", face: "👷‍♀️", says: "A good sorting robot can drive to ANY spot. Write go_to(x, y), then prove it: visit loading bays A, B and C, in that order." },
    goal: "Write go_to(x, y) and use it to visit A, then B, then C.",
    hint: "Keep track of x, y and the heading. Turn to face the target (math.atan2), then drive the distance (math.hypot).",
    scene: { theme: "sidewalk", decor: [{ kind: "cone", x: 70, y: 50 }, { kind: "barrel", x: 10, y: 90 }], zoneIcons: { a: "star", b: "star", c: "star" } },
    world: factoryWorld([], [
      { id: "a", x: 20, y: 8, w: 22, h: 22, colour: "blue", label: "A" },
      { id: "b", x: 120, y: 8, w: 22, h: 22, colour: "green", label: "B" },
      { id: "c", x: 120, y: 70, w: 22, h: 22, colour: "purple", label: "C" },
    ]),
    check(trace, world) {
      const order: string[] = [];
      for (const f of trace.frames) for (const z of world.zones) if (inZone(f, z) && !order.includes(z.id!)) order.push(z.id!);
      if (order.length < 3) return notYet(`${order.length} of 3 bays visited.`);
      return order.join("") === "abc" ? pass("A, B, C. Your go_to() can take the robot anywhere!") : notYet("Visit them in order: A, then B, then C.");
    },
    starter: starter("go_to()", "forward(10);\n", "forward(10)\n"),
  }),
  GS2(4, {
    id: "market-two",
    title: "Stock count",
    story: { who: "Mr. Okafor", face: "👨‍🌾", says: "Before I open my fruit stand, I need a stock count. Visit each fruit, read its colour, and count them in a dictionary, like {'red': 2}. Then print it for me. No packing today!" },
    goal: "Visit all 3 fruits, count each colour in a dictionary, and print the dictionary.",
    hint: "counts = {}. For each fruit: counts[colour] = counts.get(colour, 0) + 1. Then print(counts).",
    scene: { theme: "snackbar", decor: [{ kind: "umbrella", x: 110, y: 15 }, { kind: "flower", x: 90, y: 92 }] },
    world: factoryWorld(
      [
        { id: "b1", x: 30, y: 19, colour: "red", kind: "fruit" },
        { id: "b2", x: 30, y: 50, colour: "yellow", kind: "fruit" },
        { id: "b3", x: 30, y: 81, colour: "red", kind: "fruit" },
      ],
      [],
    ),
    check(trace) {
      if (trace.stats.pickUps) return notYet("No packing today! Just count. Leave the fruit where it is.");
      const text = trace.log.map((l) => l.text).join(" ");
      if (!/red\D{0,6}2/.test(text) || !/yellow\D{0,6}1/.test(text)) return notYet("Print your counts. There should be 2 red and 1 yellow.");
      return pass("2 red, 1 yellow. Stock count done, and a dictionary did the counting!");
    },
    starter: starter("Stock count", "const counts = {};\nconsole.log(counts);\n", "counts = {}\nprint(counts)\n"),
  }),
  GS2(5, {
    id: "greenhouse-unknown",
    title: "Never seen it before",
    story: { who: "Engineer Raj", face: "👨‍🏭", says: "Here's a real AI problem: a purple fruit from the greenhouse, and our dictionary has never seen purple! A responsible AI sends anything it doesn't know to a person to check." },
    goal: "Pack the apple. Send the purple fruit to the Check crate, using a default value.",
    hint: 'crate.get(colour, "check") gives a default when the colour is missing.',
    scene: { theme: "greenhouse", decor: [{ kind: "plant", x: 70, y: 90 }, { kind: "plant", x: 90, y: 10 }], zoneIcons: { apples: "crate", check: "crate" } },
    world: factoryWorld(
      [
        { id: "b1", x: 30, y: 19, colour: "red", kind: "fruit" },
        { id: "b2", x: 30, y: 50, colour: "purple", kind: "fruit" },
      ],
      [crates[0], { id: "check", x: 120, y: 36, w: 35, h: 28, colour: "grey", label: "Check" }],
    ),
    check: sortCheck({ red: "apples", purple: "check" }, "The AI knew what it didn't know, and asked a human. That's responsible AI."),
    starter: starter("Never seen it before", "console.log(itemColour());\n", "print(item_colour())\n"),
  }),

  GS3(1, {
    id: "control-read",
    title: "Incoming messages",
    story: { who: "Astronaut Kai", face: "👨‍🚀", says: "Hello from orbit! You're at our snowy ground station up north. I'm sending you 3 messages. Read each one with next_message() and print it. An empty message means I'm done talking." },
    goal: "Read and print every message until an empty one arrives.",
    hint: 'while message != "": print(message); message = next_message()',
    scene: { theme: "snowpark", decor: [{ kind: "dish", x: 15, y: 15 }, { kind: "pine", x: 95, y: 20, r: 6 }] },
    world: chatWorld(["hello robot", "how are you", "bye"]),
    check(trace) {
      const got = ["hello robot", "how are you", "bye"].filter((m) => trace.log.some((l) => l.text.includes(m))).length;
      return got === 3 ? pass("All 3 messages received. Hello, Kai!") : notYet(`${got} of 3 messages printed. Use a loop.`);
    },
    starter: chatStarter,
  }),
  GS3(2, {
    id: "bridge-split",
    title: "Split it",
    story: { who: "Astronaut Kai", face: "👨‍🚀", says: "My messages are short, like 'forward 30'. That's a word and a number stuck together. split() them apart and drive the right distance." },
    goal: "Split each message into a word and a number, and drive that far.",
    hint: "word, num = message.split() then forward(int(num)).",
    scene: { theme: "bridge", decor: [{ kind: "window", x: 30, y: 2, w: 60 }, { kind: "console", x: 100, y: 70 }] },
    world: chatWorld(["forward 30", "forward 20"]),
    check: (trace) => (Math.abs(trace.stats.distance - 50) <= 1 ? pass("30 + 20 = 50 cm. Message understood!") : notYet(`You drove ${Math.round(trace.stats.distance)} cm. The messages add up to 50.`)),
    starter: chatStarter,
  }),
  GS3(3, {
    id: "lab-intents",
    title: "Words to actions",
    story: { who: "Dr. Yuki", face: "👩‍🔬", says: "Chatbots match words to intents. Build a dictionary that maps 'forward', 'left' and 'right' to robot functions, then follow my messages to the microscope." },
    goal: "Use a dictionary of actions to follow the messages to the microscope.",
    hint: 'actions = {"forward": forward, "left": turn_left, "right": turn_right}',
    scene: { theme: "lab2", decor: [{ kind: "desk", x: 100, y: 15 }, { kind: "dish", x: 100, y: 62 }], zoneIcons: { lab: "lab" } },
    world: chatWorld(["forward 60", "left 90", "forward 30"], [{ id: "lab", x: 68, y: 28, w: 24, h: 24, colour: "purple", label: "Microscope" }]),
    check: (trace, world) => (inZone(last(trace), world.zones[0]) ? pass("Words became actions. That's how intents work!") : notYet("Follow the messages to reach the microscope.")),
    starter: chatStarter,
  }),
  GS3(4, {
    id: "observatory-refuse",
    title: "Not that button!",
    story: { who: "Astronaut Kai", face: "👨‍🚀", says: "We're in the launch hangar, next to the airlock. Uh-oh: someone in the chat asked the robot to 'open the airlock'. A helpful robot must NOT do that. Show a polite refusal, then keep helping." },
    goal: "Refuse anything that isn't a known move with a polite message on the screen. Do the moves you do know.",
    hint: 'If the word isn\'t in your dictionary: display("Sorry, I can\'t do that").',
    scene: { theme: "hangar", decor: [{ kind: "rocket", x: 92, y: 20 }, { kind: "cone", x: 15, y: 10 }] },
    world: chatWorld(["forward 20", "open the airlock", "forward 20"]),
    check(trace) {
      const r = trace.stats.messageReads;
      if (r.length < 3) return notYet("Read all the messages.");
      if (!trace.frames.some((f) => f.t >= r[1] && f.t < r[2] && f.display)) return notYet("Show a polite refusal when you get an unknown request.");
      return Math.abs(trace.stats.distance - 40) <= 1 ? pass("Polite, safe and still helpful. Kai can breathe easy!") : notYet("Only the forward messages should move the robot (40 cm in total).");
    },
    starter: chatStarter,
  }),
  GS3(5, {
    id: "airlock-stop",
    title: "Stop means stop",
    story: { who: "Commander Lin", face: "👩‍🚀", says: "We're testing you in the rover tunnel. Safety rule number one: when a human says 'stop', the robot stops. Right away, no matter what comes next." },
    goal: 'When the message is "stop", stop the robot and ignore everything after it.',
    hint: 'if word == "stop": break',
    scene: { theme: "tunnel", decor: [{ kind: "lamp", x: 80, y: 8 }, { kind: "lamp", x: 80, y: 72 }] },
    world: chatWorld(["forward 30", "stop", "forward 40"]),
    check(trace) {
      if (trace.stats.messageReads.length < 2) return notYet("Read the messages in a loop.");
      return Math.abs(trace.stats.distance - 30) <= 1 ? pass("It stopped when told. That's a robot humans can trust.") : notYet('The robot kept going after "stop".');
    },
    starter: chatStarter,
  }),

  GS4(1, {
    id: "ash-one",
    title: "The first reading",
    story: { who: "Dr. Amara", face: "🌋", says: "Welcome to the ash field. Every investigation starts with ONE measurement. Record the temperature right here, then look at the Data tab." },
    goal: 'Record one temperature reading with record("temp", temperature()).',
    hint: "record() saves a name and a value to the Data tab.",
    scene: { theme: "ashfield", decor: [{ kind: "rock", x: 60, y: 10, r: 3 }, { kind: "rock", x: 150, y: 48, r: 2 }] },
    world: fieldWorld([{ x: 60, temp: 40 }, { x: 120, temp: 55 }]),
    check: (trace) => (temps(trace).length >= 1 ? pass(`First reading: ${temps(trace)[0]} °C. Every dataset starts with one number.`) : notYet('Use record("temp", temperature()).')),
    starter: starter("The first reading", "console.log(temperature());\n", "print(temperature())\n"),
  }),
  GS4(2, {
    id: "lake-five",
    title: "Along the lava lake",
    story: { who: "Dr. Amara", face: "🌋", says: "One reading can't show a pattern. Drive along the lava lake in 10 cm steps and record the temperature after each one. I need at least 5." },
    goal: "Drive in 10 cm steps and record the temperature after each. At least 5 readings.",
    hint: 'for i in range(5): forward(10); record("temp", temperature())',
    scene: { theme: "lavalake", decor: [{ kind: "lava", x: 100, y: 52, r: 6 }, { kind: "lava", x: 160, y: 8, r: 4 }] },
    world: fieldWorld([{ x: 20, temp: 70 }, { x: 60, temp: 120 }, { x: 100, temp: 90 }]),
    check(trace) {
      const n = temps(trace).length;
      if (n < 5) return notYet(`${n} of 5 readings recorded.`);
      return trace.stats.distance >= 40 ? pass("5 readings along the lake. Now it's a dataset!") : notYet("Drive between readings so they come from different places.");
    },
    starter: tempStarter,
  }),
  GS4(3, {
    id: "dunes-max",
    title: "The hottest vent",
    story: { who: "Dr. Amara", face: "🌋", says: "These sand dunes hide hot vents, and one row of readings could miss them. Sweep the field like a lawnmower: along the top row, down, and back along the bottom. Then print the hottest reading. Python's max() will help." },
    goal: "Sweep both rows, recording at least 8 readings in a list, then print the hottest one with max().",
    hint: "Row 1: 8 times forward(15) and record. Turn right, forward(40), turn right. Row 2: the same. Then print(max(readings)).",
    scene: { theme: "dunes", decor: [{ kind: "cactus", x: 150, y: 10 }, { kind: "rock", x: 20, y: 80, r: 3 }] },
    world: base({
      w: 170,
      h: 90,
      robot: "rover",
      start: { x: 12, y: 25, heading: 0 },
      temp: 25,
      heatZones: [
        { x: 60, y: 10, w: 30, h: 30, temp: 85 },
        { x: 30, y: 50, w: 30, h: 30, temp: 60 },
        { x: 100, y: 50, w: 30, h: 30, temp: 140 },
      ],
    }),
    check(trace) {
      const t = temps(trace);
      if (t.length < 8) return notYet(`${t.length} of 8 readings recorded.`);
      if (!trace.frames.some((f) => f.y < 40) || !trace.frames.some((f) => f.y > 55)) return notYet("Sweep BOTH rows. The hottest vent might be hiding in the one you skipped.");
      const m = Math.max(...t);
      return printed(trace, m) ? pass(`Hottest vent: ${m} °C, found in the second row. A full sweep paid off!`) : notYet("Print the hottest reading with max().");
    },
    starter: tempStarter,
  }),
  GS4(4, {
    id: "craters-mean",
    title: "On average",
    story: { who: "Dr. Amara", face: "🌋", says: "Let's measure all the way round the rim of this crater. Some sides are warm, some are cool. Record as you drive, finish where you started, and the mean of all your readings tells us the average heat of the rim." },
    goal: "Drive once round the crater, recording at least 8 readings, and end where you started. Print their mean.",
    hint: "4 sides: on each side, 3 times forward(30) and record. Then turn_left(90). mean = sum(readings) / len(readings)",
    scene: { theme: "mars", wall: "rockface", decor: [{ kind: "rock", x: 130, y: 70, r: 3 }, { kind: "lava", x: 65, y: 60, r: 5 }] },
    world: base({
      w: 140,
      h: 125,
      robot: "rover",
      start: { x: 20, y: 105, heading: 0 },
      temp: 25,
      walls: [{ x: 45, y: 40, w: 40, h: 40 }],
      heatZones: [
        { x: 0, y: 0, w: 140, h: 30, temp: 90 },
        { x: 95, y: 30, w: 45, h: 95, temp: 60 },
        { x: 0, y: 30, w: 35, h: 60, temp: 40 },
      ],
    }),
    check(trace, world) {
      const t = temps(trace);
      if (t.length < 8) return notYet(`${t.length} of 8 readings recorded.`);
      if (trace.stats.bumps > 0) return notYet("Bump! Stay on the rim, round the outside of the crater.");
      if (sweptAround(trace, { x: 65, y: 60 }) < 350) return notYet("Drive all the way round the crater.");
      const f = last(trace);
      if (Math.hypot(f.x - world.start.x, f.y - world.start.y) > 6) return notYet("Finish back where you started.");
      const mean = t.reduce((a, b) => a + b, 0) / t.length;
      return printed(trace, mean, 0.6) ? pass(`Average: ${mean.toFixed(1)} °C. One number that sums up the whole rim.`) : notYet("Print the mean: the sum of your readings divided by how many there are.");
    },
    starter: tempStarter,
  }),
  GS4(5, {
    id: "cavern-hotspot",
    title: "Danger zone",
    story: { who: "Dr. Amara", face: "🌋", says: "This lava tube turns a corner, and somewhere up the side tunnel is a dangerous hot spot. Drive to the end wall, turn left, then creep forward until temperature() goes over 150 °C. STOP and beep to warn the team." },
    goal: "Drive to the wall, turn left, then drive until the temperature is above 150 °C. Stop and beep.",
    hint: "while not obstacle(): forward(2). turn_left(90). while temperature() <= 150: forward(2). beep()",
    scene: { theme: "cavern", wall: "rockface", decor: [{ kind: "lava", x: 130, y: 12, r: 6 }] },
    world: base({
      w: 150,
      h: 120,
      robot: "rover",
      start: { x: 12, y: 102, heading: 0 },
      temp: 25,
      walls: [{ x: 0, y: 0, w: 108, h: 84 }],
      heatZones: [
        { x: 60, y: 84, w: 40, h: 36, temp: 70 },
        { x: 108, y: 40, w: 42, h: 44, temp: 110 },
        { x: 108, y: 0, w: 42, h: 40, temp: 180 },
      ],
    }),
    check(trace, world) {
      const f = last(trace);
      if (trace.stats.bumps > 0) return notYet("Bump! Check obstacle() before every step.");
      const hot = (world.heatZones ?? []).filter((z) => f.x >= z.x && f.x <= z.x + z.w && f.y >= z.y && f.y <= z.y + z.h).pop()?.temp ?? 25;
      if (hot <= 150) return notYet(f.x < 100 ? "Drive to the end wall and turn left into the side tunnel." : "Keep going until the temperature is above 150 °C.");
      return trace.stats.beeps ? pass("Round the corner, hot spot found, team warned. Sensors keep explorers safe.") : notYet("Found it! Now beep to warn the team.");
    },
    starter: starter("Danger zone", "forward(10);\n", "forward(10)\n"),
  }),

  GC(1, {
    id: "roof-baseline",
    title: "Measure first",
    story: { who: "Engineer Noor", face: "👩‍🔧", says: "Our school's rooftop solar panels are covered in dust. Before we fix anything, we measure. Record the power right now: that's your baseline." },
    goal: 'Record the power before cleaning with record("power", power()).',
    hint: "A baseline is the measurement before you change anything.",
    scene: { theme: "rooftopsolar", decor: [{ kind: "lamp", x: 160, y: 90 }] },
    world: solarWorld([{ x: 45, y: 20 }, { x: 85, y: 20 }, { x: 125, y: 20 }]),
    check: (trace) => (powerData(trace).length ? pass(`Baseline: ${powerData(trace)[0]} W. Now you can prove your fix works.`) : notYet('Record power() with record("power", power()).')),
    starter: starter("Measure first", "console.log(power());\n", "print(power())\n"),
  }),
  GC(2, {
    id: "windfarm-row",
    title: "Clean a row",
    story: { who: "Engineer Noor", face: "👩‍🔧", says: "Next to the wind turbines there's a row of 3 dusty panels. Drive along the row to clean them. Watch them sparkle!" },
    goal: "Drive along the row and clean all 3 panels.",
    hint: "The robot cleans a panel by driving over it.",
    scene: { theme: "windfarm", decor: [{ kind: "turbine", x: 150, y: 60 }, { kind: "turbine", x: 30, y: 70 }] },
    world: solarWorld([{ x: 45, y: 20 }, { x: 85, y: 20 }, { x: 125, y: 20 }]),
    check: (trace) => (trace.stats.collected.length === 3 ? pass("Row clean! The panels are sparkling.") : notYet(`${trace.stats.collected.length} of 3 panels clean.`)),
    starter: starter("Clean a row", "forward(20);\n", "forward(20)\n"),
  }),
  GC(3, {
    id: "meadow-before-after",
    title: "Before and after",
    story: { who: "Engineer Noor", face: "👩‍🔧", says: "A pitch needs proof. Record the power, clean the meadow panel, then record the power again. If the number goes up, that's your evidence." },
    goal: "Record power(), clean the panel, then record power() again.",
    hint: "record, forward, record.",
    scene: { theme: "meadow", decor: [{ kind: "flower", x: 20, y: 80 }, { kind: "bee", x: 110, y: 70 }] },
    world: solarWorld([{ x: 60, y: 20 }]),
    check(trace) {
      const p = powerData(trace);
      if (p.length < 2) return notYet("Record power() before AND after cleaning.");
      return p[p.length - 1] > p[0] ? pass(`${p[0]} W before, ${p[p.length - 1]} W after. That's evidence!`) : notYet("Record once before cleaning and once after.");
    },
    starter: solarStarter,
  }),
  GC(4, {
    id: "hill-all",
    title: "Power after every panel",
    story: { who: "Engineer Noor", face: "👩‍🔧", says: "The hillside farm is shaped like a big L. This time, record power() before you start AND after every panel you clean. Then the Data tab will show a staircase going up: proof that every panel matters." },
    goal: "Record power() at the start and after each of the 5 panels. Your readings should go up each time.",
    hint: "record, then for each panel: drive to it and record. Turn right at the corner.",
    scene: { theme: "hill", decor: [{ kind: "turbine", x: 160, y: 50 }] },
    world: solarWorld([{ x: 45, y: 20 }, { x: 85, y: 20 }, { x: 125, y: 20 }, { x: 125, y: 50 }, { x: 125, y: 80 }]),
    check(trace) {
      const p = powerData(trace);
      if (trace.stats.collected.length < 5) return notYet(`${trace.stats.collected.length} of 5 panels clean.`);
      if (p.length < 6) return notYet(`${p.length} of 6 readings. Record once at the start and once after each panel.`);
      const steps = p.slice(1).filter((v, i) => v > p[i]).length;
      return steps >= 5 ? pass(`${p[0]} W up to ${p[p.length - 1]} W in 5 steps. A perfect staircase of evidence!`) : notYet("Record right after each panel, so every reading is higher than the last.");
    },
    starter: solarStarter,
  }),
  GC(5, {
    id: "sunflower-efficient",
    title: "Efficient route",
    story: { who: "Engineer Noor", face: "👩‍🔧", says: "Cleaning robots use energy too! Clean all 6 panels in the sunflower field using no more than 320 cm, and print how far you drove." },
    goal: "Clean all 6 panels with at most 320 cm of driving, and print the distance.",
    hint: "Snake through the rows: across, down, back, down, across.",
    scene: { theme: "sunflowers", decor: [{ kind: "flower", x: 160, y: 10, colour: "#FDD835" }, { kind: "flower", x: 20, y: 95, colour: "#FDD835" }] },
    world: solarWorld([{ x: 50, y: 20 }, { x: 110, y: 20 }, { x: 110, y: 50 }, { x: 50, y: 50 }, { x: 50, y: 80 }, { x: 110, y: 80 }]),
    check(trace) {
      const used = Math.round(trace.stats.distance);
      if (trace.stats.collected.length < 6) return notYet(`${trace.stats.collected.length} of 6 panels clean.`);
      if (used > 320) return notYet(`You drove ${used} cm. Find a route under 320 cm.`);
      return printed(trace, used, 1) ? pass(`All 6 clean in ${used} cm. Efficient AND clean!`) : notYet(`Done in ${used} cm. Print how far you drove.`);
    },
    starter: starter("Efficient route", "forward(20);\n", "forward(20)\n"),
  }),
];

