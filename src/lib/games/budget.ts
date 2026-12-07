/**
 * Budget Quest — Developers (Grades 4–5), Semester 4: loops, conditionals and
 * financial literacy. Students write a JavaScript plan that runs week by week:
 * payday() brings the allowance, save() moves coins into the savings jar and
 * spend() pays for needs and treats.
 *
 * `simulateBudget` is deliberately self-contained (no imports, no closures over
 * module scope) so it can be stringified into a Web Worker by runInWorker().
 * Level data is plain JSON because levels 6+ arrive from /api/arcade/levels.
 */
import { BUDGET_CATALOG } from "./catalog";
import type { RawError } from "./sandbox";

export { BUDGET_CATALOG };

/** Extra income a level allows: earn(amount, label). */
export interface BudgetIncome {
  label: string;
  /** Exact pay for this job. */
  amount?: number;
  /** Only on weeks that divide by this (every 2nd week…). */
  every?: number;
  /** A savings match: 1 coin for every `divisor` coins in the jar. */
  divisor?: number;
}

export type BudgetRule =
  | { kind: "saveEachWeek"; min: number; text: string }
  | { kind: "spendEachWeek"; label: string; min: number; need?: boolean; text: string }
  | { kind: "spendTimes"; label: string; min: number; text: string }
  | { kind: "needFirst"; label: string; text: string }
  | { kind: "earnEvery"; label: string; text: string }
  | { kind: "minWallet"; amount: number; text: string }
  | { kind: "report"; text: string }
  | { kind: "lowestPrice"; label: string; text: string };

export interface BudgetLevel {
  id: string;
  title: string;
  concept: string;
  lesson: string;
  example: string;
  mission: string;
  /** Weeks until launch day: payday() past this stops the plan. */
  weeks: number;
  allowance: number;
  income: BudgetIncome[];
  /** Shop prices for the same item (Price Check). */
  prices?: number[];
  shops?: string[];
  goal: { item: string; emoji: string; savings?: number; buy?: string };
  rules: BudgetRule[];
  starter: string;
  par: number;
  hint: string;
  tools: { label: string; insert: string }[];
}

export interface BudgetEvent {
  kind: "allowance" | "earn" | "save" | "spend";
  amount: number;
  label: string;
}

export interface BudgetWeek {
  week: number;
  events: BudgetEvent[];
  walletEnd: number;
  savingsEnd: number;
}

export interface BudgetResult {
  weeks: BudgetWeek[];
  wallet: number;
  savings: number;
  weeksUsed: number;
  reported: number | null;
  logs: string[];
  error: RawError | null;
}

export interface BudgetPayload {
  code: string;
  weeks: number;
  allowance: number;
  income: BudgetIncome[];
  prices: number[];
  buy: string;
}

export function payloadFor(level: BudgetLevel, code: string): BudgetPayload {
  return {
    code,
    weeks: level.weeks,
    allowance: level.allowance,
    income: level.income,
    prices: level.prices ?? [],
    buy: level.goal.buy ?? "",
  };
}

/** Runs a plan. Self-contained: stringified into the worker. `code` is already loop-guarded. */
export function simulateBudget(p: BudgetPayload): BudgetResult {
  let wallet = 0;
  let jar = 0;
  let week = 0;
  let reported: number | null = null;
  const rows: { week: number; events: { kind: "allowance" | "earn" | "save" | "spend"; amount: number; label: string }[]; walletEnd: number; savingsEnd: number }[] = [];
  const logs: string[] = [];
  let loops = 0;
  const stop = (kind: string, detail: string) => {
    throw { __stop: kind, detail: detail };
  };
  const __loop = () => {
    loops++;
    if (loops > 20000) throw { __stop: "loop" };
  };
  const row = () => rows[rows.length - 1];
  const record = (kind: "allowance" | "earn" | "save" | "spend", amount: number, label: string) => {
    const r = row();
    r.events.push({ kind: kind, amount: amount, label: label });
    r.walletEnd = wallet;
    r.savingsEnd = jar;
  };
  const amountOk = (verb: string, amount: unknown, allowZero: boolean) => {
    if (typeof amount !== "number" || !isFinite(amount) || Math.floor(amount) !== amount || amount < 0 || (!allowZero && amount === 0)) {
      stop("amount", `${verb}(${String(amount)}): coins must be a whole number${allowZero ? " (0 or more)" : " bigger than 0"}.`);
    }
    return amount as number;
  };
  const needPayday = (verb: string) => {
    if (week === 0)
      stop("early", `You called ${verb}() before the first payday(), so your wallet is empty. Start each week with payday();`);
  };
  const coins = (n: number) => `${n} coin${n === 1 ? "" : "s"}`;

  const api = {
    payday() {
      if (week >= p.weeks)
        stop(
          "late",
          `Launch day comes after week ${p.weeks}, but your plan tried to start week ${week + 1}. Check your loop’s stop number!`,
        );
      week++;
      rows.push({ week: week, events: [], walletEnd: wallet, savingsEnd: jar });
      wallet += p.allowance;
      record("allowance", p.allowance, "allowance");
    },
    earn(amount: unknown, label: unknown) {
      needPayday("earn");
      const name = String(label);
      const job = p.income.filter((j) => j.label === name)[0];
      if (!job) {
        if (!p.income.length) stop("job", "There are no extra jobs in this plan. Your money comes from payday().");
        stop("job", `There’s no "${name}" job here. You can earn: ${p.income.map((j) => `"${j.label}"`).join(", ")}.`);
      }
      const n = amountOk("earn", amount, false);
      if (job.every && week % job.every !== 0)
        stop("job", `Week ${week}: "${name}" only happens every ${job.every === 2 ? "2nd" : job.every === 3 ? "3rd" : job.every + "th"} week (weeks ${job.every}, ${job.every * 2}…).`);
      if (row().events.some((e) => e.kind === "earn" && e.label === name))
        stop("job", `Week ${week}: you already earned "${name}" this week. Once a week is the deal!`);
      if (job.amount !== undefined && n !== job.amount) stop("job", `Week ${week}: "${name}" pays exactly ${coins(job.amount)}, not ${n}.`);
      if (job.divisor) {
        const due = Math.floor(jar / job.divisor);
        if (n !== due)
          stop("job", `Week ${week}: the match is 1 coin for every ${job.divisor} in your jar. With ${coins(jar)} saved, that’s ${coins(due)}, not ${n}.`);
        if (n === 0) return;
      }
      wallet += n;
      record("earn", n, name);
    },
    save(amount: unknown) {
      needPayday("save");
      const n = amountOk("save", amount, true);
      if (n > wallet)
        stop("overdraw", `Week ${week}: you tried to save ${n}, but your wallet only has ${coins(wallet)}. Bugs are clues — check the order and the amounts!`);
      if (n === 0) return;
      wallet -= n;
      jar += n;
      record("save", n, "saved");
    },
    spend(amount: unknown, label: unknown) {
      needPayday("spend");
      const n = amountOk("spend", amount, false);
      const name = label === undefined ? "stuff" : String(label);
      if (n > wallet)
        stop("overdraw", `Week ${week}: you tried to spend ${n} on ${name}, but your wallet only has ${coins(wallet)}. Bugs are clues — check the order!`);
      if (p.buy && name === p.buy && p.prices.indexOf(n) < 0)
        stop("price", `No shop sells the ${name} for ${coins(n)}. The prices are: ${p.prices.join(", ")}.`);
      wallet -= n;
      record("spend", n, name);
    },
    wallet() {
      return wallet;
    },
    savings() {
      return jar;
    },
    week() {
      return week;
    },
    report(value: unknown) {
      reported = typeof value === "number" ? value : Number(value);
      logs.push(`📋 You reported: ${String(value)}`);
    },
    log(value: unknown) {
      if (logs.length < 60) logs.push(`💬 ${String(value).slice(0, 80)}`);
    },
  };

  let error: { stop?: string; name?: string; message: string } | null = null;
  try {
    const names = Object.keys(api);
    const fn = new Function(
      ...names,
      "prices",
      "__loop",
      "self",
      "postMessage",
      "fetch",
      "importScripts",
      "globalThis",
      "XMLHttpRequest",
      "WebSocket",
      '"use strict";\n' + p.code,
    );
    fn(...names.map((n) => (api as Record<string, unknown>)[n]), p.prices.slice(), __loop);
  } catch (e) {
    const err = e as { __stop?: string; detail?: string; message?: string; name?: string };
    if (err && typeof err === "object" && err.__stop) error = { stop: err.__stop, message: String(err.detail ?? "") };
    else error = { name: err && err.name ? String(err.name) : "Error", message: String((err && err.message) || e) };
  }
  return { weeks: rows, wallet: wallet, savings: jar, weeksUsed: week, reported: reported, logs: logs, error: error };
}

export interface BudgetScore {
  stars: number;
  goalMet: boolean;
  rules: { text: string; ok: boolean }[];
  rulesOk: boolean;
  linesOk: boolean;
}

function spentIn(w: BudgetWeek, label: string) {
  return w.events.filter((e) => e.kind === "spend" && e.label === label).reduce((s, e) => s + e.amount, 0);
}

export function checkRule(level: BudgetLevel, rule: BudgetRule, r: BudgetResult): boolean {
  const weeks = r.weeks;
  if (!weeks.length) return false;
  switch (rule.kind) {
    case "saveEachWeek":
      return weeks.every((w) => w.events.filter((e) => e.kind === "save").reduce((s, e) => s + e.amount, 0) >= rule.min);
    case "spendEachWeek":
      return weeks.every((w) => spentIn(w, rule.label) >= rule.min);
    case "spendTimes":
      return weeks.filter((w) => spentIn(w, rule.label) > 0).length >= rule.min;
    case "needFirst":
      return weeks.every((w) => {
        const first = w.events.find((e) => e.kind === "save" || e.kind === "spend");
        return !!first && first.kind === "spend" && first.label === rule.label;
      });
    case "earnEvery": {
      const job = level.income.find((j) => j.label === rule.label);
      const every = job?.every ?? 1;
      return weeks
        .filter((w) => w.week % every === 0)
        .every((w) => w.events.some((e) => e.kind === "earn" && e.label === rule.label) || (job?.divisor ? w.savingsEnd < job.divisor : false));
    }
    case "minWallet":
      return weeks.every((w) => w.walletEnd >= rule.amount);
    case "report":
      return r.reported !== null && r.reported === r.weeksUsed;
    case "lowestPrice": {
      const low = Math.min(...(level.prices ?? [0]));
      return weeks.some((w) => w.events.some((e) => e.kind === "spend" && e.label === rule.label && e.amount === low));
    }
  }
  return false;
}

export function goalMet(level: BudgetLevel, r: BudgetResult) {
  if (r.error) return false;
  let ok = true;
  if (level.goal.savings !== undefined) ok = ok && r.savings >= level.goal.savings;
  if (level.goal.buy) ok = ok && r.weeks.some((w) => w.events.some((e) => e.kind === "spend" && e.label === level.goal.buy));
  return ok;
}

export function scoreBudget(level: BudgetLevel, r: BudgetResult, lines: number): BudgetScore {
  const met = goalMet(level, r);
  const rules = level.rules.map((rule) => ({ text: rule.text, ok: !r.error && checkRule(level, rule, r) }));
  const rulesOk = rules.every((x) => x.ok);
  const linesOk = lines <= level.par;
  let stars = 0;
  if (met) {
    stars = 1;
    if (rulesOk) stars = 2;
    if (rulesOk && linesOk) stars = 3;
  }
  return { stars, goalMet: met, rules, rulesOk, linesOk };
}

/* ------------------------------------------------------------------ */
/* Insert buttons                                                       */
/* ------------------------------------------------------------------ */

export const PAYDAY = { label: "payday();", insert: "payday();\n" };
export const SAVE = { label: "save(5);", insert: "save(5);\n" };
export const SPEND = { label: "spend(1, …);", insert: 'spend(1, "snack");\n' };
export const EARN = { label: "earn(4, …);", insert: 'earn(4, "chores");\n' };
export const FOR = { label: "for loop", insert: "for (let i = 1; i <= 6; i++) {\n  payday();\n}\n" };
export const WHILE = { label: "while", insert: "while (savings() < 40) {\n  payday();\n}\n" };
export const IF_WEEK = { label: "if week", insert: "if (week() % 2 === 0) {\n  \n}\n" };
export const IF_WALLET = { label: "if wallet", insert: "if (wallet() >= 3) {\n  \n}\n" };
export const READS = { label: "wallet()", insert: "wallet()" };
export const REPORT = { label: "report()", insert: "report(week());\n" };
export const LOG = { label: "log()", insert: "log(wallet());\n" };

/**
 * The free plans (1–5). They ship with the page so anyone can play them.
 * Plans 6+ are part of the paid program: their data lives only on the server
 * (src/lib/games/paid/budget.ts) and is sent by /api/arcade/levels to a browser
 * that holds the class-password cookie. Never import the paid file from client
 * code, or the paid levels end up in the public JavaScript.
 */
export const BUDGET_FREE_LEVELS: BudgetLevel[] = [
  {
    id: "first-payday",
    title: "First Payday",
    concept: "for loops",
    lesson:
      "Every week you get an allowance on payday. A for loop repeats the same plan for each week, so you write it once instead of six times.",
    example: "for (let i = 1; i <= 3; i++) {\n  payday();\n  save(2);\n}",
    mission: "Save 30 coins for a star-gazing telescope in 6 weeks.",
    weeks: 6,
    allowance: 5,
    income: [],
    goal: { item: "telescope", emoji: "🔭", savings: 30 },
    rules: [{ kind: "saveEachWeek", min: 5, text: "Save 5 coins every single week" }],
    starter: "// One week of the plan. Make it repeat for 6 weeks!\npayday();\nsave(5);\n",
    par: 3,
    hint: "Put payday(); and save(5); inside a for loop that counts from 1 to 6.",
    tools: [PAYDAY, SAVE, FOR],
  },
  {
    id: "treat-yourself",
    title: "Treat Yourself",
    concept: "Spending in a loop",
    lesson:
      "A good budget has room for fun too. Each week, spend a little on a treat and save the rest. The order inside the loop is the order things happen each week.",
    example: 'payday();\nspend(1, "snack");\nsave(4);',
    mission: "Buy a 1-coin snack every week and still save 24 coins for a glow-in-the-dark star map.",
    weeks: 6,
    allowance: 5,
    income: [],
    goal: { item: "star map", emoji: "🌟", savings: 24 },
    rules: [{ kind: "spendEachWeek", label: "snack", min: 1, text: "Enjoy a snack every week (spend 1 on \"snack\")" }],
    starter: "for (let i = 1; i <= 6; i++) {\n  payday();\n  \n}\n",
    par: 4,
    hint: 'Inside the loop: payday(); then spend(1, "snack"); then save what is left (5 − 1 = 4).',
    tools: [PAYDAY, SPEND, SAVE, FOR],
  },
  {
    id: "chore-bonus",
    title: "Chore Bonus",
    concept: "if + every other week",
    lesson:
      "week() tells you which week it is. The % sign gives the remainder after dividing, so week() % 2 === 0 is true on weeks 2, 4, 6. Use an if to do something only on those weeks.",
    example: 'if (week() % 2 === 0) {\n  earn(4, "chores");\n}',
    mission: "Your allowance is only 4. Do chores every 2nd week to save 36 coins for a model rocket.",
    weeks: 6,
    allowance: 4,
    income: [{ label: "chores", amount: 4, every: 2 }],
    goal: { item: "model rocket", emoji: "🚀", savings: 36 },
    rules: [{ kind: "earnEvery", label: "chores", text: "Do chores on every 2nd week (weeks 2, 4, 6)" }],
    starter: "for (let i = 1; i <= 6; i++) {\n  payday();\n  save(wallet());\n}\n",
    par: 5,
    hint: 'After payday(), add: if (week() % 2 === 0) { earn(4, "chores"); } — then save(wallet()) saves everything.',
    tools: [PAYDAY, EARN, SAVE, IF_WEEK, READS, FOR],
  },
  {
    id: "needs-first",
    title: "Needs First",
    concept: "Needs vs wants",
    lesson:
      "A need is something you must pay for, like the bus to school. A want is nice to have, like a comic. Pay needs first, save next, and buy wants only if there is enough left.",
    example: 'spend(2, "bus");\nif (wallet() >= 3) {\n  spend(3, "comic");\n}',
    mission: "Pay the 2-coin bus every week first, save 2, and buy a 3-coin comic whenever you can afford it. Save 12 for headphones.",
    weeks: 6,
    allowance: 6,
    income: [],
    goal: { item: "headphones", emoji: "🎧", savings: 12 },
    rules: [
      { kind: "needFirst", label: "bus", text: "Pay the bus first, every week (a need)" },
      { kind: "spendEachWeek", label: "bus", min: 2, need: true, text: "Bus fare of 2 paid every week" },
      { kind: "spendTimes", label: "comic", min: 2, text: "Buy a comic at least twice (a want)" },
    ],
    starter: 'for (let i = 1; i <= 6; i++) {\n  payday();\n  spend(2, "bus");\n  // Save 2, then buy a comic if you can afford it\n}\n',
    par: 6,
    hint: 'Order: payday(); spend(2, "bus"); save(2); then if (wallet() >= 3) { spend(3, "comic"); }',
    tools: [PAYDAY, SPEND, SAVE, IF_WALLET, FOR],
  },
  {
    id: "how-many-weeks",
    title: "How Many Weeks?",
    concept: "while loops",
    lesson:
      "A while loop keeps going as long as its question is true. You don’t need to know how many weeks it takes: loop while savings() < 40, then report(week()) to find out.",
    example: "while (savings() < 10) {\n  payday();\n  save(5);\n}\nreport(week());",
    mission: "Save 5 coins a week until you have 40 for a space-camp day, then report how many weeks it took.",
    weeks: 12,
    allowance: 5,
    income: [],
    goal: { item: "space-camp day", emoji: "🧑‍🚀", savings: 40 },
    rules: [{ kind: "report", text: "Report the number of weeks it took: report(week())" }],
    starter: "while (savings() < 40) {\n  payday();\n  \n}\n",
    par: 4,
    hint: "Inside the while: payday(); save(5);. After the loop’s closing }, add report(week());",
    tools: [PAYDAY, SAVE, WHILE, REPORT],
  },
];
