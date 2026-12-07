// Focus Lab reference solutions (tests only, never shipped). Each wins its level at 3 stars.
export const FOCUS_SOLUTIONS = {
  "screen-check": `display("Focus Lab online");
beep();
`,
  "store-it": `let minutes = 25;
display(minutes + " min");
`,
  "button-press": `display("Press Start");

function startFocus() {
  display("Focus mode on");
  beep();
}

on("start", startFocus);
`,
  "tap-counter": `let tasks = 0;
display(tasks);

function addTask() {
  tasks = tasks + 1;
  display(tasks);
}

on("plus", addTask);
`,
  "reset-button": `let laps = 0;
display(laps);

function addLap() {
  laps = laps + 1;
  display(laps);
}

function resetLaps() {
  laps = 0;
  display(laps);
}

on("plus", addLap);
on("reset", resetLaps);
`,
  countdown: `let seconds = 5;
display(seconds);

function tick() {
  if (seconds > 0) {
    seconds = seconds - 1;
  }
  if (seconds === 0) {
    display("Break time!");
    beep();
  } else {
    display(seconds);
  }
}

on("tick", tick);
`,
  "add-minutes": `let total = 0;
display("Total: " + total + " min");

function add(n) {
  total = Math.min(60, total + n);
  display("Total: " + total + " min");
}

on("five", () => add(5));
on("ten", () => add(10));
`,
  "mode-switch": `let onBreak = false;

function label() {
  if (onBreak) {
    return "Break";
  }
  return "Focus";
}

function flip() {
  onBreak = !onBreak;
  if (onBreak) {
    beep();
  }
  display(label());
}

display(label());
on("switch", flip);
`,
  "gadget-bugs": `let stars = 0;
display(stars);

function addStar() {
  stars = stars + 1;
  display(stars);
}

function resetStars() {
  stars = 0;
  display(stars);
}

on("plus", addStar);
on("reset", resetStars);
`,
  "habit-tracker": `let water = 0;
let stretch = 0;

function show() {
  display("💧 " + water + " · 🧘 " + stretch);
}

function drink() {
  water = water + 1;
  show();
}

function move() {
  stretch = stretch + 1;
  show();
}

function newDay() {
  water = 0;
  stretch = 0;
  show();
}

show();
on("water", drink);
on("stretch", move);
on("reset", newDay);
`,
};

/** Wrong answers that must NOT earn full marks: [level id, code, max stars]. */
export const FOCUS_WRONG = [
  ["store-it", `display("25 min");\n`, 1],
  ["tap-counter", `let tasks = 0;\ndisplay(tasks);\nfunction addTask() {\n  display(tasks + 1);\n}\non("plus", addTask);\n`, 0],
  ["reset-button", `let laps = 0;\ndisplay(laps);\nfunction addLap() {\n  laps = laps + 1;\n  display(laps);\n}\nfunction resetLaps() {\n  display(0);\n}\non("plus", addLap);\non("reset", resetLaps);\n`, 1],
  ["button-press", `display("Press Start");\nfunction startFocus() {\n  display("Focus mode on");\n}\non("start", startFocus());\n`, 0],
  ["countdown", `let seconds = 5;\ndisplay(seconds);\nfunction tick() {\n  seconds = seconds - 1;\n  if (seconds <= 0) {\n    display("Break time!");\n    beep();\n  } else {\n    display(seconds);\n  }\n}\non("tick", tick);\n`, 1],
];
