/**
 * Snack Detective — Developers (Grades 4–5), Semester 2: conditionals, functions.
 *
 * The launch crew needs snacks packed. Each level the student writes one
 * JavaScript function (if / else if / else) that labels a snack. The engine
 * calls it for every "case file" (visible snacks with the expected answer) and
 * for hidden "mystery snacks" that are only revealed after a run, so a rule
 * that hardcodes snack names does not earn the second star.
 *
 * `runSnack` is self-contained (no imports, no closures over module scope) so
 * runInWorker can stringify it into a Web Worker. Student code runs there with
 * the loop guard (see sandbox.ts) and a hard timeout.
 *
 * Levels 6+ are part of the paid program: their data lives only on the server
 * (src/lib/games/paid/snack.ts). Never import that file from client code.
 */
import { countLines, type RawError } from "./sandbox";
import { SNACK_CATALOG } from "./catalog";

export { SNACK_CATALOG };

export interface Snack {
  name: string;
  emoji: string;
  /** Grams per serving. */
  sugar: number;
  fiber: number;
  protein: number;
  fruit: boolean;
  veggie: boolean;
  nuts: boolean;
}

export type SnackAnswer = string | number | boolean;

export interface SnackCase {
  /** The snack handed to the function. Number levels ("Serving Maths") give `args` instead. */
  snack?: Snack;
  /** Arguments for a number function, like [90, 3] for servingTotal(90, 3). */
  args?: unknown[];
  /** Title for the case card when there is no snack. */
  label?: string;
  /** An extra check shown with the case files that does not count for stars. */
  bonus?: boolean;
  expect: SnackAnswer;
  /** Mystery snack: hidden until the code has run. */
  hidden?: boolean;
  /** Function to call for this case (defaults to the level's `fn`). */
  fn?: string;
  /** Optional second argument: the crew member the snack is for. */
  crew?: string;
}

export interface SnackLevel {
  id: string;
  title: string;
  concept: string;
  lesson: string;
  example: string;
  mission: string;
  /** The function the student writes, e.g. "label". */
  fn: string;
  /** Helper functions that must be called (beyond being defined). */
  mustCall?: string[];
  starter: string;
  par: number;
  hint: string;
  tools: { label: string; insert: string }[];
  cases: SnackCase[];
}

/* ------------------------------------------------------------------ */
/* Runner (stringified into the worker)                                 */
/* ------------------------------------------------------------------ */

export interface SnackRunPayload {
  code: string;
  cases: { fn: string; snack?: Snack; crew?: string; args?: unknown[] }[];
}

export interface SnackCaseResult {
  kind: "ok" | "missing" | "error";
  got?: SnackAnswer | null;
  /** typeof the returned value ("undefined" when nothing was returned). */
  type?: string;
  error?: RawError;
}

export interface SnackRun {
  setupError: RawError | null;
  results: SnackCaseResult[];
  logs: string[];
}

export function runSnack(p: SnackRunPayload): SnackRun {
  const logs: string[] = [];
  let loops = 0;
  const __loop = () => {
    loops++;
    if (loops > 20000) throw { __stop: "loop" };
  };
  const toRaw = (e: unknown): RawError => {
    const err = e as { __stop?: string; message?: string; name?: string };
    if (err && typeof err === "object" && err.__stop) return { stop: err.__stop, message: "" };
    return { name: err && err.name ? String(err.name) : "Error", message: String((err && err.message) || e) };
  };
  const show = (v: unknown) => {
    if (typeof v === "string") return v;
    try {
      return JSON.stringify(v) ?? String(v);
    } catch {
      return String(v);
    }
  };
  const fakeConsole = {
    log: (...args: unknown[]) => {
      if (logs.length < 40) logs.push(args.map(show).join(" ").slice(0, 160));
    },
  };
  const names: string[] = [];
  for (let i = 0; i < p.cases.length; i++) if (names.indexOf(p.cases[i].fn) < 0) names.push(p.cases[i].fn);
  const getter =
    "\n;return {" +
    names.map((n) => JSON.stringify(n) + ": (typeof " + n + ' === "function" ? ' + n + " : undefined)").join(", ") +
    "};";

  let fns: Record<string, unknown> = {};
  try {
    const make = new Function(
      "__loop",
      "console",
      "self",
      "postMessage",
      "fetch",
      "importScripts",
      "globalThis",
      "XMLHttpRequest",
      "WebSocket",
      '"use strict";\n' + p.code + getter
    );
    const out = make(__loop, fakeConsole);
    fns = out && typeof out === "object" ? (out as Record<string, unknown>) : {};
  } catch (e) {
    return { setupError: toRaw(e), results: [], logs };
  }

  const results: SnackCaseResult[] = [];
  for (let i = 0; i < p.cases.length; i++) {
    const c = p.cases[i];
    const f = fns[c.fn];
    if (typeof f !== "function") {
      results.push({ kind: "missing" });
      continue;
    }
    loops = 0;
    try {
      const got = c.args
        ? f(...(JSON.parse(JSON.stringify(c.args)) as unknown[]))
        : c.crew === undefined
        ? f(JSON.parse(JSON.stringify(c.snack)))
        : f(JSON.parse(JSON.stringify(c.snack)), c.crew);
      const type = typeof got;
      if (type === "string" || type === "number" || type === "boolean") results.push({ kind: "ok", got: got as SnackAnswer, type });
      else if (type === "undefined") results.push({ kind: "ok", got: null, type });
      else results.push({ kind: "ok", got: show(got), type: type === "function" ? "function" : "object" });
    } catch (e) {
      results.push({ kind: "error", error: toRaw(e) });
    }
  }
  return { setupError: null, results, logs };
}

/* ------------------------------------------------------------------ */
/* Checking + stars (main thread / tests)                               */
/* ------------------------------------------------------------------ */

export function payloadFor(level: SnackLevel, code: string): SnackRunPayload {
  return { code, cases: level.cases.map((c) => ({ fn: c.fn ?? level.fn, snack: c.snack, crew: c.crew, args: c.args })) };
}

export function formatAnswer(v: SnackAnswer | null | undefined) {
  if (v === null || v === undefined) return "nothing";
  return typeof v === "string" ? `"${v}"` : String(v);
}

export interface CaseCheck {
  hidden: boolean;
  bonus: boolean;
  pass: boolean;
  got: string;
  expect: string;
  /** Friendly explanation when the case fails. */
  note: string | null;
  /** The raw error, when the function crashed on this case. */
  error?: RawError;
}

function stripComments(code: string) {
  return code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
}

/** Helpers named in `mustCall` that are defined but never called. */
export function missingCalls(level: SnackLevel, code: string): string[] {
  const clean = stripComments(code);
  return (level.mustCall ?? []).filter((name) => (clean.match(new RegExp(`\\b${name}\\s*\\(`, "g")) ?? []).length < 2);
}

export function checkCase(c: SnackCase, r: SnackCaseResult | undefined, fn: string): CaseCheck {
  const expect = formatAnswer(c.expect);
  const who = c.snack?.name ?? c.label ?? "this case";
  const base = { hidden: !!c.hidden, bonus: !!c.bonus, expect };
  if (!r || r.kind === "missing")
    return { ...base, pass: false, got: "—", note: `I can’t find a function called ${fn}. Check its name is spelled exactly ${fn}.` };
  if (r.kind === "error") return { ...base, pass: false, got: "error", note: null, error: r.error };
  const got = r.got;
  if (got === c.expect) return { ...base, pass: true, got: formatAnswer(got), note: null };
  let note: string;
  if (r.type === "undefined") note = `Your function didn’t return anything for ${who} — add a return line on that path.`;
  else if (typeof got === "string" && typeof c.expect === "number" && got.trim() === String(c.expect))
    note = `For ${who} you returned the text "${got}", but the case wants the number ${c.expect}. Drop the quotes.`;
  else if (typeof got === "number" && typeof c.expect === "string" && String(got) === c.expect)
    note = `For ${who} you returned the number ${got}, but the case wants the text "${c.expect}" in quotes.`;
  else if (typeof got === "string" && typeof c.expect === "string" && got.toLowerCase() === c.expect.toLowerCase())
    note = `So close! For ${who} you returned "${got}" but the case wants "${c.expect}". Capital letters matter.`;
  else note = `For ${who} you returned ${formatAnswer(got)}, but the case file says ${expect}.`;
  return { ...base, pass: false, got: formatAnswer(got), note };
}

export interface SnackScore {
  checks: CaseCheck[];
  visiblePass: boolean;
  hiddenPass: boolean;
  lines: number;
  stars: number;
  missing: string[];
}

export function scoreSnack(level: SnackLevel, run: SnackRun, code: string): SnackScore {
  const checks = level.cases.map((c, i) => checkCase(c, run.results[i], c.fn ?? level.fn));
  const missing = missingCalls(level, code);
  const lines = countLines(code);
  const visiblePass = !run.setupError && missing.length === 0 && checks.every((c) => c.hidden || c.bonus || c.pass);
  const hiddenPass = !run.setupError && checks.every((c) => !c.hidden || c.bonus || c.pass);
  let stars = 0;
  if (visiblePass) {
    stars = 1;
    if (hiddenPass) stars = 2;
    if (stars === 2 && lines <= level.par) stars = 3;
  }
  return { checks, visiblePass, hiddenPass, lines, stars, missing };
}

const SNACK_KEYS = ["name", "emoji", "sugar", "fiber", "protein", "fruit", "veggie", "nuts"];

function distance(a: string, b: string) {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

/** Spots misspelled snack properties (snack.suger is just undefined in JS, so explain it). */
export function propertyWarnings(code: string): string[] {
  const clean = stripComments(code);
  const params = new Set<string>();
  for (const m of clean.matchAll(/function\s+\w+\s*\(\s*(\w+)/g)) params.add(m[1]);
  const out: string[] = [];
  params.forEach((param) => {
    for (const m of clean.matchAll(new RegExp(`\\b${param}\\.(\\w+)`, "g"))) {
      const prop = m[1];
      if (SNACK_KEYS.includes(prop)) continue;
      const near = SNACK_KEYS.reduce((best, k) => (distance(prop.toLowerCase(), k) < distance(prop.toLowerCase(), best) ? k : best), "sugar");
      const msg = `${param}.${prop} is undefined — snacks don’t have "${prop}". Check the spelling: did you mean ${near}?`;
      if (!out.includes(msg)) out.push(msg);
    }
  });
  return out;
}

/* ------------------------------------------------------------------ */
/* Snacks + tools                                                       */
/* ------------------------------------------------------------------ */

const snack = (
  name: string,
  emoji: string,
  sugar: number,
  fiber: number,
  protein: number,
  tags: { fruit?: boolean; veggie?: boolean; nuts?: boolean } = {}
): Snack => ({ name, emoji, sugar, fiber, protein, fruit: !!tags.fruit, veggie: !!tags.veggie, nuts: !!tags.nuts });

export const S = {
  muffin: snack("Moon Muffin", "🧁", 18, 1, 3),
  carrots: snack("Comet Carrots", "🥕", 4, 3, 1, { veggie: true }),
  berries: snack("Star Strawberries", "🍓", 7, 2, 1, { fruit: true }),
  donut: snack("Rocket Donut", "🍩", 22, 1, 3),
  toast: snack("Orbit Toast", "🍞", 3, 4, 5),
  cookie: snack("Gravity Cookie", "🍪", 11, 1, 2, { nuts: true }),
  candy: snack("Nebula Candy", "🍬", 30, 0, 0),
  egg: snack("Asteroid Egg", "🥚", 0, 0, 6),
  melon: snack("Meteor Melon", "🍉", 10, 1, 1, { fruit: true }),
  banana: snack("Banana Boosters", "🍌", 12, 3, 1, { fruit: true }),
  apple: snack("Apple Satellites", "🍎", 10, 4, 0, { fruit: true }),
  soda: snack("Fizz Rocket Soda", "🥤", 25, 0, 0),
  pizza: snack("Pizza Planet Slice", "🍕", 4, 2, 10),
  herbs: snack("Herb Crunch", "🌿", 1, 5, 2, { veggie: true }),
  sprouts: snack("Sprout Cups", "🌱", 2, 3, 3, { veggie: true }),
  beans: snack("Space Beans", "🥫", 1, 6, 7, { veggie: true }),
  trail: snack("Trail Mix Jar", "🫙", 9, 4, 6, { nuts: true }),
};

export const T = {
  IF: { label: "if", insert: "if (snack.sugar > 10) {\n  return \"treat\";\n}\n" },
  ELSE: { label: "else", insert: "} else {\n" },
  ELSE_IF: { label: "else if", insert: "} else if (snack.sugar <= 12) {\n" },
  AND: { label: "&&", insert: " && " },
  OR: { label: "||", insert: " || " },
  RETURN: { label: "return", insert: "return \"\";\n" },
  LET: { label: "let", insert: "let points = 0;\n" },
  LOG: { label: "console.log", insert: "console.log(snack.name);\n" },
};

/* ------------------------------------------------------------------ */
/* Free levels 1–5                                                      */
/* ------------------------------------------------------------------ */

export const SNACK_FREE_LEVELS: SnackLevel[] = [
  {
    id: "first-clue",
    title: "The Sugar Clue",
    concept: "if",
    lesson:
      "An if statement asks a yes/no question. The code inside its { } only runs when the answer is yes. Here the question is: does this snack have more than 10 grams of sugar? return hands the answer back.",
    example: 'if (snack.sugar > 10) {\n  return "treat";\n}\nreturn "snack";',
    mission: "Sugary snacks are treats, not launch fuel. Label every snack with more than 10 g of sugar as \"treat\".",
    fn: "label",
    starter: 'function label(snack) {\n  // Clue: more than 10 g of sugar? Return "treat".\n\n  return "snack";\n}\n',
    par: 4,
    hint: 'Add an if above the last line: if (snack.sugar > 10) { return "treat"; }. Careful: 10 g exactly is not more than 10.',
    tools: [T.IF, T.RETURN, T.LOG],
    cases: [
      { snack: S.muffin, expect: "treat" },
      { snack: S.carrots, expect: "snack" },
      { snack: S.berries, expect: "snack" },
      { snack: S.donut, expect: "treat" },
      { snack: S.toast, expect: "snack" },
      { snack: S.cookie, expect: "treat" },
      { snack: S.candy, expect: "treat", hidden: true },
      { snack: S.egg, expect: "snack", hidden: true },
      { snack: S.melon, expect: "snack", hidden: true },
    ],
  },
  {
    id: "fruit-or-not",
    title: "Fruit or Not?",
    concept: "if / else",
    lesson:
      "else is the \"otherwise\" path. When the if question is false, the code in else runs instead. Exactly one of the two paths runs, every time.",
    example: 'if (snack.fruit) {\n  return "fuel";\n} else {\n  return "check";\n}',
    mission: "Fruit is instant rocket fuel. Return \"fuel\" for fruit, and \"check\" for everything else.",
    fn: "pack",
    starter: 'function pack(snack) {\n  if (snack.fruit) {\n    return "fuel";\n  }\n  // Add an else for everything that is not fruit.\n}\n',
    par: 4,
    hint: 'After the if’s closing }, write else { return "check"; }. Carrots are healthy, but they are a veggie, not a fruit!',
    tools: [T.ELSE, T.RETURN, T.LOG],
    cases: [
      { snack: S.berries, expect: "fuel" },
      { snack: S.carrots, expect: "check" },
      { snack: S.banana, expect: "fuel" },
      { snack: S.donut, expect: "check" },
      { snack: S.egg, expect: "check" },
      { snack: S.melon, expect: "fuel" },
      { snack: S.apple, expect: "fuel", hidden: true },
      { snack: S.beans, expect: "check", hidden: true },
      { snack: S.soda, expect: "check", hidden: true },
    ],
  },
  {
    id: "traffic-light",
    title: "Traffic-Light Label",
    concept: "else if",
    lesson:
      "else if adds another question between if and else. JavaScript asks the questions from top to bottom and stops at the first yes, so each snack gets exactly one colour.",
    example: 'if (snack.sugar < 5) {\n  return "green";\n} else if (snack.sugar <= 12) {\n  return "yellow";\n} else {\n  return "red";\n}',
    mission: "Give each snack a sugar light: under 5 g is \"green\", 5 to 12 g is \"yellow\", more than 12 g is \"red\".",
    fn: "light",
    starter: 'function light(snack) {\n  if (snack.sugar < 5) {\n    return "green";\n  } else {\n    return "red";\n  }\n}\n',
    par: 6,
    hint: 'Between the green part and the else, add: } else if (snack.sugar <= 12) { return "yellow";',
    tools: [T.ELSE_IF, T.RETURN, T.LOG],
    cases: [
      { snack: S.carrots, expect: "green" },
      { snack: S.berries, expect: "yellow" },
      { snack: S.muffin, expect: "red" },
      { snack: S.cookie, expect: "yellow" },
      { snack: S.toast, expect: "green" },
      { snack: S.banana, expect: "yellow" },
      { snack: S.donut, expect: "red" },
      { snack: S.melon, expect: "yellow", hidden: true },
      { snack: S.egg, expect: "green", hidden: true },
      { snack: S.soda, expect: "red", hidden: true },
    ],
  },
  {
    id: "power-snack",
    title: "Power Snack",
    concept: "&& (and)",
    lesson:
      "&& means AND: both questions must be true. fiber >= 3 && sugar < 8 is only true when the snack has lots of fiber AND not much sugar.",
    example: 'if (snack.fiber >= 3 && snack.sugar < 8) {\n  return "power";\n}',
    mission: "Power snacks keep the crew going: 3 g of fiber or more AND less than 8 g of sugar. Return \"power\" or \"regular\".",
    fn: "power",
    starter: 'function power(snack) {\n  if (snack.fiber >= 3) {\n    return "power";\n  }\n  return "regular";\n}\n',
    par: 4,
    hint: "Banana Boosters have lots of fiber but 12 g of sugar. Add && snack.sugar < 8 inside the if’s ( ).",
    tools: [T.AND, T.RETURN, T.LOG],
    cases: [
      { snack: S.carrots, expect: "power" },
      { snack: S.banana, expect: "regular" },
      { snack: S.toast, expect: "power" },
      { snack: S.muffin, expect: "regular" },
      { snack: S.apple, expect: "regular" },
      { snack: S.herbs, expect: "power" },
      { snack: S.beans, expect: "power", hidden: true },
      { snack: S.trail, expect: "regular", hidden: true },
      { snack: S.egg, expect: "regular", hidden: true },
    ],
  },
  {
    id: "fresh-finds",
    title: "Fresh Finds",
    concept: "|| (or)",
    lesson:
      "|| means OR: at least one question must be true. snack.fruit || snack.veggie is true for fruit, for veggies, and false only when it is neither.",
    example: 'if (snack.fruit || snack.veggie) {\n  return "fresh";\n}',
    mission: "Fresh food goes in the cold box. Return \"fresh\" for fruit OR veggies, and \"packaged\" for everything else.",
    fn: "fresh",
    starter: 'function fresh(snack) {\n  if (snack.fruit) {\n    return "fresh";\n  }\n  return "packaged";\n}\n',
    par: 4,
    hint: "Comet Carrots are fresh too! Change the question to snack.fruit || snack.veggie.",
    tools: [T.OR, T.RETURN, T.LOG],
    cases: [
      { snack: S.berries, expect: "fresh" },
      { snack: S.carrots, expect: "fresh" },
      { snack: S.donut, expect: "packaged" },
      { snack: S.herbs, expect: "fresh" },
      { snack: S.toast, expect: "packaged" },
      { snack: S.banana, expect: "fresh" },
      { snack: S.sprouts, expect: "fresh", hidden: true },
      { snack: S.soda, expect: "packaged", hidden: true },
      { snack: S.melon, expect: "fresh", hidden: true },
    ],
  },
];
