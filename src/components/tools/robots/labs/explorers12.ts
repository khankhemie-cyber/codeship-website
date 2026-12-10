/**
 * Explorers Robot Labs added for curriculum v1.2 (class packs, section 8).
 * One mission for each Core, Level up or Boss in the class sets. Hand wave,
 * never clap. Every solution here can be made with picture blocks.
 */
import { base, inZone, itemAt, last, notYet, pass, type Mission, type World } from "../kit";
import { beepsIn, ledAt, movedBetween, semester, spotAt, blank, arrivedAt } from "./shared";
import { EXPLORER_LABS } from "./explorers";

const ES1 = semester("Explorers", "S1", "S1 My Helpful Robot", ["Sequencing", "Counting"]);
const ES2 = semester("Explorers", "S2", "S2 Kindness Cards", ["Events", "Sound"]);
const ROSA = { who: "Farmer Rosa", face: "👩‍🌾" };
const worldOf = (id: string): World => EXPLORER_LABS.find((m) => m.id === id)!.world;

/** The robot must not move or make a sound before this second (the wave). */
const startedEarly = (trace: Parameters<Mission["check"]>[0], t: number) => trace.stats.firstMoveAt >= 0 && trace.stats.firstMoveAt < t - 0.01;
const soundedEarly = (trace: Parameters<Mission["check"]>[0], t: number) => trace.sounds.some((s) => (s.kind === "beep" || s.kind === "note") && s.t < t - 0.01) || trace.frames.some((f) => f.t < t - 0.01 && f.led !== "off");

const PERCH = { id: "perch", x: 35, y: 13, w: 20, h: 24, colour: "orange" as const };
const FARM_SCENE = { theme: "dawn" as const, decor: [{ kind: "sun" as const, x: 88, y: 6, r: 4 }, { kind: "fence" as const, x: 0, y: 46, w: 100 }, { kind: "rooster" as const, x: 46, y: 25 }] };

export const EXPLORER_V12: Mission[] = [
  // ======================================================== S1 · Class 2 · First move
  ES1(1, {
    id: "rooster-back",
    title: "Rooster and back",
    story: { ...ROSA, says: "Ruby is awake! Now drive to her, beep, and then come home again. Robots can drive backward all the way to the start." },
    goal: "Drive to Rooster Ruby and beep. Then drive backward to the start.",
    hint: "forward 30, beep, then backward 30. Backward is the same number.",
    scene: FARM_SCENE,
    world: base({ w: 100, h: 50, robot: "scout", start: { x: 12, y: 25, heading: 0 }, zones: [{ id: "home", x: 4, y: 13, w: 16, h: 24, colour: "blue", label: "Start" }, PERCH] }),
    check(trace, world) {
      const perch = world.zones[1];
      const beepAtRuby = trace.sounds.some((s) => s.kind === "beep" && inZone(spotAt(trace, s.t), perch));
      if (!beepAtRuby) return notYet("Drive up to Ruby and beep when you are next to her.");
      if (!inZone(last(trace), world.zones[0])) return notYet("Rooster didn't come home. Add a backward block.");
      return pass("Ruby is awake, and the robot is home again. There and back!");
    },
    starter: blank("Rooster and back"),
  }),
  ES1(1, {
    id: "hen-corner",
    title: "Hen house corner",
    story: { ...ROSA, says: "The hens are waiting at the hen house door! It is round the corner. Drive along, turn left, drive up to the door and beep." },
    goal: "Drive forward, turn left 90, drive forward to the hen house door, and beep.",
    hint: "forward 40, turn left 90, forward 20, beep. Left means up the mat.",
    scene: { theme: "farm", decor: [{ kind: "barn", x: 52, y: 6, r: 6 }, { kind: "hen", x: 80, y: 40 }, { kind: "fence", x: 0, y: 57, w: 100 }], zoneIcons: { door: "door" } },
    world: base({ w: 100, h: 60, robot: "scout", start: { x: 12, y: 40, heading: 0 }, zones: [{ id: "door", x: 40, y: 6, w: 26, h: 24, colour: "orange", label: "Hen house door" }] }),
    check(trace, world) {
      const door = world.zones[0];
      const f = last(trace);
      if (!trace.stats.turned) return notYet("The door is round the corner. Add a turn block.");
      if (f.y > world.start.y + 3) return notYet("Rooster turned the wrong way. Try the other turn.");
      if (!inZone(f, door)) return notYet("Not at the door yet. Count the squares again.");
      if (!trace.sounds.some((s) => s.kind === "beep" && s.t >= arrivedAt(trace, door))) return notYet("You are at the door. Now beep to tell the hens.");
      return pass("Knock, knock! The hens heard your beep at the door. A perfect corner!");
    },
    starter: blank("Hen house corner"),
  }),

  // ======================================================== S1 · Class 4 · Wave to start (Farmer Rosa's helper)
  ES1(2, {
    id: "wave-go",
    title: "Wave, then go",
    story: { ...ROSA, says: "Wait for my wave! Then drive 3 squares to the feed bucket and beep for the hens." },
    goal: "Wait for the wave. Then drive 3 squares to the feed bucket and beep.",
    hint: "Start with wait for a wave. Then forward 30 and beep.",
    scene: { theme: "farm", decor: [{ kind: "hen", x: 70, y: 12 }, { kind: "hen", x: 84, y: 38 }, { kind: "fence", x: 0, y: 46, w: 100 }], zoneIcons: { bucket: "basket" } },
    world: base({ w: 100, h: 50, robot: "scout", start: { x: 12, y: 25, heading: 0 }, waves: [3], zones: [{ id: "bucket", x: 35, y: 13, w: 20, h: 24, colour: "orange", label: "Feed bucket" }] }),
    check(trace, world) {
      const z = world.zones[0];
      if (startedEarly(trace, 3)) return notYet("You left before the wave. Put wait for a wave first.");
      if (!inZone(last(trace), z)) return notYet("Count the squares again. The bucket is 3 squares away.");
      if (!trace.sounds.some((s) => s.kind === "beep" && s.t >= arrivedAt(trace, z))) return notYet("You are at the bucket. Now beep for the hens.");
      return pass("The hens heard you! You waited for the wave, then went.");
    },
    starter: blank("Wave, then go"),
  }),
  ES1(2, {
    id: "wave-back",
    title: "There and back",
    story: { ...ROSA, says: "Drive to the egg basket and beep. Wait there. When I wave again, drive backward to the barn." },
    goal: "Wait for a wave, drive to the egg basket and beep. Wait for a second wave, then drive backward to the barn.",
    hint: "wait for a wave, forward 45, beep, wait for a wave, backward 45. Each part of the job needs its own wave.",
    scene: { theme: "barn", decor: [{ kind: "hay", x: 90, y: 40, r: 4 }, { kind: "hen", x: 100, y: 10 }, { kind: "fence", x: 0, y: 47, w: 120 }], zoneIcons: { basket: "basket" } },
    world: base({ w: 120, h: 50, robot: "scout", start: { x: 14, y: 25, heading: 0 }, waves: [3, 8], zones: [{ id: "barn", x: 4, y: 10, w: 26, h: 30, colour: "blue", label: "Barn" }, { id: "basket", x: 56, y: 13, w: 22, h: 24, colour: "yellow", label: "Egg basket" }] }),
    check(trace, world) {
      const [barn, basket] = world.zones;
      if (startedEarly(trace, 3)) return notYet("You left before the first wave. Put wait for a wave first.");
      const beep = trace.sounds.find((s) => s.kind === "beep" && inZone(spotAt(trace, s.t), basket));
      if (!beep) return notYet("Drive to the egg basket and beep.");
      if (movedBetween(trace, beep.t + 0.2, 8)) return notYet("You came home before the second wave. Each part of the job needs its own wave.");
      if (!inZone(last(trace), barn)) return notYet("After the second wave, drive backward to the barn.");
      return pass("There and back, one wave for each part. Farmer Rosa is proud of you!");
    },
    starter: blank("There and back"),
  }),
  ES1(2, {
    id: "wave-code",
    title: "Secret wave code",
    story: { ...ROSA, says: "Rooster Ruby guards the gate. It opens only after TWO waves. Peanut the piglet likes to play tricks, so he waves first. Then I wave." },
    goal: "Wait for 2 waves. Then drive into the hen pen and beep 2 times.",
    hint: "Use two wait for a wave blocks in a row. One wave is not the code.",
    scene: { theme: "pigpen", decor: [{ kind: "pig", x: 30, y: 8 }, { kind: "rooster", x: 52, y: 8 }, { kind: "fence", x: 0, y: 47, w: 100 }] },
    world: base({ w: 100, h: 50, robot: "scout", start: { x: 12, y: 25, heading: 0 }, waves: [2, 5], zones: [{ id: "pen", x: 60, y: 10, w: 32, h: 30, colour: "orange", label: "Hen pen" }] }),
    check(trace, world) {
      const pen = world.zones[0];
      if (startedEarly(trace, 5)) return notYet("One wave isn't the code. Wait for two waves.");
      if (!inZone(last(trace), pen)) return notYet("The gate is open! Drive into the hen pen.");
      const beeps = trace.sounds.filter((s) => s.kind === "beep" && s.t >= arrivedAt(trace, pen)).length;
      if (beeps < 2) return notYet(`${beeps} of 2 beeps in the pen. Beep two times.`);
      return pass("Two waves opened the gate. Peanut can't trick you!");
    },
    starter: blank("Secret wave code"),
  }),

  // ======================================================== S1 · Class 6 · The chore
  ES1(3, {
    id: "hay-wave",
    title: "Hay after the wave",
    story: { ...ROSA, says: "Wait for my wave first! Then bring the hay in: pick it up and drive backward into the barn." },
    goal: "Wait for the wave. Then pick up the hay, drive backward into the barn and drop it.",
    hint: "wait for a wave, forward 10, pick up, backward 55, drop.",
    scene: { theme: "barn", decor: [{ kind: "tractor", x: 78, y: 10 }, { kind: "hen", x: 50, y: 42 }, { kind: "cloud", x: 88, y: 6 }] },
    world: { ...worldOf("farm-backward"), waves: [3] },
    check(trace, world) {
      if (startedEarly(trace, 3)) return notYet("You left before the wave. Put wait for a wave first.");
      if (!trace.stats.pickUps) return notYet("Drive up to the hay and pick it up.");
      return inZone(itemAt(trace, world, "hay"), world.zones[0]) ? pass("Wave, hay, barn. Nice and dry!") : notYet("The hay is not in the barn. Drive backward and drop it.");
    },
    starter: blank("Hay after the wave"),
  }),
  ES1(3, {
    id: "two-bales",
    title: "Two bales",
    story: { ...ROSA, says: "Two bales of hay today, and the barn only fits one at a time in your gripper. Take one bale, then go back for the other. One trip each!" },
    goal: "Take both bales to the barn, one trip each.",
    hint: "forward 10, pick up, backward 55, drop. Then forward again for the second bale.",
    scene: { theme: "barn", decor: [{ kind: "tractor", x: 80, y: 8 }, { kind: "hen", x: 50, y: 44 }, { kind: "cloud", x: 90, y: 5 }] },
    world: base({ w: 110, h: 50, robot: "scout", start: { x: 60, y: 25, heading: 0 }, items: [{ id: "hay1", x: 80, y: 25, colour: "yellow", label: "Hay" }, { id: "hay2", x: 90, y: 25, colour: "yellow", label: "Hay" }], zones: [{ id: "barn", x: 4, y: 12, w: 30, h: 26, colour: "blue", label: "Barn" }] }),
    check(trace, world) {
      const barn = world.zones[0];
      const inBarn = world.items.filter((it) => inZone(itemAt(trace, world, it.id), barn)).length;
      if (inBarn === 2) return pass("Both bales are in the barn. Two trips, one bale each!");
      return notYet(inBarn === 1 ? "One bale is still in the field." : "No bales in the barn yet. Pick one up and drive backward.");
    },
    starter: blank("Two bales"),
  }),

  // ======================================================== S1 · Class 8 · Egg hunt (+ fix the egg hunt)
  ES1(4, {
    id: "egg-hunt-fix",
    title: "Fix the egg hunt",
    story: { ...ROSA, says: "Oh no! I wrote the egg hunt program, but the robot is not counting all the eggs. There is one bug in my blocks. Run it, watch, and fix it." },
    goal: "The blocks are already there, with one bug. Run them, watch the eggs, and fix it so the robot counts 3 eggs and parks in the basket.",
    hint: "Beep once on each egg. Which egg did not get a beep? Add the block that is missing.",
    scene: { theme: "farm", decor: [{ kind: "fence", x: 0, y: 3, w: 130 }, { kind: "barn", x: 14, y: 50, r: 7 }, { kind: "hen", x: 45, y: 14 }, { kind: "hay", x: 40, y: 52, r: 5 }], zoneIcons: { basket: "basket" } },
    world: base({
      w: 130, h: 60, robot: "scout", start: { x: 12, y: 30, heading: 0 },
      collectibles: [{ id: "e1", x: 32, y: 30, kind: "egg" }, { id: "e2", x: 52, y: 30, kind: "egg" }, { id: "e3", x: 72, y: 30, kind: "egg" }],
      zones: [{ id: "basket", x: 95, y: 15, w: 30, h: 30, colour: "yellow", label: "Basket" }],
    }),
    // Planted bug: no beep on the third egg.
    blocksStarter: {
      blocks: {
        languageVersion: 0,
        blocks: [{
          type: "robot_start", x: 30, y: 30,
          next: { block: { type: "robot_forward", fields: { N: 20 }, next: { block: { type: "robot_beep", next: { block: { type: "robot_forward", fields: { N: 20 }, next: { block: { type: "robot_beep", next: { block: { type: "robot_forward", fields: { N: 20 }, next: { block: { type: "robot_forward", fields: { N: 35 } } } } } } } } } } } } },
        }],
      },
    },
    check(trace, world) {
      const basket = world.zones[0];
      const counted = (world.collectibles ?? []).filter((e) => trace.sounds.some((x) => x.kind === "beep" && Math.abs(spotAt(trace, x.t).x - e.x) <= 5)).length;
      if (counted < 3) return notYet(`Something is wrong in the blocks. Run it and watch: ${counted} of 3 eggs got a beep.`);
      if (!inZone(last(trace), basket)) return notYet("3 eggs counted! Now the robot has to park in the basket.");
      return pass("Fixed! Bug found, 3 eggs counted, robot parked. Great detective work!");
    },
    starter: { js: "// Fix the egg hunt: one beep is missing\nforward(20);\nbeep();\nforward(20);\nbeep();\nforward(20);\nforward(35);\n", py: "# Fix the egg hunt: one beep is missing\nforward(20)\nbeep()\nforward(20)\nbeep()\nforward(20)\nforward(35)\n" },
  }),

  // ======================================================== S2 · Class 2 · Kind lights
  ES2(1, {
    id: "light-song",
    title: "Light and song",
    story: { who: "Maestro Mo", face: "🐱", says: "Let's make a hello you can see AND hear! Wait for my wave. Then play red and C, blue and D, red and C, blue and D. Say it out loud: red, blue, red, blue." },
    goal: "Wait for the wave. Then alternate: red light and C, blue light and D, red and C, blue and D.",
    hint: "wait for a wave, then: light red, play C, light blue, play D. Do it twice.",
    scene: { theme: "practice", decor: [{ kind: "speaker", x: 10, y: 14 }, { kind: "speaker", x: 90, y: 14 }, { kind: "mirror", x: 25, y: 2, w: 50 }] },
    world: base({ w: 100, h: 50, robot: "scout", start: { x: 50, y: 28, heading: 90 }, waves: [2.5] }),
    check(trace) {
      if (soundedEarly(trace, 2.5)) return notYet("You played before the wave. Put wait for a wave first.");
      const notes = trace.stats.notes;
      const want = [["C", "red"], ["D", "blue"], ["C", "red"], ["D", "blue"]];
      for (let i = 0; i < want.length; i++) {
        const n = notes[i];
        if (!n || n.note !== want[i][0] || ledAt(trace, n.t) !== want[i][1]) return notYet("The pattern is off. Say it out loud: red, blue, red, blue.");
      }
      return pass("Red C, blue D, red C, blue D. You made a light and a song!");
    },
    starter: blank("Light and song"),
  }),
  ES2(1, {
    id: "hello-three",
    title: "Hello three times",
    story: { who: "Maestro Mo", face: "🐱", says: "One wave, three hellos! Wait for the wave once. Then say your hello (a light and the notes C, D, E) three times. A repeat block can do the counting for you." },
    goal: "Wait for one wave. Then repeat 3 times: light, then play C, D and E.",
    hint: "wait for a wave goes ABOVE the repeat. Inside repeat 3 times: light, play C, play D, play E.",
    scene: { theme: "practice", decor: [{ kind: "speaker", x: 10, y: 14 }, { kind: "speaker", x: 90, y: 14 }, { kind: "mirror", x: 25, y: 2, w: 50 }] },
    world: base({ w: 100, h: 50, robot: "scout", start: { x: 50, y: 28, heading: 90 }, waves: [2.5] }),
    check(trace) {
      if (soundedEarly(trace, 2.5)) return notYet("You played before the wave. Put wait for a wave first.");
      if (trace.stats.waitCalls.length > 1) return notYet("Edison waited for three waves. Move the wait above the repeat.");
      const seq = trace.stats.notes.map((n) => n.note).join("");
      if (seq !== "CDECDECDE") return notYet(seq.length < 9 ? `You played ${seq.length} of 9 notes. Repeat the hello 3 times.` : "Play C, D, E, three times in a row.");
      if (!trace.frames.some((f) => f.led !== "off")) return notYet("Add a light to each hello.");
      return pass("Hello, hello, hello! One wave and a repeat block did all three.");
    },
    starter: blank("Hello three times"),
  }),

  // ======================================================== S2 · Class 4 · Feeling patterns
  ES2(2, {
    id: "feeling-spots",
    title: "Feeling spots",
    story: { who: "Coach Kim", face: "🏃‍♀️", says: "Every spot has a feeling! On the happy spot, play a bright yellow light and high bouncy notes. On the calm spot, play a soft blue light and one low note." },
    goal: "Stop on spot 1 and play happy: yellow light and 2 high notes (E, G). Stop on spot 2 and play calm: blue light and 1 low note (C).",
    hint: "forward 22, light yellow, play E, play G. Then forward 36, light blue, play C.",
    scene: { theme: "gym", decor: [{ kind: "cone", x: 10, y: 6 }, { kind: "cone", x: 90, y: 44 }, { kind: "speaker", x: 92, y: 10 }] },
    world: base({ w: 100, h: 50, robot: "scout", start: { x: 12, y: 25, heading: 0 }, zones: [{ id: "happy", x: 25, y: 15, w: 20, h: 20, colour: "yellow", label: "Happy" }, { id: "calm", x: 60, y: 15, w: 20, h: 20, colour: "blue", label: "Calm" }] }),
    check(trace, world) {
      const [happy, calm] = world.zones;
      const at = (z: typeof happy) => trace.stats.notes.filter((n) => inZone(spotAt(trace, n.t), z));
      const hn = at(happy);
      const cn = at(calm);
      if (!hn.length || !cn.length) return notYet("Play something on both spots. Stop on each spot first.");
      if (hn.map((n) => n.note).join() === cn.map((n) => n.note).join() && ledAt(trace, hn[0].t) === ledAt(trace, cn[0].t)) return notYet("Both spots played the same pattern. Change one.");
      if (ledAt(trace, hn[0].t) !== "yellow" || hn.length < 2 || !hn.every((n) => ["E", "F", "G", "A", "B", "C2"].includes(n.note))) return notYet("The happy spot needs a yellow light and 2 high notes (E and G).");
      if (ledAt(trace, cn[0].t) !== "blue" || cn.length !== 1 || !["C", "D"].includes(cn[0].note)) return notYet("The calm spot needs a blue light and just 1 low note (C).");
      return pass("Happy and calm, each with its own look and sound. You can hear the feelings!");
    },
    starter: blank("Feeling spots"),
  }),
  ES2(2, {
    id: "guess-feeling",
    title: "Guess my feeling",
    story: { who: "Maestro Mo", face: "🐱", says: "Guess my feeling! I played a pattern: a yellow light, and high bouncy notes, E then G. Which face does it fit? Drive to that face and play my pattern back." },
    goal: "Mo played a yellow light and high notes E, G. Drive to the face that fits (happy, calm or excited) and play the pattern there.",
    hint: "Yellow and bright and bouncy is happy. Calm is soft and slow. Drive to the happy face, light yellow, play E, play G.",
    scene: { theme: "party", decor: [{ kind: "balloon", x: 12, y: 10, colour: "#EC407A" }, { kind: "balloon", x: 22, y: 8, colour: "#42A5F5" }, { kind: "balloon", x: 84, y: 12, colour: "#FFCA28" }] },
    world: base({ w: 110, h: 50, robot: "scout", start: { x: 10, y: 25, heading: 0 }, zones: [{ id: "calm", x: 24, y: 14, w: 20, h: 22, colour: "blue", label: "Calm" }, { id: "happy", x: 50, y: 14, w: 20, h: 22, colour: "yellow", label: "Happy" }, { id: "excited", x: 78, y: 14, w: 20, h: 22, colour: "red", label: "Excited" }] }),
    check(trace, world) {
      const happy = world.zones[1];
      const notes = trace.stats.notes.filter((n) => inZone(spotAt(trace, n.t), happy));
      if (!trace.stats.notes.length) return notYet("Drive to a face and play the pattern: a light and two notes.");
      if (!notes.length) return notYet("Look at the lights and the pauses. Which feeling fits?");
      if (ledAt(trace, notes[0].t) !== "yellow" || notes.map((n) => n.note).join("") !== "EG") return notYet("Play Mo's pattern at the face: a yellow light, then E, then G.");
      return pass("Happy! Bright yellow and high bouncy notes. You guessed the feeling.");
    },
    starter: blank("Guess my feeling"),
  }),

  // ======================================================== S2 · Class 6 · Wave-count delivery
  ES2(3, {
    id: "wave-count-delivery",
    title: "Wave-count delivery",
    story: { who: "Lulu the bunny", face: "🐰", says: "My secret knock is TWO waves, so no surprise is spoiled. After my second wave, deliver cards to three friends. At each friend: drive a bit, then beep." },
    goal: "Wait for 2 waves. Then make 3 stops: at each one, drive and beep.",
    hint: "Two wait for a wave blocks. Then forward 25, beep, three times.",
    scene: { theme: "party", decor: [{ kind: "balloon", x: 12, y: 10, colour: "#EC407A" }, { kind: "balloon", x: 22, y: 8, colour: "#42A5F5" }, { kind: "balloon", x: 92, y: 9, colour: "#66BB6A" }] },
    world: base({ w: 130, h: 50, robot: "scout", start: { x: 8, y: 25, heading: 0 }, waves: [3, 6], zones: [{ id: "f1", x: 28, y: 13, w: 16, h: 24, colour: "pink", label: "Friend 1" }, { id: "f2", x: 56, y: 13, w: 16, h: 24, colour: "pink", label: "Friend 2" }, { id: "f3", x: 84, y: 13, w: 16, h: 24, colour: "pink", label: "Friend 3" }] }),
    check(trace, world) {
      if (startedEarly(trace, 6)) return notYet("One wave isn't the code. Wait for two waves.");
      const stops = world.zones.filter((z) => beepsIn(trace, z) > 0).length;
      if (stops < 3) return notYet(`${stops} of 3 friends got a beep. Make 3 stops: forward, then beep.`);
      return pass("Three cards delivered after the two-wave code. Lulu is so happy!");
    },
    starter: blank("Wave-count delivery"),
  }),
  ES2(3, {
    id: "three-waves",
    title: "Three waves, three friends",
    story: { who: "Lulu the bunny", face: "🐰", says: "Now each friend gets their own wave! Wave, go to the friend, beep. Wave, next friend, beep. Wave, last friend, beep. A repeat block can hold the whole recipe." },
    goal: "Repeat 3 times: wait for a wave, drive, beep. One wave for each stop.",
    hint: "repeat 3 times with wait for a wave, forward 25, beep inside. The wait goes inside the repeat.",
    scene: { theme: "party", decor: [{ kind: "balloon", x: 12, y: 10, colour: "#EC407A" }, { kind: "balloon", x: 22, y: 8, colour: "#42A5F5" }, { kind: "balloon", x: 92, y: 9, colour: "#66BB6A" }] },
    world: base({ w: 130, h: 50, robot: "scout", start: { x: 8, y: 25, heading: 0 }, waves: [3, 6, 9], zones: [{ id: "f1", x: 28, y: 13, w: 16, h: 24, colour: "pink", label: "Friend 1" }, { id: "f2", x: 56, y: 13, w: 16, h: 24, colour: "pink", label: "Friend 2" }, { id: "f3", x: 84, y: 13, w: 16, h: 24, colour: "pink", label: "Friend 3" }] }),
    check(trace, world) {
      if (startedEarly(trace, 3)) return notYet("You left before the first wave. Put wait for a wave first.");
      if (trace.stats.waitCalls.length < 3) return notYet("Edison did not wait at each stop. Move the wait inside the repeat.");
      const beeps = trace.sounds.filter((s) => s.kind === "beep");
      const windows: [number, number][] = [[3, 6], [6, 9], [9, Infinity]];
      const ok = world.zones.every((z, i) => beeps.some((b) => b.t >= windows[i][0] - 0.01 && b.t < windows[i][1] && inZone(spotAt(trace, b.t), z)));
      if (!ok) return notYet("Edison did not wait at each stop. Move the wait inside the repeat.");
      return pass("Three waves, three friends, three beeps. You counted 3!");
    },
    starter: blank("Three waves, three friends"),
  }),

  // ======================================================== S2 · Class 8 · Personal delivery + showcase
  ES2(4, {
    id: "concert-for-two",
    title: "Concert for two",
    story: { who: "Maestro Mo", face: "🐱", says: "Two spotlights tonight! Wave once: play in the first spotlight. Wave again: roll to the second spotlight and play there. Each part needs its own wave." },
    goal: "Wait for a wave, play 3 notes in spotlight 1. Wait for a second wave, then play 3 notes in spotlight 2.",
    hint: "wait for a wave, forward 55, 3 notes, wait for a wave, forward 45, 3 notes.",
    scene: { theme: "stage", decor: [{ kind: "speaker", x: 9, y: 16 }, { kind: "speaker", x: 161, y: 16 }, { kind: "crowd", x: 0, y: 54, w: 170 }], zoneIcons: { spot1: "star", spot2: "star" } },
    world: base({ w: 170, h: 60, robot: "scout", start: { x: 20, y: 30, heading: 0 }, waves: [3, 9], zones: [{ id: "spot1", x: 60, y: 14, w: 30, h: 30, colour: "yellow", label: "Spotlight 1" }, { id: "spot2", x: 112, y: 14, w: 30, h: 30, colour: "yellow", label: "Spotlight 2" }] }),
    check(trace, world) {
      const [s1, s2] = world.zones;
      if (startedEarly(trace, 3)) return notYet("You played before the wave. Put wait for a wave first.");
      const n1 = trace.stats.notes.filter((n) => inZone(spotAt(trace, n.t), s1)).length;
      const n2 = trace.stats.notes.filter((n) => inZone(spotAt(trace, n.t), s2)).length;
      if (n1 < 3) return notYet(`${n1} of 3 notes in spotlight 1. Drive in and play 3 notes.`);
      if (trace.frames.some((f) => f.t < 8.99 && inZone(f, s2))) return notYet("You went to the second spotlight before the second wave. Each part needs its own wave.");
      if (n2 < 3) return notYet(`${n2} of 3 notes in spotlight 2. After the second wave, drive in and play 3 notes.`);
      return pass("A concert for two spotlights, with a wave for each. Encore!");
    },
    starter: blank("Concert for two"),
  }),
  ES2(4, {
    id: "encore-code",
    title: "Encore code",
    story: { who: "Maestro Mo", face: "🐱", says: "The encore is a secret! One wave does nothing. TWO waves start the concert. Then play your 3 notes, and play them all over again." },
    goal: "Wait for 2 waves. Then drive into the spotlight and play C, E, G two times.",
    hint: "Two wait for a wave blocks. Then forward 55 and repeat 2 times: play C, E, G.",
    scene: { theme: "stage", decor: [{ kind: "speaker", x: 9, y: 16 }, { kind: "speaker", x: 111, y: 16 }, { kind: "crowd", x: 0, y: 54, w: 120 }], zoneIcons: { spot: "star" } },
    world: base({ w: 120, h: 60, robot: "scout", start: { x: 20, y: 30, heading: 0 }, waves: [3, 6], zones: [{ id: "spot", x: 60, y: 14, w: 30, h: 30, colour: "yellow", label: "Spotlight" }] }),
    check(trace, world) {
      const spot = world.zones[0];
      if (startedEarly(trace, 6) || soundedEarly(trace, 6)) return notYet("One wave isn't the code. Wait for two waves.");
      const seq = trace.stats.notes.filter((n) => inZone(spotAt(trace, n.t), spot)).map((n) => n.note).join("");
      if (seq.length < 6) return notYet(`${seq.length} of 6 notes in the spotlight. Play your 3 notes, then repeat them.`);
      if (seq.slice(0, 3) !== seq.slice(3, 6)) return notYet("The second time should be the same notes as the first. Use a repeat block.");
      return pass("Two waves, then the notes again: an encore code!");
    },
    starter: blank("Encore code"),
  }),
];
