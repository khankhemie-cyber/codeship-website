/** Builders Robot Labs (Grades 2 to 3, Blocks). */
import { base, inZone, itemAt, last, notYet, pass, sweptAround, type Mission } from "../kit";
import { blank, semester } from "./shared";

// ============================================================ BUILDERS (Grades 2 to 3, Blocks)
// A little more story, still short and lively.

const BS1 = semester("Builders", "S1", "S1 All About Me Page", ["Sequencing", "Outputs"]);
const BS2 = semester("Builders", "S2", "S2 Weather Helper", ["If / else", "Light sensor"]);
const BS3 = semester("Builders", "S3", "S3 Class Pet Care Guide", ["Loops", "Routines"]);
const BS4 = semester("Builders", "S4", "S4 Save the Bees Awareness Site", ["Sequencing", "Timing"]);
const BC = semester("Builders", "Capstone", "Capstone Community Helper Website", ["Planning", "Sequencing"]);

export const BUILDER_LABS: Mission[] = [
  BS1(1, {
    id: "dressing-name",
    title: "Name on the door",
    story: { who: "DJ Zara", face: "🎧", says: "Welcome backstage, superstar! Every star has their name on the dressing room door. What's your robot called? Show it on the screen!" },
    goal: "Show your robot's name on its screen.",
    hint: "Use the show block. Type a name, like Bolt or Pixel.",
    scene: { theme: "dressing", decor: [{ kind: "mirror", x: 20, y: 2, w: 60 }, { kind: "desk", x: 15, y: 50 }, { kind: "balloon", x: 88, y: 44, colour: "#AB47BC" }] },
    world: base({ w: 100, h: 60, robot: "scout", start: { x: 50, y: 32, heading: 90 } }),
    check: (trace) => (trace.frames.some((f) => f.display.trim().length >= 2) ? pass("Now everyone knows your name. Star on the door!") : notYet("Show your robot's name with the show block.")),
    starter: blank("Name on the door"),
  }),
  BS1(2, {
    id: "rooftop-colours",
    title: "City light show",
    story: { who: "DJ Zara", face: "🎧", says: "Tonight we light up the city from the rooftop! Flash 3 colours, and wait 1 second on each so everyone downtown can see." },
    goal: "Show 3 different light colours, waiting 1 second on each one.",
    hint: "light, wait 1, light, wait 1, light, wait 1.",
    scene: { theme: "rooftop", decor: [{ kind: "moon", x: 85, y: 10, r: 5 }, { kind: "speaker", x: 10, y: 14 }] },
    world: base({ w: 100, h: 60, robot: "scout", start: { x: 50, y: 28, heading: 90 } }),
    check(trace) {
      const shown = new Map<string, number>();
      for (let i = 1; i < trace.frames.length; i++) {
        const c = trace.frames[i - 1].led;
        if (c !== "off") shown.set(c, (shown.get(c) ?? 0) + (trace.frames[i].t - trace.frames[i - 1].t));
      }
      if (shown.size < 3) return notYet(`Use 3 different colours. You used ${shown.size}.`);
      const long = [...shown.values()].filter((v) => v >= 0.9).length;
      return long >= 3 ? pass("The whole city saw your light show!") : notYet("Wait 1 second on each colour so people can see it.");
    },
    starter: blank("City light show"),
  }),
  BS1(3, {
    id: "classroom-intro",
    title: "Three favourites",
    story: { who: "Mr. Patel", face: "👨‍🏫", says: "Tell the class 3 favourite things, and use a DIFFERENT robot output for each one: your favourite food on the screen, your favourite note as a sound, and your favourite colour as a light. Hold each one for 1 second." },
    goal: "Show your favourite food, wait 1. Play your favourite note. Glow your favourite colour, wait 1.",
    hint: "show Pizza, wait 1, play note G, light blue, wait 1.",
    scene: { theme: "classroom", decor: [{ kind: "desk", x: 15, y: 12 }, { kind: "desk", x: 85, y: 12 }, { kind: "desk", x: 15, y: 48 }, { kind: "desk", x: 85, y: 48 }] },
    world: base({ w: 100, h: 60, robot: "scout", start: { x: 50, y: 32, heading: 90 } }),
    check(trace) {
      const shownAt = trace.frames.find((f) => f.display.trim().length >= 2)?.t ?? Infinity;
      const noteAt = trace.stats.notes[0]?.t ?? Infinity;
      const lightAt = trace.frames.find((f) => f.led !== "off")?.t ?? Infinity;
      if (shownAt === Infinity) return notYet("First, show your favourite food on the screen.");
      if (noteAt === Infinity) return notYet("Next, play your favourite note.");
      if (lightAt === Infinity) return notYet("Last, glow in your favourite colour.");
      if (!(shownAt < noteAt && noteAt <= lightAt)) return notYet("Go in order: screen, then sound, then light.");
      if (noteAt - shownAt < 0.9 || last(trace).t - lightAt < 0.9) return notYet("Hold the food and the colour for 1 second each, so the class can see.");
      return pass("Screen, sound and light: three outputs, three favourites. The class loved it!");
    },
    starter: blank("Three favourites"),
  }),
  BS2(1, {
    id: "meadow-shade",
    title: "Find the shade",
    story: { who: "Sunny the sunflower", face: "🌻", says: "Phew, it's hot! Drive along until you reach the shadow of the big cloud. Stop as soon as it gets dark, then turn your light on." },
    goal: "Repeat until it is dark, then turn your light on.",
    hint: "repeat until it is dark: forward 2. Then light on. Use the light sensor, not counting!",
    scene: { theme: "meadow", decor: [{ kind: "cloud", x: 88, y: 8 }, { kind: "flower", x: 20, y: 8 }, { kind: "flower", x: 30, y: 44, colour: "#FFCA28" }] },
    world: base({ w: 120, h: 50, robot: "scout", start: { x: 12, y: 25, heading: 0 }, light: 85, lightZones: [{ x: 68, y: 0, w: 40, h: 50, level: 18, label: "Cloud shade" }] }),
    check(trace) {
      const f = last(trace);
      if (f.x < 68) return notYet("Keep going until it gets dark.");
      if (f.x > 76) return notYet("You went too far into the shade. Stop as soon as it gets dark.");
      return f.led !== "off" ? pass("Nice and cool in the shade. Your light sensor found it!") : notYet("You found the shade! Now turn your light on.");
    },
    starter: blank("Find the shade"),
  }),
  BS2(2, {
    id: "firefly-forest",
    title: "Night crickets",
    story: { who: "Chirp the cricket", face: "🦗", says: "Crickets only sing in the dark! Drive all the way to the camp. IF it's dark under the trees, play a chirp note. In the sunshine, stay quiet." },
    goal: "Drive to the camp. Play a note only while it is dark.",
    hint: "Inside a repeat: forward 5, then if it is dark, play a note.",
    scene: { theme: "garden2", decor: [{ kind: "tree", x: 60, y: 6, r: 7 }, { kind: "tree", x: 76, y: 44, r: 7 }], zoneIcons: { camp: "house" } },
    world: base({ w: 140, h: 50, robot: "scout", start: { x: 10, y: 25, heading: 0 }, light: 85, lightZones: [{ x: 50, y: 0, w: 40, h: 50, level: 10, label: "Under the trees" }], zones: [{ id: "camp", x: 112, y: 12, w: 26, h: 26, colour: "orange", label: "Camp" }] }),
    check(trace, world) {
      if (!inZone(last(trace), world.zones[0])) return notYet("Keep driving all the way to the camp.");
      const dark = (x: number) => world.lightZones.some((z) => x >= z.x && x <= z.x + z.w);
      const at = trace.sounds.map((x) => trace.frames.find((f) => f.t >= x.t - 0.001)!).filter(Boolean);
      if (at.some((f) => !dark(f.x))) return notYet("Shh! You chirped in the sunshine. Only chirp in the dark.");
      return at.length ? pass("Chirp, chirp! The crickets sang under the trees.") : notYet("It was dark under the trees, but you didn't chirp. Use if it is dark.");
    },
    starter: blank("Night crickets"),
  }),
  BS2(3, {
    id: "owl-watch",
    title: "Shadow painter",
    story: { who: "Pablo the painter", face: "🧑‍🎨", says: "Let's paint the shadows! Drive across the park. IF it's dark, put your pen down. ELSE, lift it up. When you're done, only the shady parts will be painted!" },
    goal: "Drive to the end. Paint only in the dark parts: if it is dark, pen down; else, pen up.",
    hint: "Inside a repeat: forward 2, then if it is dark: pen down purple, else: pen up.",
    scene: { theme: "park", decor: [{ kind: "tree", x: 50, y: 6, r: 7 }, { kind: "tree", x: 130, y: 44, r: 7 }, { kind: "easel", x: 150, y: 10 }] },
    world: base({
      w: 160,
      h: 50,
      robot: "scout",
      start: { x: 10, y: 25, heading: 0 },
      light: 85,
      lightZones: [
        { x: 30, y: 0, w: 40, h: 50, level: 15, label: "Shade" },
        { x: 110, y: 0, w: 30, h: 50, level: 15, label: "Shade" },
      ],
    }),
    check(trace, world) {
      if (last(trace).x < 140) return notYet("Keep driving to the end of the park.");
      const dark = (x: number) => world.lightZones.some((z) => x >= z.x - 3 && x <= z.x + z.w + 3);
      let inShade = 0;
      for (let i = 1; i < trace.frames.length; i++) {
        const a = trace.frames[i - 1];
        const b = trace.frames[i];
        if (a.pen && b.pen && b.x !== a.x) {
          if (!dark(b.x)) return notYet("You painted in the sunshine! Lift the pen up when it's bright (else: pen up).");
          inShade += Math.abs(b.x - a.x);
        }
      }
      return inShade >= 55 ? pass("Two shadow paintings! If and else worked together.") : notYet("Paint the shady parts: if it is dark, pen down.");
    },
    starter: blank("Shadow painter"),
  }),

  BS3(1, {
    id: "dogpark-tree",
    title: "Walk to the big tree",
    story: { who: "Biscuit the puppy", face: "🐶", says: "Woof! Walkies! My favourite tree is 3 big steps away. Each step is 2 squares. Use a repeat loop!" },
    goal: "Repeat 3 times: forward 20. Stop at the big tree.",
    hint: "One forward 20 block inside a repeat 3 times block.",
    scene: { theme: "dogpark", follower: "puppy", decor: [{ kind: "tree", x: 84, y: 30, r: 8 }, { kind: "fence", x: 0, y: 3, w: 100 }, { kind: "bench", x: 30, y: 54 }] },
    world: base({ w: 100, h: 60, robot: "scout", start: { x: 12, y: 30, heading: 0 }, zones: [{ id: "tree", x: 62, y: 18, w: 16, h: 24, colour: "green" }] }),
    check: (trace, world) => (inZone(last(trace), world.zones[0]) ? pass("Woof woof! Biscuit loves this tree. 3 steps, one loop!") : notYet("Not at the tree yet. Repeat forward 20 three times.")),
    starter: blank("Walk to the big tree"),
  }),
  BS3(2, {
    id: "snowpark-lap",
    title: "Triangle trail",
    story: { who: "Biscuit the puppy", face: "🐶", says: "Snow day! Someone made a triangle trail round the frozen pond. A triangle has 3 sides and 3 turns. Can your loop make it?" },
    goal: "Go once round the pond on a triangle: repeat 3 times (forward 50, turn left 120). Finish where you started.",
    hint: "repeat 3 times: forward 50, turn left 120.",
    scene: { theme: "ice", follower: "puppy", wall: "pond", decor: [{ kind: "penguin", x: 82, y: 10 }, { kind: "snowman", x: 80, y: 70 }] },
    world: base({ w: 90, h: 90, robot: "scout", start: { x: 15, y: 75, heading: 0 }, walls: [{ x: 34, y: 55, w: 12, h: 12 }] }),
    check(trace, world) {
      if (trace.stats.bumps > 0) return notYet("Oops, you slid onto the ice! Go round the pond.");
      if (trace.stats.turned < 350) return notYet("A triangle has 3 turns of 120. Repeat 3 times.");
      if (sweptAround(trace, { x: 40, y: 61 }) < 350) return notYet("Go all the way round the pond.");
      const f = last(trace);
      return Math.hypot(f.x - world.start.x, f.y - world.start.y) <= 8 ? pass("A perfect triangle! Biscuit made triangle paw prints.") : notYet("Finish back where you started.");
    },
    starter: blank("Triangle trail"),
  }),
  BS3(3, {
    id: "hill-stairs",
    title: "Up the hill",
    story: { who: "Biscuit the puppy", face: "🐶", says: "My ball rolled all the way up the sand dune! The path goes over, up, over, up, like stairs. Can you spot the pattern?" },
    goal: "Climb the stair path to the ball: repeat 3 times (forward, turn left, forward, turn right).",
    hint: "repeat 3 times: forward 20, turn left 90, forward 20, turn right 90.",
    scene: { theme: "dunes", follower: "puppy", decor: [{ kind: "shell", x: 30, y: 30 }, { kind: "cactus", x: 90, y: 70 }] },
    world: base({ w: 110, h: 90, robot: "scout", start: { x: 12, y: 78, heading: 0 }, collectibles: [{ id: "ball", x: 74, y: 18, kind: "ball" }] }),
    check(trace) {
      if (!trace.stats.collected.length) return notYet("Not at the ball yet. Repeat the step pattern 3 times.");
      return trace.stats.turned >= 500 ? pass("Fetched! Patterns are easy with loops.") : notYet("Follow the stair path: over, up, over, up.");
    },
    starter: blank("Up the hill"),
  }),

  BS4(1, {
    id: "greenhouse-bloom",
    title: "First bloom",
    story: { who: "Bea the bee", face: "🐝", says: "Bzzz! This bud needs a little care. Stop right on it and wait 1 second, and it will bloom!" },
    goal: "Drive to the bud and wait 1 second.",
    hint: "forward to the bud, then wait 1.",
    scene: { theme: "greenhouse", decor: [{ kind: "plant", x: 15, y: 8 }, { kind: "plant", x: 85, y: 42 }, { kind: "bee", x: 70, y: 12 }] },
    world: base({ w: 100, h: 50, robot: "scout", start: { x: 10, y: 25, heading: 0 }, places: [{ id: "f1", x: 50, y: 25, label: "Bud", kind: "flower", hold: 1 }] }),
    check: (trace) => (last(trace).done.includes("f1") ? pass("It bloomed! Bea is buzzing with joy.") : notYet("Stop right on the bud and wait 1 second.")),
    starter: blank("First bloom"),
  }),
  BS4(2, {
    id: "window-sprinkler",
    title: "Window box sprinkler",
    story: { who: "Bea the bee", face: "🐝", says: "The flower boxes on Maple Street are thirsty! Stop beside each one, face it, and spray water. Bees need flowers!" },
    goal: "Water both plants: drive, turn to face a plant, spray. Then do the next one.",
    hint: "The hose sprays straight ahead. Turn left to face a plant, spray, then turn right to carry on.",
    scene: { theme: "village", decor: [{ kind: "lamp", x: 10, y: 45 }, { kind: "bee", x: 110, y: 40 }] },
    world: base({
      w: 120,
      h: 50,
      robot: "scout",
      start: { x: 10, y: 35, heading: 0 },
      targets: [
        { id: "t1", x: 40, y: 12, kind: "plant" },
        { id: "t2", x: 90, y: 12, kind: "plant" },
      ],
    }),
    check(trace) {
      const n = trace.stats.sprayed.length;
      return n === 2 ? pass("Both flower boxes are happy. Here come the bees!") : notYet(`${n} of 2 plants watered. Face each plant, then spray.`);
    },
    starter: blank("Window box sprinkler"),
  }),
  BS4(3, {
    id: "sunflower-wait",
    title: "Follow the sun",
    story: { who: "Bea the bee", face: "🐝", says: "Did you know sunflowers turn to follow the sun? Be a sunflower! Turn right 45, wait 2 seconds, and do it 3 times, from morning to evening." },
    goal: "Turn right 45 and wait 2 seconds, 3 times. No driving!",
    hint: "turn right 45, wait 2, turn right 45, wait 2, turn right 45, wait 2.",
    scene: { theme: "sunflowers", decor: [{ kind: "sun", x: 88, y: 8, r: 5 }, { kind: "flower", x: 20, y: 8, colour: "#FDD835" }, { kind: "flower", x: 15, y: 44, colour: "#FDD835" }, { kind: "hive", x: 85, y: 44 }] },
    world: base({ w: 100, h: 50, robot: "scout", start: { x: 50, y: 25, heading: 90 } }),
    check(trace) {
      if (trace.stats.distance > 2) return notYet("Sunflowers don't walk! Stay in one spot and just turn.");
      if (trace.stats.turned < 130) return notYet("Turn right 45, 3 times, to follow the sun across the sky.");
      const runs: number[] = [];
      let from = trace.frames[0];
      for (const f of trace.frames) {
        if (f.heading !== from.heading) {
          runs.push(f.t - from.t);
          from = f;
        }
      }
      runs.push(last(trace).t - from.t);
      const pauses = runs.slice(1).filter((d) => d >= 1.9).length;
      return pauses >= 3 ? pass("Morning, noon and evening. You followed the sun all day!") : notYet("Wait 2 seconds after each turn, so the sun can move.");
    },
    starter: blank("Follow the sun"),
  }),

  BC(1, {
    id: "firehall-siren",
    title: "Siren check",
    story: { who: "Captain Ada", face: "👩‍🚒", says: "Every morning we test the fire truck. The siren goes red, beep, blue, beep, and it does that 3 times. Use a repeat! Then drive out of the fire hall onto the road." },
    goal: "Repeat 3 times: red light, beep, blue light, beep. Then drive out onto the road.",
    hint: "repeat 3 times: light red, beep, light blue, beep. Then forward 50.",
    scene: { theme: "firehall", decor: [{ kind: "hydrant", x: 60, y: 8 }, { kind: "cone", x: 92, y: 50 }], zoneIcons: { bay: "station" } },
    world: base({
      w: 110,
      h: 60,
      robot: "scout",
      start: { x: 28, y: 32, heading: 0 },
      zones: [
        { id: "bay", x: 10, y: 16, w: 36, h: 32, colour: "red", label: "Fire hall" },
        { id: "road", x: 70, y: 18, w: 34, h: 28, colour: "grey", label: "Road" },
      ],
    }),
    check(trace, world) {
      let reds = 0;
      for (let i = 1; i < trace.frames.length; i++) if (trace.frames[i].led === "red" && trace.frames[i - 1].led !== "red") reds++;
      if (reds < 3 || trace.stats.beeps < 6) return notYet("The siren goes red, beep, blue, beep, 3 times. A repeat block makes it easy.");
      return inZone(last(trace), world.zones[1]) ? pass("Siren works! Truck 1 is out on the road and ready.") : notYet("Siren tested! Now drive out of the hall onto the road.");
    },
    starter: blank("Siren check"),
  }),
  BC(2, {
    id: "street-kitten",
    title: "Kitten rescue",
    story: { who: "Mrs. Lee", face: "👵", says: "Help! My kitten Mango is stuck by the lamp post. Please bring her back to my front door." },
    goal: "Drive to Mango, pick her up, drive back, and drop her at Mrs. Lee's door.",
    hint: "forward, pick up, backward, drop. Plan the numbers first.",
    scene: { theme: "street", decor: [{ kind: "lamp", x: 100, y: 25 }, { kind: "tree", x: 60, y: 6, r: 4 }], zoneIcons: { door: "house" } },
    world: base({ w: 120, h: 50, robot: "scout", start: { x: 22, y: 25, heading: 0 }, items: [{ id: "mango", x: 86, y: 25, colour: "orange", kind: "kitten" }], zones: [{ id: "door", x: 2, y: 14, w: 20, h: 22, colour: "pink", label: "Front door" }] }),
    check(trace, world) {
      if (!trace.stats.pickUps) return notYet("Drive to Mango and pick her up.");
      return inZone(itemAt(trace, world, "mango"), world.zones[0]) ? pass("Mango is home safe! Mrs. Lee is giving you a big hug.") : notYet("You've got Mango! Now bring her to the front door and drop her there.");
    },
    starter: blank("Kitten rescue"),
  }),
  BC(3, {
    id: "crosswalk-wait",
    title: "Crosswalk helper",
    story: { who: "Officer Sam", face: "👮", says: "Kids are walking to school! Drive until your sensor finds the crosswalk line, wait 3 seconds so they can cross, then drive on to the school." },
    goal: "Repeat until the middle sensor sees the line, wait 3, then drive to the school.",
    hint: "repeat until middle sensor sees the line: forward 1. wait 3. Then forward.",
    scene: { theme: "sidewalk", decor: [{ kind: "cone", x: 40, y: 6 }, { kind: "cone", x: 40, y: 44 }, { kind: "tree", x: 90, y: 6, r: 4 }], zoneIcons: { school: "school" } },
    world: base({ w: 140, h: 50, robot: "scout", start: { x: 12, y: 25, heading: 0 }, lines: [{ points: [{ x: 60, y: 4 }, { x: 60, y: 46 }], width: 3 }], zones: [{ id: "school", x: 108, y: 10, w: 28, h: 30, colour: "blue", label: "School" }] }),
    check(trace, world) {
      const near = trace.frames.filter((f) => f.x > 52 && f.x < 63);
      if (!near.length) return notYet("Drive until your sensor finds the crosswalk line.");
      const stoppedFor = near.length ? Math.max(...near.map((f) => f.t)) - Math.min(...near.map((f) => f.t)) : 0;
      if (stoppedFor < 2.9) return notYet("Stop at the crosswalk and wait 3 seconds for the children.");
      return inZone(last(trace), world.zones[0]) ? pass("Everyone crossed safely, and you made it to school. Great helping!") : notYet("Everyone's across. Now drive on to the school.");
    },
    starter: blank("Crosswalk helper"),
  }),
];

