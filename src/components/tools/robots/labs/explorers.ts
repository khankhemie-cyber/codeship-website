/** Explorers Robot Labs (K to Grade 1, Blocks). */
import type { Trace } from "../kit";
import { base, inZone, itemAt, last, notYet, pass, type Mission } from "../kit";
import { arrivedAt, blank, firstSoundAt, semester } from "./shared";

// ============================================================ EXPLORERS (K to Grade 1, Blocks)
// Short sentences, read-aloud friendly, lots of sounds and characters.

const ES1 = semester("Explorers", "S1", "S1 My Helpful Robot", ["Sequencing", "Counting"]);
const ES2 = semester("Explorers", "S2", "S2 Kindness Cards", ["Events", "Sound"]);
const ES3 = semester("Explorers", "S3", "S3 Recycling Sorter", ["Sensors", "Loops"]);
const ES4 = semester("Explorers", "S4", "S4 My Neighbourhood Map", ["Sequencing", "Left and right"]);
const EC = semester("Explorers", "Capstone", "Capstone Show-and-Tell App", ["Sequencing", "Repeat", "Show and tell"]);

const penCheck = (minInk: number, minTurn: number, closed: boolean, what: string) => (trace: Trace) => {
  const st = trace.stats;
  if (!st.penStart) return notYet("Put the pen down first, so the robot paints as it drives.");
  if (st.inked < minInk) return notYet(`You painted ${Math.round(st.inked)} cm. Make the lines longer.`);
  if (st.turned < minTurn) return notYet("Turn at each corner.");
  const f = last(trace);
  if (closed && Math.hypot(f.x - st.penStart.x, f.y - st.penStart.y) > 6) return notYet("Almost! Finish back where you started.");
  return pass(what);
};

export const EXPLORER_LABS: Mission[] = [
  ES1(1, {
    id: "farm-rooster",
    title: "Wake up, Rooster!",
    story: { who: "Farmer Rosa", face: "👩‍🌾", says: "Good morning! The sun is up, but Rooster Ruby is still asleep. Can you drive over and beep to wake her up?" },
    goal: "Drive 3 squares to Rooster Ruby, then beep.",
    hint: "Count the squares: 1, 2, 3. That's forward 30. Then add a beep.",
    scene: { theme: "dawn", decor: [{ kind: "sun", x: 88, y: 6, r: 4 }, { kind: "fence", x: 0, y: 46, w: 100 }, { kind: "rooster", x: 46, y: 25 }] },
    world: base({ w: 100, h: 50, robot: "scout", start: { x: 12, y: 25, heading: 0 }, zones: [{ id: "perch", x: 35, y: 13, w: 20, h: 24, colour: "orange" }] }),
    check(trace, world) {
      const perch = world.zones[0];
      if (!inZone(last(trace), perch)) return notYet("Ruby is 3 squares away. Count again and drive right up to her.");
      if (!trace.sounds.some((s) => s.kind === "beep" && s.t >= arrivedAt(trace, perch))) return notYet("You're next to Ruby. Now beep to wake her up!");
      return pass("Cock-a-doodle-doo! Ruby is awake. Thank you, robot!");
    },
    starter: blank("Wake up, Rooster!"),
  }),
  ES1(2, {
    id: "farm-backward",
    title: "Hay for the barn",
    story: { who: "Farmer Rosa", face: "👩‍🌾", says: "Rain is coming! Grab the hay bale in front of you, then drive BACKWARD into the barn and put it down. Robots can drive backwards too!" },
    goal: "Drive to the hay, pick it up, drive backward into the barn, then drop it.",
    hint: "forward 10, pick up, backward, drop. Count the squares back to the barn.",
    scene: { theme: "barn", decor: [{ kind: "tractor", x: 78, y: 10 }, { kind: "hen", x: 50, y: 42 }, { kind: "cloud", x: 88, y: 6 }] },
    world: base({ w: 100, h: 50, robot: "scout", start: { x: 60, y: 25, heading: 0 }, items: [{ id: "hay", x: 80, y: 25, colour: "yellow", label: "Hay" }], zones: [{ id: "barn", x: 4, y: 12, w: 30, h: 26, colour: "blue", label: "Barn" }] }),
    check(trace, world) {
      if (!trace.stats.pickUps) return notYet("Drive up to the hay and pick it up.");
      return inZone(itemAt(trace, world, "hay"), world.zones[0]) ? pass("The hay is safe and dry. Thank you, robot!") : notYet("You've got the hay! Now drive backward into the barn and drop it.");
    },
    starter: blank("Hay for the barn"),
  }),
  ES1(3, {
    id: "farm-piglets",
    title: "Count the piglets",
    story: { who: "Peanut the piglet", face: "🐷", says: "Oink! It's bedtime and Mama Pig wants to count us. There are 5 piglets. Beep once for each one. Not too many, not too few!" },
    goal: "Count the piglets: beep exactly 5 times. No driving needed!",
    hint: "Point at each piglet with your finger and add one beep block for each.",
    scene: { theme: "pigpen", decor: [{ kind: "pig", x: 20, y: 10 }, { kind: "pig", x: 40, y: 8 }, { kind: "pig", x: 60, y: 10 }, { kind: "pig", x: 80, y: 8 }, { kind: "pig", x: 70, y: 40 }, { kind: "trough", x: 20, y: 40 }, { kind: "fence", x: 0, y: 47, w: 100 }] },
    world: base({ w: 100, h: 50, robot: "scout", start: { x: 45, y: 32, heading: 90 } }),
    check(trace) {
      const n = trace.stats.beeps;
      if (n === 5) return pass("1, 2, 3, 4, 5! All the piglets are counted. Goodnight, piglets!");
      return notYet(n < 5 ? `You beeped ${n} times. Count again: there are 5 piglets.` : `You beeped ${n} times. That's too many! There are 5 piglets.`);
    },
    starter: blank("Count the piglets"),
  }),

  ES1(4, {
    id: "fix-robot-1",
    title: "Fix the robot",
    story: { who: "Farmer Rosa", face: "👩‍🌾", says: "Oh no! The robot has a bug. I wrote a program to bring it to the basket, but it went the wrong way. Can you find the bug and fix it?" },
    goal: "The program is already there. Run it, watch where the robot goes, then fix the one wrong turn block so it reaches the basket.",
    hint: "Run the blocks first. Which way should the robot turn to get down to the basket? Swap the turn block for the other way.",
    scene: { theme: "barn", decor: [{ kind: "hay", x: 8, y: 44, r: 4 }, { kind: "hen", x: 90, y: 10 }, { kind: "fence", x: 0, y: 57, w: 100 }], zoneIcons: { basket: "basket" } },
    world: base({
      w: 100,
      h: 60,
      robot: "scout",
      start: { x: 10, y: 15, heading: 0 },
      zones: [{ id: "basket", x: 46, y: 36, w: 28, h: 22, colour: "yellow", label: "Basket" }],
    }),
    // Planted bug: the robot should turn right (down the mat) but the turn block says left.
    blocksStarter: {
      blocks: {
        languageVersion: 0,
        blocks: [
          {
            type: "robot_start",
            x: 30,
            y: 30,
            next: { block: { type: "robot_forward", fields: { N: 50 }, next: { block: { type: "robot_turn_left", fields: { N: 90 }, next: { block: { type: "robot_forward", fields: { N: 30 } } } } } } },
          },
        ],
      },
    },
    check(trace, world) {
      const f = last(trace);
      if (inZone(f, world.zones[0])) return pass("Fixed! One block was wrong, and you found it. The robot is in the basket.");
      if (!trace.stats.turned) return notYet("Run the blocks and watch the robot. There is a turn block in the program.");
      if (f.y < world.start.y - 3 || trace.stats.bumps > 0) return notYet("The robot went up, away from the basket. Swap the turn block for the other way.");
      return notYet("Almost! Check how far the robot drives and which way it turns.");
    },
    starter: { js: "// Fix the robot: one block is wrong\nforward(50);\nturnLeft(90);\nforward(30);\n", py: "# Fix the robot: one line is wrong\nforward(50)\nturn_left(90)\nforward(30)\n" },
  }),

  ES2(1, {
    id: "music-hello",
    title: "Sing hello",
    story: { who: "Maestro Mo", face: "🐱", says: "Welcome to music class! Robots say hello with music. Play 3 notes: C, D and E. Like do, re, mi!" },
    goal: "Play the notes C, D and E, in that order.",
    hint: "Use 3 play note blocks: C, then D, then E.",
    scene: { theme: "practice", decor: [{ kind: "speaker", x: 10, y: 14 }, { kind: "speaker", x: 90, y: 14 }, { kind: "mirror", x: 25, y: 2, w: 50 }] },
    world: base({ w: 100, h: 50, robot: "scout", start: { x: 50, y: 28, heading: 90 } }),
    check(trace) {
      const n = trace.stats.notes.map((x) => x.note).join(" ");
      return n.startsWith("C D E") ? pass("Do, re, mi! What a lovely hello.") : notYet(n ? `You played ${n}. Try C, then D, then E.` : "Play your first note: C.");
    },
    starter: blank("Sing hello"),
  }),
  ES2(2, {
    id: "gym-steps",
    title: "Musical stepping stones",
    story: { who: "Coach Kim", face: "🏃‍♀️", says: "These coloured spots are magic: each one makes music! Stop on each spot and play its note. Red is C, yellow is E, blue is G." },
    goal: "Drive to each spot and play its note: C on red, E on yellow, G on blue.",
    hint: "forward 20, play C. forward 20, play E. forward 20, play G.",
    scene: { theme: "gym", decor: [{ kind: "cone", x: 10, y: 6 }, { kind: "cone", x: 90, y: 44 }, { kind: "speaker", x: 92, y: 10 }] },
    world: base({
      w: 100,
      h: 50,
      robot: "scout",
      start: { x: 10, y: 25, heading: 0 },
      zones: [
        { id: "c", x: 23, y: 17, w: 14, h: 16, colour: "red", label: "C" },
        { id: "e", x: 43, y: 17, w: 14, h: 16, colour: "yellow", label: "E" },
        { id: "g", x: 63, y: 17, w: 14, h: 16, colour: "blue", label: "G" },
      ],
    }),
    check(trace, world) {
      const want: Record<string, string> = { c: "C", e: "E", g: "G" };
      for (const z of world.zones) {
        const ok = trace.stats.notes.some((n) => {
          const f = trace.frames.find((fr) => fr.t >= n.t - 0.001);
          return n.note === want[z.id!] && f && inZone(f, z);
        });
        if (!ok) return notYet(`Stop on the ${z.colour} spot and play ${want[z.id!]}.`);
      }
      return pass("C, E, G! You played a song with your wheels.");
    },
    starter: blank("Musical stepping stones"),
  }),
  ES2(3, {
    id: "party-surprise",
    title: "Surprise party",
    story: { who: "Lulu the bunny", face: "🐰", says: "Shh! It's Grandpa Bear's birthday. When he walks in, I'll wave my paw in front of your robot. Then flash your lights and beep: SURPRISE!" },
    goal: "Wait for the wave. Then flash 2 light colours and beep.",
    hint: "wait for a wave, light, light (a different colour), beep.",
    scene: { theme: "party", decor: [{ kind: "balloon", x: 12, y: 10, colour: "#EC407A" }, { kind: "balloon", x: 22, y: 8, colour: "#42A5F5" }, { kind: "balloon", x: 84, y: 12, colour: "#FFCA28" }, { kind: "balloon", x: 92, y: 9, colour: "#66BB6A" }] },
    world: base({ w: 100, h: 50, robot: "scout", start: { x: 50, y: 28, heading: 90 }, waves: [2.5] }),
    check(trace) {
      if (trace.frames.some((f) => f.t < 2.49 && f.led !== "off") || firstSoundAt(trace) < 2.49) return notYet("Oops, the surprise started too early! Wait for the wave.");
      const colours = new Set(trace.frames.filter((f) => f.led !== "off").map((f) => f.led));
      if (colours.size < 2) return notYet(`Flash 2 different colours. You used ${colours.size}.`);
      if (!trace.stats.beeps) return notYet("Now beep: SURPRISE!");
      return pass("SURPRISE! Grandpa Bear is so happy. Happy birthday!");
    },
    starter: blank("Surprise party"),
  }),

  ES3(1, {
    id: "lagoon-pearls",
    title: "Pearl trail",
    story: { who: "Captain Coral", face: "🐢", says: "Ahoy! I dropped my 4 pearls in a line. Each one is 1 square apart. A repeat loop can collect them all!" },
    goal: "Collect all 4 pearls using repeat 4 times: forward 10.",
    hint: "Put forward 10 inside a repeat 4 times block.",
    scene: { theme: "lagoon", decor: [{ kind: "starfish", x: 20, y: 44 }, { kind: "shell", x: 80, y: 8 }, { kind: "starfish", x: 90, y: 42, colour: "#FFCA28" }] },
    world: base({
      w: 100,
      h: 50,
      robot: "scout",
      start: { x: 12, y: 25, heading: 0 },
      collectibles: [22, 32, 42, 52].map((x, i) => ({ id: `p${i}`, x, y: 25, kind: "pearl" as const })),
    }),
    check(trace) {
      const n = trace.stats.collected.length;
      return n === 4 ? pass("4 pearls! Thank you, little sub. Loops save so many blocks!") : notYet(`${n} of 4 pearls. Repeat forward 10 four times.`);
    },
    starter: blank("Pearl trail"),
  }),
  ES3(2, {
    id: "kelp-bottle",
    title: "Bottle in the kelp",
    story: { who: "Otto the otter", face: "🦦", says: "Someone dropped a bottle by the big rock! Swim until you see the rock. Then pick up the bottle." },
    goal: "Repeat until obstacle ahead, then pick up the bottle.",
    hint: "repeat until obstacle ahead: forward 2. Then pick up.",
    scene: { theme: "kelp", wall: "coral", decor: [{ kind: "seaweed", x: 20, y: 8 }, { kind: "seaweed", x: 45, y: 50 }, { kind: "seaweed", x: 70, y: 6 }, { kind: "fish", x: 30, y: 44 }] },
    world: base({ w: 120, h: 56, robot: "scout", start: { x: 12, y: 28, heading: 0 }, walls: [{ x: 98, y: 10, w: 16, h: 36 }], items: [{ id: "bottle", x: 90, y: 28, colour: "blue", kind: "bottle" }] }),
    check(trace) {
      if (trace.stats.bumps > 0) return notYet("Bump! Let the sensor tell you when the rock is close.");
      if (last(trace).carrying === "bottle") return pass("Got it! The kelp forest is clean again. Otto says thank you!");
      return notYet(last(trace).sensors.obstacle ? "You're at the rock. Now pick up the bottle." : "Keep swimming until the sensor sees the rock.");
    },
    starter: blank("Bottle in the kelp"),
  }),
  ES3(3, {
    id: "deep-corner",
    title: "The dark cave",
    story: { who: "Lumi the jellyfish", face: "🪼", says: "It's dark down here! Swim to the wall. Turn left. Swim up to the top. Your sensor will help you." },
    goal: "Repeat until obstacle, turn left, then repeat until obstacle again. No bumps!",
    hint: "repeat until obstacle: forward 2. Turn left 90. Then the same repeat until again.",
    scene: { theme: "deep", wall: "rockface", decor: [{ kind: "fish", x: 40, y: 22 }, { kind: "chest", x: 60, y: 72 }] },
    world: base({
      w: 130,
      h: 80,
      robot: "scout",
      start: { x: 12, y: 62, heading: 0 },
      walls: [
        { x: 105, y: 32, w: 20, h: 48 },
        { x: 0, y: 0, w: 130, h: 8 },
      ],
    }),
    check(trace) {
      const f = last(trace);
      if (trace.stats.bumps > 0) return notYet("Bump! Let the sensor tell you when to stop.");
      if (trace.stats.turned < 85) return notYet("At the cave wall, turn left.");
      if (!f.sensors.obstacle || f.y > 40) return notYet("Keep swimming up until the ceiling is close.");
      return pass("You found the way in the dark. Lumi is glowing with joy!");
    },
    starter: blank("The dark cave"),
  }),

  ES4(1, {
    id: "snow-left",
    title: "Hello, Snowman",
    story: { who: "Pip the penguin", face: "🐧", says: "Look! Our snowman is over there, on your LEFT. Turn left, then slide up to say hello!" },
    goal: "Turn left, then drive to the snowman.",
    hint: "turn left 90 first. Then forward. The snowman is 4 squares away.",
    scene: { theme: "snowpark", decor: [{ kind: "snowman", x: 30, y: 15 }, { kind: "pine", x: 64, y: 20, r: 6 }, { kind: "penguin", x: 64, y: 66 }] },
    world: base({ w: 80, h: 80, robot: "scout", start: { x: 30, y: 65, heading: 0 }, zones: [{ id: "snowman", x: 19, y: 22, w: 22, h: 22, colour: "blue" }] }),
    check(trace, world) {
      if (trace.stats.turned < 85) return notYet("The snowman is on your left. Turn left first.");
      return inZone(last(trace), world.zones[0]) ? pass("Hello, Snowman! Pip is doing a happy dance.") : notYet("Good turn! Now count the squares to the snowman.");
    },
    starter: blank("Hello, Snowman"),
  }),
  ES4(2, {
    id: "ice-rink",
    title: "Round the rink",
    story: { who: "Pip the penguin", face: "🐧", says: "Let's skate! Go along the ice, turn RIGHT at the corner, and stop at the hot chocolate stand." },
    goal: "Drive forward, turn right at the corner, then drive to the hot chocolate stand.",
    hint: "forward 40, turn right 90, forward 40.",
    scene: { theme: "ice", decor: [{ kind: "penguin", x: 85, y: 10 }, { kind: "penguin", x: 90, y: 16 }, { kind: "cone", x: 25, y: 40 }] },
    world: base({
      w: 100,
      h: 80,
      robot: "scout",
      start: { x: 15, y: 15, heading: 0 },
      lines: [{ points: [{ x: 5, y: 15 }, { x: 55, y: 15 }, { x: 55, y: 55 }] }],
      zones: [{ id: "cocoa", x: 43, y: 44, w: 24, h: 24, colour: "orange", label: "Hot chocolate" }],
    }),
    check: (trace, world) => (inZone(last(trace), world.zones[0]) ? pass("Wheee! A perfect right turn. Hot chocolate time!") : notYet("Not at the stand yet. Which way is right for the robot?")),
    starter: blank("Round the rink"),
  }),
  ES4(3, {
    id: "village-mitten",
    title: "The lost mitten",
    story: { who: "Pip the penguin", face: "🐧", says: "Oh no, I dropped my red mitten! It's behind you. Turn all the way around, pick it up, then turn around again and bring it back to me." },
    goal: "Turn around, drive to the mitten and pick it up. Turn around again, drive back and drop it by Pip.",
    hint: "turn left 180, forward, pick up, turn left 180, forward, drop.",
    scene: { theme: "village", decor: [{ kind: "lamp", x: 20, y: 8 }, { kind: "lamp", x: 80, y: 8 }, { kind: "penguin", x: 92, y: 25 }] },
    world: base({ w: 100, h: 50, robot: "scout", start: { x: 65, y: 25, heading: 0 }, items: [{ id: "mitten", x: 25, y: 25, colour: "red", label: "Mitten" }], zones: [{ id: "pip", x: 70, y: 13, w: 18, h: 24, colour: "blue", label: "Pip" }] }),
    check(trace, world) {
      if (trace.stats.turned < 170) return notYet("The mitten is behind you. Turn all the way around first.");
      if (!trace.stats.pickUps) return notYet("Drive to the mitten and pick it up.");
      return inZone(itemAt(trace, world, "mitten"), world.zones[0]) ? pass("Pip's flipper is warm again! Two half turns, like a pro.") : notYet("Got it! Now turn around again, drive back and drop it by Pip.");
    },
    starter: blank("The lost mitten"),
  }),
  EC(1, {
    id: "chalk-line",
    title: "Chalk line",
    story: { who: "Ms. Dot", face: "👩‍🎨", says: "Let's make sidewalk art! Put your chalk down and draw a long line, 5 squares long." },
    goal: "Pen down, then draw a line 5 squares long.",
    hint: "pen down first, then forward 50.",
    scene: { theme: "sidewalk", decor: [{ kind: "chalk", x: 10, y: 8, colour: "#F48FB1" }, { kind: "chalk", x: 18, y: 10, colour: "#81D4FA" }, { kind: "chalk", x: 95, y: 70, colour: "#FFF59D" }] },
    world: base({ w: 110, h: 80, robot: "scout", start: { x: 25, y: 40, heading: 0 } }),
    check: penCheck(45, 0, false, "What a long line! Every picture starts with one line."),
    starter: blank("Chalk line"),
  }),
  EC(2, {
    id: "paper-stripes",
    title: "Two stripes",
    story: { who: "Ms. Dot", face: "👩‍🎨", says: "Let's make a flag! Draw a red stripe. Lift your pen, move over, then draw a blue stripe." },
    goal: "Draw a red line, lift the pen, move, then draw a blue line.",
    hint: "pen down red, forward 40, pen up, turn left 90, forward 15, pen down blue, turn left 90, forward 40.",
    scene: { theme: "paper", decor: [{ kind: "paint", x: 104, y: 10, colour: "#E53935" }, { kind: "paint", x: 104, y: 22, colour: "#1E88E5" }] },
    world: base({ w: 112, h: 70, robot: "scout", start: { x: 30, y: 50, heading: 0 } }),
    check(trace) {
      const colours = new Set<string>();
      let lifted = false;
      for (let i = 1; i < trace.frames.length; i++) {
        const a = trace.frames[i - 1];
        const b = trace.frames[i];
        if (a.pen && b.pen && (a.x !== b.x || a.y !== b.y)) colours.add(b.pen);
        if (a.pen && !b.pen) lifted = true;
      }
      if (!colours.has("red")) return notYet("Start with a red stripe: pen down red, then drive.");
      if (!lifted) return notYet("Lift the pen up before you move to the next stripe.");
      if (!colours.has("blue")) return notYet("Now draw a blue stripe.");
      return pass("A red and blue flag! Pen up, pen down, like a real artist.");
    },
    starter: blank("Two stripes"),
  }),
  EC(3, {
    id: "canvas-three-sides",
    title: "Dotted line",
    story: { who: "Ms. Dot", face: "👩‍🎨", says: "My name is Ms. Dot, so I LOVE dots! Make a dotted line: pen down, drive a little, pen up, drive a little. A repeat loop can do it 4 times." },
    goal: "Draw 4 dashes with gaps between them: repeat 4 times (pen down, forward 10, pen up, forward 10).",
    hint: "repeat 4 times: pen down, forward 10, pen up, forward 10.",
    scene: { theme: "canvas", decor: [{ kind: "easel", x: 100, y: 18 }, { kind: "paint", x: 12, y: 70, colour: "#8E24AA" }] },
    world: base({ w: 120, h: 80, robot: "scout", start: { x: 20, y: 45, heading: 0 } }),
    check(trace) {
      let dashes = 0;
      for (let i = 1; i < trace.frames.length; i++) {
        const a = trace.frames[i - 1];
        const b = trace.frames[i];
        if (!a.pen && b.pen) dashes++;
      }
      if (!dashes) return notYet("Put the pen down to start a dash.");
      if (trace.stats.inked < 30) return notYet("Drive with the pen down to paint each dash.");
      return dashes >= 4 ? pass("Dash, gap, dash, gap! Ms. Dot loves your dotted line.") : notYet(`${dashes} of 4 dashes. Lift the pen between dashes, and repeat 4 times.`);
    },
    starter: blank("Dotted line"),
  }),
];

