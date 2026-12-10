/**
 * SERVER ONLY: Focus Lab gadgets 6–10 (paid program).
 * Imported only by src/app/api/arcade/levels/route.ts. Do not import this from
 * any client component, or these levels become readable in the public bundle.
 */
import { ARROW, BEEP, DISPLAY, FUNC, IF, LET, ON, RETURN, type FocusLevel } from "../focus";

export const FOCUS_PAID_LEVELS: FocusLevel[] = [
  {
    id: "countdown",
    title: "Countdown Clock",
    concept: "Timer events",
    lesson:
      "A timer is just an event that happens every second. Each tick, the gadget runs your function. An if lets the function check something first: if (seconds > 0) { ... } only runs when seconds is more than 0.",
    example: "function tick() {\n  if (fuel > 0) {\n    fuel = fuel - 1;\n  }\n  display(fuel);\n}",
    mission:
      "Build the crew’s break countdown. It starts at 5 and every tick takes 1 second away. At 0, show Break time! and beep. It must never count below zero.",
    buttons: [{ id: "tick", label: "⏱ 1 second passes" }],
    starter: 'let seconds = 5;\ndisplay(seconds);\n\nfunction tick() {\n  seconds = seconds - 1;\n  display(seconds);\n}\n\non("tick", tick);\n',
    par: 10,
    hint:
      'Only subtract while seconds > 0. Then: if (seconds === 0) { display("Break time!"); beep(); } else { display(seconds); }',
    tests: [
      { name: "Starts at 5", events: [], expect: "5" },
      { name: "Two ticks show 3", events: ["tick", "tick"], expect: "3" },
      { name: "Five ticks: Break time! and one beep", events: ["tick", "tick", "tick", "tick", "tick"], expect: "Break time!", beeps: 1 },
    ],
    bonus: {
      name: "Bonus: seven ticks never go below 0",
      events: ["tick", "tick", "tick", "tick", "tick", "tick", "tick"],
      expect: "Break time!",
      vars: { seconds: 0 },
    },
    watch: ["seconds"],
    tools: [IF, DISPLAY, BEEP],
  },
  {
    id: "add-minutes",
    title: "Minute Adder",
    concept: "Function parameters",
    lesson:
      "A parameter is a variable a function gets each time it is called: function add(n) can add 5 one time and 10 the next. To wire a button to add(5), wrap it in an arrow function: on(\"five\", () => add(5)). The () => means “run this later, when the button is pressed”.",
    example: 'function boost(n) {\n  speed = speed + n;\n}\n\non("small", () => boost(1));\non("big", () => boost(10));',
    mission:
      "Log the crew’s study minutes. Both buttons use ONE function, add(n). Show Total: 15 min style text. Crew rule for the bonus: the total stops at 60.",
    buttons: [
      { id: "five", label: "＋5 min" },
      { id: "ten", label: "＋10 min" },
    ],
    starter:
      'let total = 0;\ndisplay("Total: " + total + " min");\n\nfunction add(n) {\n  // add n to total, then show "Total: ... min"\n}\n\non("five", () => add(5));\n',
    par: 7,
    hint:
      'In add: total = total + n; then display("Total: " + total + " min"); Wire the other button: on("ten", () => add(10)); Bonus: Math.min(60, total + n) picks the smaller number.',
    tests: [
      { name: "Starts at Total: 0 min", events: [], expect: "Total: 0 min" },
      { name: "+5 then +10 shows Total: 15 min", events: ["five", "ten"], expect: "Total: 15 min" },
      { name: "+10 +10 +5 shows Total: 25 min", events: ["ten", "ten", "five"], expect: "Total: 25 min" },
    ],
    bonus: {
      name: "Bonus: seven +10s stop at Total: 60 min",
      events: ["ten", "ten", "ten", "ten", "ten", "ten", "ten"],
      expect: "Total: 60 min",
    },
    watch: ["total"],
    tools: [ARROW, DISPLAY, IF],
  },
  {
    id: "mode-switch",
    title: "Focus / Break Switch",
    concept: "Return values",
    lesson:
      "A function can hand back an answer with return. label() works out a word and returns it, so display(label()) shows that word. ! means “not”: onBreak = !onBreak flips true to false and false to true.",
    example: 'function mood() {\n  if (happy) {\n    return "Yay";\n  }\n  return "Meh";\n}\n\ndisplay(mood());',
    mission:
      "Make the station’s mode switch. label() returns Break when onBreak is true, otherwise Focus. Bonus: beep only when switching to Break.",
    buttons: [{ id: "switch", label: "⇄ Switch mode" }],
    starter:
      'let onBreak = false;\n\nfunction label() {\n  // return "Break" when onBreak is true, otherwise "Focus"\n  return "Focus";\n}\n\nfunction flip() {\n  onBreak = !onBreak;\n  display(label());\n}\n\ndisplay(label());\non("switch", flip);\n',
    par: 12,
    hint: 'In label(): if (onBreak) { return "Break"; } return "Focus"; For the bonus, in flip(): if (onBreak) { beep(); }',
    tests: [
      { name: "Starts on Focus", events: [], expect: "Focus" },
      { name: "One switch: Break", events: ["switch"], expect: "Break" },
      { name: "Two switches: Focus again", events: ["switch", "switch"], expect: "Focus" },
    ],
    bonus: { name: "Bonus: three switches beep twice (only into Break)", events: ["switch", "switch", "switch"], expect: "Break", beeps: 2 },
    watch: ["onBreak"],
    tools: [RETURN, IF, BEEP],
  },
  {
    id: "gadget-bugs",
    title: "Gadget Bug Hunt",
    concept: "Debugging",
    lesson:
      "Bugs are clues, not failures! Run the code, press the buttons, and read the console. Check three things: can the variable change (let, not const)? Do the steps happen in the right order? Is each button wired to the right function?",
    example: "let fixed = 0;   // let can change\nfixed = fixed + 1;\ndisplay(fixed); // show AFTER changing",
    mission: "The star-chart counter is broken. Find and fix 3 bugs so ＋1 Star counts up and Reset goes back to 0.",
    buttons: [
      { id: "plus", label: "＋1 Star" },
      { id: "reset", label: "↺ Reset" },
    ],
    starter:
      'const stars = 0;\ndisplay(stars);\n\nfunction addStar() {\n  display(stars);\n  stars = stars + 1;\n}\n\nfunction resetStars() {\n  stars = 0;\n  display(stars);\n}\n\non("plus", addStar);\non("reset", addStar);\n',
    par: 10,
    hint: "Bug 1: const can’t change, use let. Bug 2: in addStar, add 1 BEFORE you display. Bug 3: Reset should run resetStars.",
    tests: [
      { name: "One star shows 1", events: ["plus"], expect: "1" },
      { name: "Three stars show 3", events: ["plus", "plus", "plus"], expect: "3" },
      { name: "Reset shows 0", events: ["plus", "plus", "reset"], expect: "0" },
    ],
    bonus: { name: "Bonus: Reset, then one star shows 1", events: ["plus", "reset", "plus"], expect: "1" },
    watch: ["stars"],
    tools: [LET, DISPLAY, ON],
    bugHunt: true,
  },
  {
    id: "habit-tracker",
    title: "Habit Tracker",
    concept: "Many variables",
    lesson:
      "Real apps keep track of lots of values at once, each in its own variable. A helper function like show() builds the screen text from all of them, so every button can just call show().",
    example: 'function show() {\n  display("🍎 " + apples + " · 🍌 " + bananas);\n}',
    mission:
      "Build the crew’s habit tracker. Water and Stretch each count up, New day sets both to 0. The screen looks like 💧 3 · 🧘 2.",
    buttons: [
      { id: "water", label: "💧 Water" },
      { id: "stretch", label: "🧘 Stretch" },
      { id: "reset", label: "↺ New day" },
    ],
    starter: 'let water = 0;\nlet stretch = 0;\n\nfunction show() {\n  // finish this: 💧 0 · 🧘 0\n  display("💧 " + water);\n}\n\nshow();\n',
    par: 18,
    hint:
      'show(): display("💧 " + water + " · 🧘 " + stretch); Then make drink(), move() and newDay() functions that change the variables and call show(), and wire all three buttons.',
    tests: [
      { name: "Starts at 💧 0 · 🧘 0", events: [], expect: "💧 0 · 🧘 0" },
      { name: "Water ×3, Stretch ×2", events: ["water", "water", "stretch", "water", "stretch"], expect: "💧 3 · 🧘 2" },
      { name: "New day resets both", events: ["water", "stretch", "reset"], expect: "💧 0 · 🧘 0" },
    ],
    bonus: { name: "Bonus: New day, then one water", events: ["water", "water", "stretch", "reset", "water"], expect: "💧 1 · 🧘 0" },
    watch: ["water", "stretch"],
    tools: [{ label: "show line", insert: 'display("💧 " + water + " · 🧘 " + stretch);\n' }, LET, FUNC, ON],
  },
  {
    id: "launch-guard",
    title: "Launch Guard",
    concept: "Guard with a boolean",
    lesson:
      "A boolean is true or false. Use one as a guard: let running = false; then if (running) { ... } only does the job while the gadget is running. A guard stops a button from doing something at the wrong time.",
    example: "let ready = false;\n\nfunction go() {\n  if (ready) {\n    // only when ready\n  }\n}",
    mission:
      "The launch countdown must not start twice. Start begins at 5. Each tick takes 1 away. At 0, show Break time! and beep once. Ticks before Start do nothing. A second Start while counting does nothing. After Break time!, Start works again.",
    buttons: [
      { id: "start", label: "▶ Start" },
      { id: "tick", label: "⏱ 1 second passes" },
    ],
    starter:
      'let seconds = 5;\ndisplay("Press Start");\n\nfunction startCount() {\n  seconds = 5;\n  display(seconds);\n}\n\nfunction tick() {\n  seconds = seconds - 1;\n  if (seconds === 0) {\n    display("Break time!");\n    beep();\n  } else {\n    display(seconds);\n  }\n}\n\non("start", startCount);\non("tick", tick);\n',
    par: 20,
    hint:
      "Add let running = false. In start: if (running) return; then set running = true. In tick: if (!running) return; and set running = false when the time is up.",
    tests: [
      { name: "No presses shows Press Start", events: [], expect: "Press Start" },
      { name: "A tick before Start does nothing", events: ["tick"], expect: "Press Start" },
      { name: "Start, tick, tick shows 3", events: ["start", "tick", "tick"], expect: "3" },
      { name: "A second Start does not restart the count", events: ["start", "tick", "start", "tick"], expect: "3" },
      { name: "Start then 5 ticks: Break time! and one beep", events: ["start", "tick", "tick", "tick", "tick", "tick"], expect: "Break time!", beeps: 1 },
    ],
    bonus: {
      name: "Bonus: Start works again after Break time!",
      events: ["start", "tick", "tick", "tick", "tick", "tick", "start"],
      expect: "5",
    },
    watch: ["seconds", "running"],
    tools: [
      { label: "let running", insert: "let running = false;\n" },
      { label: "if (running)", insert: "if (running) {\n  return;\n}\n" },
      { label: "running = true", insert: "running = true;\n" },
      IF,
      DISPLAY,
      BEEP,
    ],
  },
];
