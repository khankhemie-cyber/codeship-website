/**
 * Focus Lab — Developers (Grades 4–5), Semester 1: variables, functions, events.
 *
 * Each level is a little gadget for the launch crew's focus station: a screen
 * and some buttons. The student writes real JavaScript that keeps values in
 * variables, groups steps into functions, and wires buttons to them with
 * on("start", startFocus). Tests are plain data: press these buttons, expect
 * this on the screen.
 *
 * `runFocus` is deliberately self-contained (no imports, no closures over
 * module scope) so runInWorker can stringify it into a Web Worker. Student
 * code runs there, away from the page, with a loop cap and a hard timeout.
 */
import type { RawError } from "./sandbox";
import { FOCUS_CATALOG } from "./catalog";

export { FOCUS_CATALOG };

export interface FocusButton {
  id: string;
  label: string;
}

export interface FocusTest {
  name: string;
  /** Buttons pressed, in order, after the code first runs. */
  events: string[];
  /** What the screen must show at the end (compared as trimmed text). */
  expect: string;
  /** Total beeps expected, when the test checks beeps. */
  beeps?: number;
  /** Variable values expected at the end, when the test checks them. */
  vars?: Record<string, string | number | boolean>;
}

export interface FocusLevel {
  id: string;
  title: string;
  concept: string;
  lesson: string;
  example: string;
  mission: string;
  buttons: FocusButton[];
  starter: string;
  par: number;
  hint: string;
  tests: FocusTest[];
  bonus: FocusTest;
  /** Variables the tests may read (names only). */
  watch: string[];
  tools: { label: string; insert: string }[];
  /** Set on "fix the bug" levels: the starter runs but is broken. */
  bugHunt?: boolean;
}

export interface FocusPayload {
  code: string;
  buttons: string[];
  scripts: string[][];
  watch: string[];
}

export interface FocusRun {
  /** Screen text after setup, then after each button press. */
  screens: string[];
  beeps: number;
  /** Buttons pressed that had nothing wired to them. */
  unwired: string[];
  vars: Record<string, string | number | boolean | null>;
  error: RawError | null;
}

/** Runs the student's code once per script of button presses. Self-contained: it runs inside a worker. */
export function runFocus(payload: FocusPayload): FocusRun[] {
  const out: FocusRun[] = [];
  const valid = /^[A-Za-z_$][\w$]*$/;
  const watchSrc = payload.watch
    .filter((n) => valid.test(n))
    .map((n) => JSON.stringify(n) + ": (typeof " + n + ' === "undefined" ? undefined : ' + n + ")")
    .join(", ");
  for (let s = 0; s < payload.scripts.length; s++) {
    const script = payload.scripts[s];
    let screen = "";
    let beeps = 0;
    let steps = 0;
    let loops = 0;
    const screens: string[] = [];
    const unwired: string[] = [];
    const handlers: Record<string, () => unknown> = {};
    const box: { watcher: null | (() => Record<string, unknown>) } = { watcher: null };
    let error: RawError | null = null;
    const __loop = () => {
      loops++;
      if (loops > 20000) throw { __stop: "loop" };
    };
    const act = () => {
      steps++;
      if (steps > 5000) throw { __stop: "loop" };
    };
    const display = (value: unknown) => {
      act();
      screen = value === undefined ? "undefined" : String(value);
    };
    const beep = () => {
      act();
      beeps++;
    };
    const on = (name: unknown, handler: unknown) => {
      act();
      const ids = payload.buttons;
      if (ids.indexOf(String(name)) < 0) {
        throw {
          __stop: "event",
          detail: ids.length
            ? "There’s no \"" + String(name) + "\" button. Buttons here: " + ids.join(", ") + "."
            : "This gadget has no buttons yet, so there’s nothing to wire with on().",
        };
      }
      if (typeof handler !== "function") {
        throw {
          __stop: "event",
          detail:
            "The second part of on(\"" +
            String(name) +
            "\", …) must be a function. Write just its name with no (), like on(\"" +
            String(name) +
            "\", myFunction).",
        };
      }
      handlers[String(name)] = handler as () => unknown;
    };
    try {
      const fn = new Function(
        "display",
        "beep",
        "on",
        "__loop",
        "__watch",
        "self",
        "postMessage",
        "fetch",
        "importScripts",
        "globalThis",
        "XMLHttpRequest",
        "WebSocket",
        '"use strict";\n' + payload.code + "\n;__watch(function () { return {" + watchSrc + "}; });",
      );
      fn(display, beep, on, __loop, (w: () => Record<string, unknown>) => {
        box.watcher = w;
      });
      screens.push(screen);
      for (let i = 0; i < script.length; i++) {
        const h = handlers[script[i]];
        if (h) h();
        else unwired.push(script[i]);
        screens.push(screen);
      }
    } catch (e) {
      const err = e as { __stop?: string; detail?: string; name?: string; message?: string };
      if (err && typeof err === "object" && err.__stop) error = { stop: err.__stop, message: String(err.detail || "") };
      else error = { name: err && err.name ? String(err.name) : "Error", message: String((err && err.message) || e) };
    }
    const vars: Record<string, string | number | boolean | null> = {};
    if (box.watcher) {
      try {
        const raw = box.watcher();
        for (const k in raw) {
          const v = raw[k];
          vars[k] = v === undefined ? null : typeof v === "object" || typeof v === "function" ? String(v) : (v as string | number | boolean);
        }
      } catch {
        /* ignore */
      }
    }
    out.push({ screens, beeps, unwired, vars, error });
  }
  return out;
}

/** Scripts to run for a level: [live preview baseline, ...tests, bonus]. */
export function focusScripts(level: FocusLevel): string[][] {
  return [[], ...level.tests.map((t) => t.events), level.bonus.events];
}

export function focusPayload(level: FocusLevel, guardedCode: string, scripts = focusScripts(level)): FocusPayload {
  return { code: guardedCode, buttons: level.buttons.map((b) => b.id), scripts, watch: level.watch };
}

export interface TestResult {
  pass: boolean;
  got: string;
  note: string;
}

export function checkTest(test: FocusTest, run: FocusRun): TestResult {
  const got = run.screens.length ? run.screens[run.screens.length - 1] : "";
  if (run.error) return { pass: false, got, note: "The code stopped with an error." };
  if (got.trim() !== test.expect.trim()) return { pass: false, got, note: `Screen shows "${got}", expected "${test.expect}".` };
  if (test.beeps !== undefined && run.beeps !== test.beeps)
    return { pass: false, got, note: `Beeped ${run.beeps} time${run.beeps === 1 ? "" : "s"}, expected ${test.beeps}.` };
  if (test.vars) {
    for (const k of Object.keys(test.vars)) {
      if (run.vars[k] !== test.vars[k])
        return { pass: false, got, note: `The variable ${k} is ${JSON.stringify(run.vars[k] ?? undefined) ?? "missing"}, expected ${JSON.stringify(test.vars[k])}.` };
    }
  }
  return { pass: true, got, note: "" };
}

export interface FocusScore {
  results: TestResult[];
  bonus: TestResult;
  stars: number;
  error: RawError | null;
}

/** `runs` come from focusScripts order: [baseline, ...tests, bonus]. */
export function scoreFocus(level: FocusLevel, runs: FocusRun[], lines: number): FocusScore {
  const results = level.tests.map((t, i) => checkTest(t, runs[i + 1]));
  const bonus = checkTest(level.bonus, runs[runs.length - 1]);
  const error = runs.map((r) => r.error).find(Boolean) ?? null;
  let stars = 0;
  if (results.every((r) => r.pass)) {
    stars = 1;
    if (bonus.pass) stars = 2;
    if (stars === 2 && lines <= level.par) stars = 3;
  }
  return { results, bonus, stars, error };
}

/* Tap-to-insert snippets */
export const DISPLAY = { label: "display()", insert: 'display("Hello, crew!");\n' };
export const BEEP = { label: "beep()", insert: "beep();\n" };
export const LET = { label: "let", insert: "let count = 0;\n" };
export const FUNC = { label: "function", insert: "function doThing() {\n  \n}\n" };
export const ON = { label: 'on("…")', insert: 'on("start", doThing);\n' };
export const PLUS_ONE = { label: "+ 1", insert: "count = count + 1;\n" };
export const IF = { label: "if", insert: "if (count > 0) {\n  \n}\n" };
export const ARROW = { label: "() => add(5)", insert: 'on("five", () => add(5));\n' };
export const RETURN = { label: "return", insert: 'return "Focus";\n' };

/**
 * The free gadgets (1–5). They ship with the page so anyone can play them.
 * Gadgets 6+ are part of the paid program: their data lives only on the server
 * (src/lib/games/paid/focus.ts) and is sent by /api/arcade/levels to a browser
 * holding the class-password cookie. Never import the paid file from client
 * code, or the paid levels end up in the public JavaScript.
 */
export const FOCUS_FREE_LEVELS: FocusLevel[] = [
  {
    id: "screen-check",
    title: "Screen Check",
    concept: "Output & strings",
    lesson:
      "display() puts a value on the gadget’s screen. Text inside quotes is called a string. beep() makes the gadget beep.",
    example: 'display("Hello, crew!");\nbeep();',
    mission: "Power up the focus station: make the screen say Focus Lab online.",
    buttons: [],
    starter: '// Make the screen say: Focus Lab online\ndisplay("");\n',
    par: 2,
    hint: 'Put the words between the quotes: display("Focus Lab online"); For the bonus star, add beep(); on the next line.',
    tests: [{ name: "Screen says Focus Lab online", events: [], expect: "Focus Lab online" }],
    bonus: { name: "Bonus: one launch beep", events: [], expect: "Focus Lab online", beeps: 1 },
    watch: [],
    tools: [DISPLAY, BEEP],
  },
  {
    id: "store-it",
    title: "Store It",
    concept: "Variables",
    lesson:
      "A variable is a labelled box that stores a value. let makes a new one. The + sign joins a number and a string together into one piece of text.",
    example: 'let crew = 4;\ndisplay(crew + " astronauts");',
    mission: "Store the focus time in a variable called minutes, then show 25 min on the screen.",
    buttons: [],
    starter: 'let minutes = 25;\n// Show minutes + " min" on the screen\n',
    par: 2,
    hint: 'Join the variable and the text: display(minutes + " min");',
    tests: [{ name: "Screen shows 25 min", events: [], expect: "25 min" }],
    bonus: { name: "Bonus: the minutes variable holds 25", events: [], expect: "25 min", vars: { minutes: 25 } },
    watch: ["minutes"],
    tools: [LET, DISPLAY],
  },
  {
    id: "button-press",
    title: "Button Press",
    concept: "Events & functions",
    lesson:
      "A function is a named group of steps. It only runs when something calls it. on(\"start\", startFocus) means: when the Start button is pressed (an event), run startFocus. Write the function name with no () — the button calls it later.",
    example: 'function cheer() {\n  display("Go crew!");\n}\n\non("start", cheer);',
    mission: "The screen says Press Start. When the crew presses Start, show Focus mode on.",
    buttons: [{ id: "start", label: "▶ Start" }],
    starter:
      'display("Press Start");\n\nfunction startFocus() {\n  // show Focus mode on\n}\n\n// Wire the Start button to startFocus here\n',
    par: 5,
    hint: 'Inside the function: display("Focus mode on"); Then wire it: on("start", startFocus); Bonus: add beep(); inside the function too.',
    tests: [
      { name: "Before pressing: Press Start", events: [], expect: "Press Start" },
      { name: "Press Start: Focus mode on", events: ["start"], expect: "Focus mode on" },
    ],
    bonus: { name: "Bonus: beeps every time Start is pressed", events: ["start", "start"], expect: "Focus mode on", beeps: 2 },
    watch: [],
    tools: [DISPLAY, FUNC, ON, BEEP],
  },
  {
    id: "tap-counter",
    title: "Tap Counter",
    concept: "Changing variables",
    lesson:
      "A variable can change while the program runs. tasks = tasks + 1 means: take what is in tasks, add 1, and put the answer back in tasks.",
    example: "let score = 0;\nscore = score + 1;\ndisplay(score); // 1",
    mission: "Count finished study tasks. The screen starts at 0, and each tap of ＋1 adds 1 and shows the new count.",
    buttons: [{ id: "plus", label: "＋1 Task done" }],
    starter: 'let tasks = 0;\ndisplay(tasks);\n\nfunction addTask() {\n  // add 1 to tasks, then show it\n}\n\non("plus", addTask);\n',
    par: 6,
    hint: "Inside addTask: tasks = tasks + 1; then display(tasks);",
    tests: [
      { name: "Starts at 0", events: [], expect: "0" },
      { name: "One tap shows 1", events: ["plus"], expect: "1" },
      { name: "Three taps show 3", events: ["plus", "plus", "plus"], expect: "3" },
    ],
    bonus: { name: "Bonus: the tasks variable really holds 3", events: ["plus", "plus", "plus"], expect: "3", vars: { tasks: 3 } },
    watch: ["tasks"],
    tools: [PLUS_ONE, DISPLAY],
  },
  {
    id: "reset-button",
    title: "Reset Button",
    concept: "Two events",
    lesson:
      "A gadget can have many buttons, and each one can run its own function. Wire each button with its own on(...) line.",
    example: 'on("plus", addLap);\non("reset", resetLaps);',
    mission: "Lap counter for the crew’s exercise bike: ＋1 adds a lap, Reset puts laps back to 0 and shows 0.",
    buttons: [
      { id: "plus", label: "＋1 Lap" },
      { id: "reset", label: "↺ Reset" },
    ],
    starter:
      'let laps = 0;\ndisplay(laps);\n\nfunction addLap() {\n  laps = laps + 1;\n  display(laps);\n}\n\nfunction resetLaps() {\n  // set laps back to 0 and show it\n}\n\non("plus", addLap);\n// Wire the Reset button too\n',
    par: 10,
    hint: 'In resetLaps: laps = 0; display(laps); Then add on("reset", resetLaps);',
    tests: [
      { name: "Two laps show 2", events: ["plus", "plus"], expect: "2" },
      { name: "Reset shows 0", events: ["plus", "plus", "reset"], expect: "0" },
    ],
    bonus: { name: "Bonus: after Reset, one lap shows 1", events: ["plus", "plus", "reset", "plus"], expect: "1" },
    watch: ["laps"],
    tools: [DISPLAY, FUNC, ON],
  },
];
