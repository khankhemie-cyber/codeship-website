/** Developers Robot Labs (Grades 4 to 5, JavaScript). */
import type { Trace, World } from "../kit";
import { base, inZone, last, notYet, numbersIn, pass, sweptAround, type Mission } from "../kit";
import { firstShown, lightMatch, printed, semester, starter } from "./shared";

// ============================================================ DEVELOPERS (Grades 4 to 5, JavaScript)

const DS1 = semester("Developers", "S1", "S1 Homework Timer & Focus Tool", ["Variables", "Functions"]);
const DS2 = semester("Developers", "S2", "S2 Healthy Snack Calculator", ["Operators", "Input and output"]);
const DS3 = semester("Developers", "S3", "S3 Fact or Fake? Media-Literacy Quiz", ["if / else", "Checking data"]);
const DS4 = semester("Developers", "S4", "S4 Budget Buddy", ["Arrays", "Loops", "Budget math"]);
const DC = semester("Developers", "Capstone", "Capstone Problem-Solver App", ["Sensors", "if / else", "Loops"]);

const routeStarter = (title: string) =>
  starter(
    title,
    `const route = [["forward", 10]];\nlet cost = 0;\nfor (const [move, amount] of route) {\n  if (move === "forward") { forward(amount); cost += amount; }\n  if (move === "left") turnLeft(amount);\n  if (move === "right") turnRight(amount);\n}\nconsole.log("Cost:", cost);\n`,
    `route = [("forward", 10)]\ncost = 0\nfor move, amount in route:\n    if move == "forward":\n        forward(amount)\n        cost += amount\n    elif move == "left":\n        turn_left(amount)\n    elif move == "right":\n        turn_right(amount)\nprint("Cost:", cost)\n`,
  );
function mineCheck(gems: number, opts: { cart?: boolean; budget?: number; print?: boolean }, win: string) {
  return (trace: Trace, world: World) => {
    const got = trace.stats.collected.length;
    const used = Math.round(trace.stats.distance);
    if (got < gems) return notYet(`${got} of ${gems} crystals collected.`);
    if (opts.cart && !inZone(last(trace), world.zones[0])) return notYet("All the crystals! Now park at the mine cart.");
    if (opts.budget && used > opts.budget) return notYet(`You drove ${used} cm, but the battery only lasts ${opts.budget} cm. Find a shorter route.`);
    if (opts.print && !printed(trace, used, 1)) return notYet(`Done in ${used} cm. Now print the total cost from your loop.`);
    return pass(win.replace("{used}", String(used)));
  };
}
const marsWorld = (noise = 0) => base({ w: 200, h: 50, robot: "racer", start: { x: 15, y: 25, heading: 0 }, walls: [{ x: 172, y: 0, w: 28, h: 50 }], distanceNoise: noise });
const corridor = (extra: Partial<World> = {}) => base({ w: 170, h: 50, robot: "racer", start: { x: 12, y: 25, heading: 0 }, light: 85, walls: [{ x: 0, y: 0, w: 170, h: 6 }, { x: 156, y: 6, w: 14, h: 44 }], ...extra });
const TOSS_FROM = 22;

export const DEVELOPER_LABS: Mission[] = [
  DS1(1, {
    id: "control-crew",
    title: "Crew count",
    story: { who: "Commander Lin", face: "👩‍🚀", says: "Mission Control here. Before any launch we log the crew. Store the crew count in a variable named crew, and put it on the big screen." },
    goal: "Store 4 in a variable called crew and display it.",
    hint: "let crew = 4; then display(crew);",
    scene: { theme: "control", decor: [{ kind: "console", x: 10, y: 8 }, { kind: "console", x: 80, y: 8 }, { kind: "console", x: 45, y: 46 }, { kind: "window", x: 30, y: 2, w: 40 }] },
    world: base({ w: 100, h: 60, robot: "racer", start: { x: 50, y: 32, heading: 90 } }),
    check: (trace) => (trace.frames.some((f) => f.display === "4") ? pass("Crew of 4, logged. Your first variable is on the big screen!") : notYet("Show the crew count, 4, on the screen.")),
    starter: starter("Crew count", "let crew = 0;\ndisplay(crew);\n", "crew = 0\ndisplay(crew)\n"),
  }),
  DS1(2, {
    id: "hangar-trip",
    title: "Hangar shuttle",
    story: { who: "Mechanic Theo", face: "🧑‍🔧", says: "Can you fetch a part from the hangar? Store the distance in ONE variable and use it twice: drive in, wait 1 second while I load you up, then reverse out." },
    goal: "Use one variable for the distance: drive into the hangar, wait 1, then reverse back to the start.",
    hint: "const trip = 50; forward(trip); wait(1); backward(trip);",
    scene: { theme: "hangar", decor: [{ kind: "tractor", x: 112, y: 48 }, { kind: "lamp", x: 20, y: 8 }], zoneIcons: { hangar: "crate" } },
    world: base({ w: 130, h: 60, robot: "racer", start: { x: 20, y: 30, heading: 0 }, zones: [{ id: "hangar", x: 58, y: 14, w: 26, h: 32, colour: "orange", label: "Hangar" }] }),
    check(trace, world) {
      const visits = trace.frames.filter((f) => inZone(f, world.zones[0]));
      if (!visits.length) return notYet("Drive into the hangar first.");
      if (visits[visits.length - 1].t - visits[0].t < 0.9) return notYet("Wait 1 second in the hangar while the part is loaded.");
      const f = last(trace);
      return Math.hypot(f.x - world.start.x, f.y - world.start.y) <= 3 ? pass("Part delivered! One variable, used twice: that's why we name things.") : notYet("Now reverse back to exactly where you started. Reuse your variable!");
    },
    starter: starter("Hangar shuttle", "const trip = 10;\nforward(trip);\n", "trip = 10\nforward(trip)\n"),
  }),
  DS1(3, {
    id: "lab-beacon",
    title: "Beacon function",
    story: { who: "Dr. Ama", face: "👩‍🔬", says: "Our test beacon blinks red to say 'all clear'. Write a function called blink(), then call it 3 times. Write once, use many times!" },
    goal: "Write blink(): red light, wait 0.5, off, wait 0.5. Call it 3 times.",
    hint: 'function blink() { led("red"); wait(0.5); led("off"); wait(0.5); }',
    scene: { theme: "lab2", decor: [{ kind: "desk", x: 15, y: 10 }, { kind: "desk", x: 85, y: 10 }, { kind: "dish", x: 85, y: 48 }] },
    world: base({ w: 100, h: 60, robot: "racer", start: { x: 50, y: 32, heading: 90 } }),
    check(trace) {
      let blinks = 0;
      for (let i = 1; i < trace.frames.length; i++) if (trace.frames[i].led === "red" && trace.frames[i - 1].led !== "red") blinks++;
      return blinks >= 3 ? pass("Blink, blink, blink. All clear! One function, called 3 times.") : notYet(`${blinks} of 3 red blinks. Call your function 3 times.`);
    },
    starter: starter("Beacon function", 'led("red");\n'),
  }),
  DS1(4, {
    id: "bridge-signal",
    title: "Signal colours",
    story: { who: "Commander Lin", face: "👩‍🚀", says: "We're on the roof with the big antenna. Send our signal to the space station: red, then green, then blue. Write ONE function, flash(colour), that takes the colour as a parameter." },
    goal: "Write flash(colour) and call it with red, green and blue, in that order.",
    hint: 'function flash(colour) { led(colour); wait(0.5); led("off"); wait(0.2); } then flash("red"); flash("green"); flash("blue");',
    scene: { theme: "rooftop", decor: [{ kind: "dish", x: 15, y: 12 }, { kind: "moon", x: 85, y: 10, r: 4 }] },
    world: base({ w: 100, h: 60, robot: "racer", start: { x: 50, y: 32, heading: 90 } }),
    check(trace) {
      const seq: string[] = [];
      for (const f of trace.frames) if (f.led !== "off" && seq[seq.length - 1] !== f.led) seq.push(f.led);
      if (seq.join(",").includes("red,green,blue")) return pass("Signal received: red, green, blue! Parameters let one function do many jobs.");
      return notYet(seq.length ? `Your signal was ${seq.join(", ")}. Send red, green, blue.` : "Call flash() with red, then green, then blue.");
    },
    starter: starter("Signal colours", "function flash(colour) {\n  led(colour);\n}\n", "def flash(colour):\n    led(colour)\n"),
  }),
  DS1(5, {
    id: "depot-fuel",
    title: "Fuel calculator",
    story: { who: "Mechanic Theo", face: "🧑‍🔧", says: "Every centimetre takes 2 litres of fuel. Write a function fuelFor(cm) that RETURNS the fuel needed. Show the fuel for a 40 cm trip, then drive it." },
    goal: "Write fuelFor(cm) that returns cm * 2. Display fuelFor(40), then drive forward 40.",
    hint: "function fuelFor(cm) { return cm * 2; } display(fuelFor(40)); forward(40);",
    scene: { theme: "warehouse", decor: [{ kind: "barrel", x: 12, y: 10 }, { kind: "barrel", x: 18, y: 15 }, { kind: "barrel", x: 88, y: 50 }] },
    world: base({ w: 100, h: 60, robot: "racer", start: { x: 20, y: 30, heading: 0 } }),
    check(trace) {
      const shown = firstShown(trace, "80");
      if (shown === Infinity) return notYet("Display fuelFor(40). It should show 80.");
      if (trace.stats.firstMoveAt >= 0 && trace.stats.firstMoveAt < shown) return notYet("Work out the fuel BEFORE you drive.");
      return Math.abs(trace.stats.distance - 40) <= 1 ? pass("80 litres for 40 cm. Functions that return answers are super useful!") : notYet("Now drive the 40 cm trip.");
    },
    starter: starter("Fuel calculator", "function fuelFor(cm) {\n  return 0;\n}\n", "def fuel_for(cm):\n    return 0\n"),
  }),

  DS2(1, {
    id: "boardwalk-toss",
    title: "Catch!",
    story: { who: "Lifeguard Sam", face: "🏄", says: "Hey! I'm on my break and I'm starving. I'm exactly 50 cm away. Can you toss() me that apple?" },
    goal: "toss(50) so the apple lands in Sam's hands.",
    hint: "toss(cm) throws that many centimetres forward. The robot doesn't need to move.",
    scene: { theme: "boardwalk", decor: [{ kind: "friend", x: TOSS_FROM + 54, y: 30 }, { kind: "umbrella", x: 112, y: 12 }] },
    world: base({ w: 130, h: 60, robot: "racer", start: { x: 15, y: 30, heading: 0 } }),
    check(trace) {
      const t = trace.stats.tosses[trace.stats.tosses.length - 1];
      if (!t) return notYet("Use toss() to throw the apple.");
      const off = Math.abs(t.x - (TOSS_FROM + 50));
      return off <= 4 ? pass("Nice throw! Sam says thanks. Crunch!") : notYet(`It landed ${Math.round(off)} cm ${t.x < TOSS_FROM + 50 ? "short" : "too far"}. Sam is 50 cm away.`);
    },
    starter: starter("Catch!", "toss(20);\n", "toss(20)\n"),
  }),
  DS2(2, {
    id: "pier-add",
    title: "High tide",
    story: { who: "Grandma Rose", face: "🎣", says: "The pier is 90 cm long, but the tide is coming in and the last 25 cm is under water! Work out how far you can drive and stay dry: subtract in your code, print it, then drive exactly that far." },
    goal: "Calculate 90 - 25 in your code, print it, then drive forward that far.",
    hint: "const dry = 90 - 25; console.log(dry); forward(dry);",
    scene: { theme: "pier", decor: [{ kind: "fish", x: 40, y: 52 }, { kind: "fish", x: 110, y: 8 }, { kind: "lighthouse", x: 120, y: 48 }] },
    world: base({ w: 130, h: 60, robot: "racer", start: { x: 15, y: 30, heading: 0 }, zones: [{ x: 0, y: 18, w: 88, h: 24, colour: "orange", label: "Dry" }, { x: 88, y: 18, w: 27, h: 24, colour: "blue", label: "Under water" }] }),
    check(trace) {
      if (!printed(trace, 65)) return notYet("Print the dry distance you calculated, so you can check it.");
      const d = trace.stats.distance;
      if (d > 66) return notYet("Splash! You drove into the water. Check your subtraction.");
      return d >= 64 ? pass("90 - 25 = 65. Right to the edge, and your wheels are dry!") : notYet("Now drive forward that far.");
    },
    starter: starter("High tide", "const pier = 90;\n", "pier = 90\n"),
  }),
  DS2(3, {
    id: "snackbar-total",
    title: "Smoothie stand",
    story: { who: "Kai at the smoothie stand", face: "🧃", says: "Three friends want smoothies, and each one costs $4. Can your robot work out the total, show it on the screen and print it on the receipt?" },
    goal: "Multiply 3 smoothies × $4 in your code. Display the total and print it.",
    hint: "const total = 3 * 4; display(total); console.log(total);",
    scene: { theme: "snackbar", decor: [{ kind: "umbrella", x: 15, y: 12 }, { kind: "desk", x: 50, y: 10 }, { kind: "flower", x: 90, y: 50, colour: "#FF7043" }] },
    world: base({ w: 100, h: 60, robot: "racer", start: { x: 50, y: 36, heading: 90 } }),
    check(trace) {
      if (!trace.frames.some((f) => f.display.includes("12"))) return notYet("Show the total on the screen.");
      return printed(trace, 12) ? pass("$12 for 3 smoothies. Your robot can run the till!") : notYet("Print the total on the receipt too (console.log).");
    },
    starter: starter("Smoothie stand", "const smoothies = 3;\n", "smoothies = 3\n"),
  }),
  DS2(4, {
    id: "cove-halfway",
    title: "Halfway there",
    story: { who: "Lifeguard Sam", face: "🏄", says: "The lifeguard tower is 120 cm away. Today's drill: drive exactly HALFWAY and stop on the yellow flag. Let your code do the dividing." },
    goal: "Store 120 in a variable, divide it by 2, and drive forward that far.",
    hint: "const tower = 120; forward(tower / 2);",
    scene: { theme: "cove", decor: [{ kind: "lighthouse", x: 140, y: 14 }, { kind: "starfish", x: 70, y: 54 }] },
    world: base({ w: 160, h: 60, robot: "racer", start: { x: 15, y: 40, heading: 0 }, zones: [{ id: "half", x: 68, y: 28, w: 14, h: 24, colour: "yellow", label: "Halfway" }] }),
    check: (trace, world) => (inZone(last(trace), world.zones[0]) ? pass("120 ÷ 2 = 60. Right on the flag!") : notYet("Not on the halfway flag. Did you divide by 2?")),
    starter: starter("Halfway there", "const tower = 120;\n", "tower = 120\n"),
  }),
  DS2(5, {
    id: "picnic-share",
    title: "Fair shares",
    story: { who: "Mia", face: "👧", says: "We have 17 grapes for 5 friends. Everyone gets the same, and the robot gets the leftovers! Use % to find how many are left over, and show it." },
    goal: "Display 17 % 5 (the leftovers). Print how many grapes each friend gets, too.",
    hint: "% gives the remainder. Math.floor(17 / 5) gives each share.",
    scene: { theme: "garden2", decor: [{ kind: "umbrella", x: 20, y: 14 }, { kind: "flower", x: 80, y: 10 }, { kind: "bee", x: 70, y: 50 }] },
    world: base({ w: 100, h: 60, robot: "racer", start: { x: 50, y: 36, heading: 90 } }),
    check(trace) {
      if (!trace.frames.some((f) => f.display.trim() === "2")) return notYet("Display the leftovers: 17 % 5.");
      return printed(trace, 3) ? pass("3 grapes each, and 2 for the robot. % is the sharing operator!") : notYet("Print how many grapes each friend gets.");
    },
    starter: starter("Fair shares", "const grapes = 17;\n", "grapes = 17\n"),
  }),

  DS3(1, {
    id: "dunes-read",
    title: "First readings",
    story: { who: "Dr. Ortiz", face: "👨‍🔬", says: "Welcome to Mars! We just landed. Rule one for scientists: look before you leap. Print 3 distance readings before the rover moves an inch." },
    goal: "Print distance() 3 times. Don't move yet.",
    hint: "for (let i = 0; i < 3; i++) console.log(distance());",
    scene: { theme: "launch", wall: "canyon", decor: [{ kind: "rocket", x: 30, y: 10 }, { kind: "rock", x: 40, y: 10, r: 3 }, { kind: "rock", x: 120, y: 42, r: 2 }] },
    world: marsWorld(),
    check(trace) {
      if (trace.stats.firstMoveAt >= 0) return notYet("Don't move yet. Just read the sensor.");
      const n = trace.log.filter((l) => numbersIn(l.text).length > 0).length;
      return n >= 3 ? pass("3 readings logged. That's how real science starts!") : notYet(`${n} of 3 readings printed.`);
    },
    starter: starter("First readings", "console.log(distance());\n", "print(distance())\n"),
  }),
  DS3(2, {
    id: "craters-bool",
    title: "True or false?",
    story: { who: "Dr. Ortiz", face: "👨‍🔬", says: "We're on the icy plains near the Mars pole. obstacle() answers true or false, nothing else. Keep driving while it's false. The moment it's true, stop!" },
    goal: "Drive while obstacle() is false, then stop before the crater wall.",
    hint: "while (!obstacle()) { forward(2); }",
    scene: { theme: "ice", wall: "rockface", decor: [{ kind: "rock", x: 50, y: 10, r: 2 }, { kind: "rock", x: 100, y: 42, r: 2 }] },
    world: marsWorld(),
    check(trace) {
      if (trace.stats.bumps > 0) return notYet("Bump. Check obstacle() before every step.");
      return last(trace).sensors.obstacle ? pass("Stopped the moment it turned true. That's a boolean!") : notYet("Keep going until obstacle() is true.");
    },
    starter: starter("True or false?", "console.log(obstacle());\n", "print(obstacle())\n"),
  }),
  DS3(3, {
    id: "volcano-30",
    title: "Back away!",
    story: { who: "Dr. Ortiz", face: "👨‍🔬", says: "Whoa, the rover rolled right up to Olympus Mons, the biggest volcano in the solar system! It's too close. Back away until the distance sensor reads at least 30 cm." },
    goal: "Drive backward until distance() is 30 cm or more. Stop between 30 and 36 cm.",
    hint: "while (distance() < 30) { backward(2); }",
    scene: { theme: "volcano", wall: "rockface", decor: [{ kind: "lava", x: 186, y: 10, r: 5 }, { kind: "rock", x: 60, y: 42, r: 3 }] },
    world: base({ w: 200, h: 50, robot: "racer", start: { x: 160, y: 25, heading: 0 }, walls: [{ x: 172, y: 0, w: 28, h: 50 }] }),
    check(trace) {
      const d = last(trace).sensors.distance;
      if (trace.stats.bumps > 0) return notYet("Bump! You're already close. Go backward, not forward.");
      if (d < 30) return notYet(`Still only ${d} cm away. Keep backing away until it reads 30 or more.`);
      if (d > 36) return notYet(`${d} cm. That's further than needed: stop as soon as it reads 30.`);
      return pass(`${d} cm. Safe, and you only backed up as far as you needed!`);
    },
    starter: starter("Back away!", "console.log(distance());\n", "print(distance())\n"),
  }),
  DS3(4, {
    id: "ash-rock",
    title: "Rock in the road",
    story: { who: "Dr. Ortiz", face: "👨‍🔬", says: "A giant boulder is blocking the way to base! Drive until your sensor sees it, then go around it." },
    goal: "Drive until the rock is close, go round it, and park at the base.",
    hint: "while (!obstacle()) forward(2); turnRight(90); forward(40); turnLeft(90); then drive to the base.",
    scene: { theme: "dunes", wall: "rockface", decor: [{ kind: "crater", x: 40, y: 64, r: 6 }, { kind: "dish", x: 186, y: 10 }], zoneIcons: { base: "lab" } },
    world: base({ w: 200, h: 80, robot: "racer", start: { x: 15, y: 20, heading: 0 }, walls: [{ x: 100, y: 0, w: 20, h: 38 }], zones: [{ id: "base", x: 150, y: 48, w: 44, h: 28, colour: "blue", label: "Base" }] }),
    check(trace, world) {
      if (trace.stats.bumps > 0) return notYet("Bump! Let the sensor tell you when the rock is close.");
      return inZone(last(trace), world.zones[0]) ? pass("Round the boulder and home to base. Smart rover!") : notYet("Not at the base yet.");
    },
    starter: starter("Rock in the road", "forward(10);\n", "forward(10)\n"),
  }),
  DS3(5, {
    id: "polar-samples",
    title: "Red rock samples",
    story: { who: "Dr. Ortiz", face: "👨‍🔬", says: "This ash field is full of grey rock, but the interesting rocks are RED. Drive across. IF the ground under you is red, beep to take a sample. ELSE, stay quiet." },
    goal: "Drive to the far side. Beep only while you're on a red patch.",
    hint: 'In a loop: forward(5); if (colour() === "red") beep();',
    scene: { theme: "ashfield", decor: [{ kind: "crater", x: 30, y: 8, r: 4 }, { kind: "crater", x: 150, y: 44, r: 4 }] },
    world: base({
      w: 190,
      h: 50,
      robot: "racer",
      start: { x: 12, y: 25, heading: 0 },
      zones: [
        { x: 50, y: 10, w: 20, h: 30, colour: "red" },
        { x: 120, y: 10, w: 20, h: 30, colour: "red" },
      ],
    }),
    check(trace, world) {
      if (last(trace).x < 170) return notYet("Drive all the way across the ash field.");
      const red = (x: number) => world.zones.some((z) => x >= z.x && x <= z.x + z.w);
      const at = trace.sounds.filter((s) => s.kind === "beep").map((s) => trace.frames.find((f) => f.t >= s.t - 0.001)!);
      if (at.some((f) => !red(f.x))) return notYet("You beeped on plain ground. Only sample the red rocks!");
      const hits = new Set(at.map((f) => (f.x < 95 ? 1 : 2)));
      return hits.size === 2 ? pass("2 red samples and no false alarms. Checked, not guessed!") : notYet(`${hits.size} of 2 red patches sampled.`);
    },
    starter: starter("Red rock samples", "console.log(colour());\n", "print(colour())\n"),
  }),

  DS4(1, {
    id: "tunnel-array",
    title: "The crystal tunnel",
    story: { who: "Miner Jo", face: "⛏️", says: "Two crystals are glowing down this tunnel! Write your route as an array of distances and loop through it. Then park at the mine cart." },
    goal: "Store the distances in an array, loop to drive them, collect both crystals and park at the cart.",
    hint: "const route = [40, 50, 25]; for (const d of route) forward(d);",
    scene: { theme: "tunnel", path: "rail", decor: [{ kind: "lamp", x: 40, y: 8 }, { kind: "lamp", x: 100, y: 42 }], zoneIcons: { cart: "crate" } },
    world: base({ w: 160, h: 50, robot: "racer", start: { x: 20, y: 25, heading: 0 }, collectibles: [{ id: "g1", x: 60, y: 25, kind: "gem" }, { id: "g2", x: 110, y: 25, kind: "gem" }], lines: [{ points: [{ x: 0, y: 25 }, { x: 160, y: 25 }] }], zones: [{ id: "cart", x: 125, y: 10, w: 30, h: 30, colour: "orange", label: "Mine cart" }] }),
    check: mineCheck(2, { cart: true }, "2 crystals and a perfect park. Arrays keep your route tidy!"),
    starter: starter("The crystal tunnel", "const route = [10];\nfor (const d of route) { forward(d); }\n", "route = [10]\nfor d in route:\n    forward(d)\n"),
  }),
  DS4(2, {
    id: "vault-turns",
    title: "Round the corner",
    story: { who: "Miner Jo", face: "⛏️", says: 'The next crystal is round a corner. Your array can store turns too: each step is a little pair, like ["left", 90].' },
    goal: "Store moves and turns in your route array. Collect both crystals and reach the cart.",
    hint: 'const route = [["forward", 50], ["left", 90], ["forward", 70]];',
    scene: { theme: "gemvault", decor: [{ kind: "crystal", x: 120, y: 80, colour: "#26C6DA" }, { kind: "crystal", x: 15, y: 20, colour: "#AB47BC" }], zoneIcons: { cart: "crate" } },
    world: base({ w: 140, h: 100, robot: "racer", start: { x: 20, y: 85, heading: 0 }, collectibles: [{ id: "g1", x: 70, y: 85, kind: "gem" }, { id: "g2", x: 70, y: 40, kind: "gem" }], zones: [{ id: "cart", x: 55, y: 4, w: 30, h: 26, colour: "orange", label: "Mine cart" }] }),
    check: mineCheck(2, { cart: true }, "Round the corner and loaded up. Your array remembered every move!"),
    starter: routeStarter("Round the corner"),
  }),
  DS4(3, {
    id: "cave-cost",
    title: "What did it cost?",
    story: { who: "Miner Jo", face: "⛏️", says: "Every centimetre uses battery. Grab the crystal, park at the cart, and print the total cost of your trip. We keep a budget down here!" },
    goal: "Collect the crystal, park at the cart, and print the total distance from your loop.",
    hint: "Add each forward amount to a cost variable inside the loop, then console.log(cost).",
    scene: { theme: "cave", decor: [{ kind: "lamp", x: 30, y: 8 }, { kind: "crystal", x: 150, y: 44, colour: "#FFCA28" }], zoneIcons: { cart: "crate" } },
    world: base({ w: 160, h: 50, robot: "racer", start: { x: 20, y: 25, heading: 0 }, collectibles: [{ id: "g1", x: 90, y: 25, kind: "gem" }], zones: [{ id: "cart", x: 120, y: 10, w: 30, h: 30, colour: "orange", label: "Mine cart" }] }),
    check: mineCheck(1, { cart: true, print: true }, "Trip cost: {used} cm. Now you know where the battery goes!"),
    starter: routeStarter("What did it cost?"),
  }),
  DS4(4, {
    id: "lava-budget",
    title: "Which way is cheaper?",
    story: { who: "Miner Jo", face: "⛏️", says: "Careful: there's a lava pool in the way, and the battery's low. There are two ways round to the mine cart. Store both routes as arrays, add up each one, print both totals, then drive the cheaper one. Only 175 cm of battery left!" },
    goal: "Store route A and route B as arrays. Print the total of each, then drive the cheaper one to the cart.",
    hint: 'A: [["left", 90], ["forward", 60], ["right", 90], ["forward", 110]]. B: [["left", 90], ["forward", 75], ["right", 90], ["forward", 110], ["right", 90], ["forward", 15]]. Write a function cost(route).',
    scene: { theme: "lavalake", wall: "rockface", decor: [{ kind: "lava", x: 59, y: 82, r: 7 }], zoneIcons: { cart: "crate" } },
    world: base({
      w: 150,
      h: 110,
      robot: "racer",
      start: { x: 20, y: 90, heading: 0 },
      walls: [{ x: 48, y: 44, w: 22, h: 66 }],
      zones: [{ id: "cart", x: 116, y: 15, w: 30, h: 30, colour: "orange", label: "Mine cart" }],
    }),
    check(trace, world) {
      if (!printed(trace, 170) || !printed(trace, 200)) return notYet("Print the total of BOTH routes before you choose.");
      const used = Math.round(trace.stats.distance);
      if (!inZone(last(trace), world.zones[0])) return notYet("Now drive the cheaper route to the mine cart.");
      return used <= 175 ? pass(`Route A: 170 cm, route B: 200 cm. You picked the cheaper one and saved 30 cm of battery!`) : notYet(`You drove ${used} cm. That's the expensive route! Drive the cheaper one.`);
    },
    starter: routeStarter("Which way is cheaper?"),
  }),
  DS4(5, {
    id: "cavern-square",
    title: "The crystal loop",
    story: { who: "Miner Jo", face: "⛏️", says: "4 crystals sit around a pillar, one on each side. Same move, 4 times... sounds like a loop! Print your total cost when you're done." },
    goal: "Drive a square round the pillar with a loop, collect all 4 crystals and print the cost.",
    hint: "for (let i = 0; i < 4; i++) { forward(50); turnLeft(90); cost += 50; }",
    scene: { theme: "cavern", wall: "rockface", decor: [{ kind: "lamp", x: 8, y: 8 }, { kind: "lamp", x: 100, y: 100 }] },
    world: base({
      w: 110,
      h: 110,
      robot: "racer",
      start: { x: 25, y: 85, heading: 0 },
      walls: [{ x: 38, y: 48, w: 24, h: 24 }],
      collectibles: [
        { id: "g1", x: 50, y: 85, kind: "gem" },
        { id: "g2", x: 75, y: 60, kind: "gem" },
        { id: "g3", x: 50, y: 35, kind: "gem" },
        { id: "g4", x: 25, y: 60, kind: "gem" },
      ],
    }),
    check: mineCheck(4, { print: true }, "4 crystals for {used} cm, with one loop. Miner Jo is impressed!"),
    starter: routeStarter("The crystal loop"),
  }),

  DC(1, {
    id: "hall-wall",
    title: "Night shift",
    story: { who: "Guard Gus", face: "💂", says: "It's my first night with a robot helper! Patrol to the end of the hall, beep at the checkpoint, then come all the way back to me. Count your steps so you know how far to go back." },
    goal: "Drive to the end wall without touching it, beep, then drive backward to where you started.",
    hint: "let steps = 0; while (!obstacle()) { forward(2); steps++; } beep(); backward(steps * 2);",
    scene: { theme: "hall", wall: "gallery", decor: [{ kind: "statue", x: 60, y: 44 }, { kind: "statue", x: 120, y: 44 }] },
    world: corridor(),
    check(trace, world) {
      if (trace.stats.bumps > 0) return notYet("Bump! Check obstacle() before every step.");
      const atWall = trace.frames.find((f) => f.sensors.obstacle);
      if (!atWall) return notYet("Patrol all the way to the end wall first.");
      if (!trace.sounds.some((x) => x.kind === "beep" && x.t >= atWall.t)) return notYet("Beep at the checkpoint by the end wall.");
      const f = last(trace);
      return Math.abs(f.x - world.start.x) <= 3 ? pass("Patrol done and back with Gus. Your counter brought you home!") : notYet("Now go back to exactly where you started. Use a variable to count your steps.");
    },
    starter: starter("Night shift", "let steps = 0;\nforward(10);\n", "steps = 0\nforward(10)\n"),
  }),
  DC(2, {
    id: "dino-light",
    title: "Dinosaur hall",
    story: { who: "Guard Gus", face: "💂", says: "The dinosaur hall is pitch black at night. Light it up so I can see the T. rex, then switch off when it's bright again. Stop before the wall." },
    goal: "Light on in the dark, off where it's bright. Stop before the end wall.",
    hint: "In your loop: if (light() < 30) led on, else led off. Then check obstacle().",
    scene: { theme: "dinohall", wall: "gallery", decor: [{ kind: "dino", x: 84, y: 40 }] },
    world: corridor({ lightZones: [{ x: 60, y: 6, w: 50, h: 44, level: 12, label: "Dino hall" }] }),
    check(trace, world) {
      if (trace.stats.bumps > 0) return notYet("Bump! Stop before the wall.");
      if (!last(trace).sensors.obstacle) return notYet("Keep going until the wall is close.");
      return lightMatch(trace, world) >= 0.85 ? pass("ROAR! Gus saw the T. rex in your light, and you saved power after. Smart!") : notYet("Light on in the dark hall, off where it's bright.");
    },
    starter: starter("Dinosaur hall", "forward(10);\n", "forward(10)\n"),
  }),
  DC(3, {
    id: "sculpture-photo",
    title: "Photo for the catalogue",
    story: { who: "Curator Ines", face: "👩‍💼", says: "We need a photo of our new sculpture for the catalogue. When the floor under you turns yellow, that's the photo spot. Take ONE photo, then carry on to the wall." },
    goal: "When the floor under you is yellow, take one photo(). Then stop before the wall.",
    hint: 'if (colour() === "yellow" && !taken) { photo(); taken = true; }',
    scene: { theme: "sculpture", wall: "gallery", decor: [{ kind: "statue", x: 97, y: 44 }] },
    world: corridor({ zones: [{ id: "spot", x: 86, y: 6, w: 22, h: 44, colour: "yellow", label: "Photo spot" }] }),
    check(trace, world) {
      const spot = world.zones[0];
      if (trace.stats.bumps > 0) return notYet("Bump! Stop before the wall.");
      if (trace.stats.photos.length > 1) return notYet("Just ONE photo, please. Use a variable to remember you took it.");
      const inSpot = trace.stats.photos.some((t) => {
        const f = trace.frames.find((fr) => fr.t >= t);
        return f && inZone(f, spot);
      });
      if (!inSpot) return notYet("Take the photo while you're on the yellow spot.");
      return last(trace).sensors.obstacle ? pass("Perfect shot for the catalogue! Ines is printing it now.") : notYet("Great photo! Now keep going until the wall is close.");
    },
    starter: starter("Photo for the catalogue", "forward(10);\n", "forward(10)\n"),
  }),
  DC(4, {
    id: "school-corner",
    title: "The corner",
    story: { who: "Guard Gus", face: "💂", says: "This hall turns a corner! Here's the trick: IF a wall is ahead, turn left. ELSE, step forward. Count your turns so you know when you've arrived." },
    goal: "If a wall is ahead, turn left; else step forward. Reach the Masterpiece room.",
    hint: "After 1 turn, the next wall means you've arrived.",
    scene: { theme: "classroom", wall: "gallery", zoneIcons: { exit: "star" } },
    world: base({ w: 160, h: 110, robot: "racer", start: { x: 15, y: 95, heading: 0 }, light: 85, walls: [{ x: 0, y: 0, w: 120, h: 75 }], zones: [{ id: "exit", x: 122, y: 0, w: 38, h: 28, colour: "yellow", label: "Masterpiece room" }] }),
    check(trace, world) {
      if (trace.stats.bumps > 0) return notYet("Bump! Turn before you touch a wall.");
      return inZone(last(trace), world.zones[0]) ? pass("Round the corner, all by sensor. Gus didn't even need a map!") : notYet("Keep going: if a wall is ahead, turn left.");
    },
    starter: starter("The corner", "forward(10);\n", "forward(10)\n"),
  }),
  DC(5, {
    id: "glasshouse-u",
    title: "Full patrol lap",
    story: { who: "Curator Ines", face: "👩‍💼", says: "Tonight, patrol the WHOLE glass house: all the way round the outside, past every wall, and stop back where you started. Count your corners so you know when the lap is done." },
    goal: "Use if wall ahead → turn left, else → forward. Count your turns and stop after one full lap, back near the start.",
    hint: "After 3 turns, the next wall means the lap is done. Stop there.",
    scene: { theme: "greenhouse", wall: "building", decor: [{ kind: "plant", x: 30, y: 55 }, { kind: "plant", x: 130, y: 55 }] },
    world: base({ w: 160, h: 110, robot: "racer", start: { x: 15, y: 95, heading: 0 }, light: 85, walls: [{ x: 50, y: 35, w: 60, h: 40 }] }),
    check(trace, world) {
      if (trace.stats.bumps > 0) return notYet("Bump! Turn before you touch a wall.");
      if (trace.stats.turned < 265) return notYet("Keep going round. A full lap passes all 4 walls.");
      if (sweptAround(trace, { x: 80, y: 55 }) < 300) return notYet("Go all the way round the glass house.");
      const f = last(trace);
      return Math.hypot(f.x - world.start.x, f.y - world.start.y) <= 15 ? pass("One full lap, counted by your code. Ines can lock up now!") : notYet("You kept going! Count your turns and stop when you're back at the start.");
    },
    starter: starter("Full patrol lap", "let turns = 0;\nforward(10);\n", "turns = 0\nforward(10)\n"),
  }),
];

