/**
 * Weather Wardrobe — Builders (Grades 2–3), Semester 2: if-then rules.
 *
 * A day has a weather and a temperature. The learner builds a short list of
 * if-then rules and the page picks what to wear: the FIRST rule that is true
 * wins, an "otherwise" rule is always true. Rules are data, picked from fixed
 * chips, and drawn with React elements, so nothing the learner makes is ever
 * run or injected.
 *
 * Levels 1 to 3 are class 4 (read the weather, pick the advice), levels 4 to 6
 * are class 6 (finish, order and write rules). Core, Level up and Boss in the
 * class packs.
 */

export type Weather = "sunny" | "rainy" | "snowy" | "windy" | "cloudy";
export type AdviceId = "hat" | "umbrella" | "coat" | "tshirt" | "boots" | "windbreaker";

export const WEATHER_INFO: Record<Weather, { label: string; emoji: string }> = {
  sunny: { label: "sunny", emoji: "☀️" },
  rainy: { label: "rainy", emoji: "🌧️" },
  snowy: { label: "snowy", emoji: "❄️" },
  windy: { label: "windy", emoji: "💨" },
  cloudy: { label: "cloudy", emoji: "☁️" },
};

export const ADVICE_INFO: Record<AdviceId, { label: string; emoji: string }> = {
  hat: { label: "Wear a hat", emoji: "👒" },
  umbrella: { label: "Take an umbrella", emoji: "☂️" },
  coat: { label: "Wear a coat", emoji: "🧥" },
  tshirt: { label: "Wear a T-shirt", emoji: "👕" },
  boots: { label: "Wear boots", emoji: "🥾" },
  windbreaker: { label: "Wear a windbreaker", emoji: "🧢" },
};

/** What a rule asks about the day. */
export type Cond = { kind: "weather"; is: Weather } | { kind: "below"; degrees: number } | { kind: "else" };

/** A rule is "if [when] then [show]". A null part is a blank to fill. */
export interface Rule {
  when: Cond | null;
  show: AdviceId | null;
}

export interface Day {
  weather: Weather;
  /** Degrees C (made up practice weather). */
  temp: number;
  /** What the plan says to wear. */
  want: AdviceId;
}

export interface WeatherLevel {
  id: string;
  title: string;
  concept: string;
  tier: "Core" | "Level up" | "Boss";
  lesson: string;
  example: string;
  mission: string;
  hint: string;
  days: Day[];
  /** Conditions the learner can pick. */
  whens: Cond[];
  /** Advice the learner can pick. */
  shows: AdviceId[];
  start: Rule[];
  /** Can the learner add and remove rules? */
  editable: boolean;
  /** Can the learner move rules up and down? */
  movable: boolean;
  /** Most rules allowed. */
  maxRules: number;
}

const W = (is: Weather): Cond => ({ kind: "weather", is });
const B = (degrees: number): Cond => ({ kind: "below", degrees });
const ELSE: Cond = { kind: "else" };

export const condKey = (c: Cond | null) => (!c ? "" : c.kind === "weather" ? `weather:${c.is}` : c.kind === "below" ? `below:${c.degrees}` : "else");
export const condText = (c: Cond | null) => (!c ? "…" : c.kind === "weather" ? `it is ${c.is}` : c.kind === "below" ? `it is below ${c.degrees}°` : "otherwise");
export const condFromKey = (k: string): Cond | null => {
  if (!k) return null;
  if (k === "else") return ELSE;
  const [kind, v] = k.split(":");
  return kind === "weather" ? W(v as Weather) : kind === "below" ? B(Number(v)) : null;
};

/** Is this rule true for the day? A blank rule is never true. */
export function ruleTrue(rule: Rule, day: Day): boolean {
  const c = rule.when;
  if (!c || !rule.show) return false;
  if (c.kind === "else") return true;
  if (c.kind === "weather") return day.weather === c.is;
  return day.temp < c.degrees;
}

/** The index of the first true rule, or -1. */
export const winningRule = (rules: Rule[], day: Day) => rules.findIndex((r) => ruleTrue(r, day));
export const adviceFor = (rules: Rule[], day: Day): AdviceId | null => {
  const i = winningRule(rules, day);
  return i < 0 ? null : rules[i].show;
};

export interface WeatherScore {
  match: boolean;
  stars: number;
  /** Days where the advice is wrong. */
  wrong: number[];
  withinChecks: boolean;
  /** Every rule is the winner on some day, and none is blank. */
  clean: boolean;
}

export const WEATHER_PAR = 3;

export function scoreWeather(level: WeatherLevel, rules: Rule[], checks: number): WeatherScore {
  const wrong = level.days.map((d, i) => (adviceFor(rules, d) === d.want ? -1 : i)).filter((i) => i >= 0);
  const used = new Set(level.days.map((d) => winningRule(rules, d)));
  const clean = rules.every((r, i) => r.when && r.show && used.has(i));
  const match = wrong.length === 0;
  const withinChecks = checks <= WEATHER_PAR;
  return { match, stars: match ? 1 + (withinChecks ? 1 : 0) + (clean ? 1 : 0) : 0, wrong, withinChecks, clean };
}

const SUNNY_DAY: Day = { weather: "sunny", temp: 20, want: "hat" };
const RAINY_DAY: Day = { weather: "rainy", temp: 12, want: "umbrella" };

export const WEATHER_LEVELS: WeatherLevel[] = [
  {
    id: "sunny-or-rainy",
    title: "Sunny or Rainy",
    concept: "if-then",
    tier: "Core",
    lesson: "An if-then rule says: IF something is true, THEN do this. If it is sunny, then wear a hat.",
    example: "if it is sunny → Wear a hat",
    mission: "Make a rule for sunny days and a rule for rainy days so each day gets the right advice.",
    hint: "Add a rule: pick it is sunny, then Wear a hat. Add another for rainy.",
    days: [SUNNY_DAY, RAINY_DAY],
    whens: [W("sunny"), W("rainy")],
    shows: ["hat", "umbrella", "tshirt"],
    start: [],
    editable: true,
    movable: false,
    maxRules: 4,
  },
  {
    id: "three-weathers",
    title: "Three Weathers",
    concept: "More than one rule",
    tier: "Level up",
    lesson: "A rule set can have many rules. The page checks them from the top and uses the first one that is true.",
    example: "if it is sunny → Wear a hat\nif it is rainy → Take an umbrella\nif it is snowy → Wear boots",
    mission: "Write a rule for each of the three weathers.",
    hint: "One rule for sunny, one for rainy and one for snowy.",
    days: [SUNNY_DAY, RAINY_DAY, { weather: "snowy", temp: 0, want: "boots" }],
    whens: [W("sunny"), W("rainy"), W("snowy")],
    shows: ["hat", "umbrella", "boots", "coat"],
    start: [],
    editable: true,
    movable: false,
    maxRules: 5,
  },
  {
    id: "coat-or-tshirt",
    title: "Coat or T-shirt?",
    concept: "A number decides",
    tier: "Boss",
    lesson: "A rule can look at a number. Below 5 degrees is cold, so wear a coat. The word otherwise catches every other day.",
    example: "if it is below 5° → Wear a coat\notherwise → Wear a T-shirt",
    mission: "Cold days (below 5°) need a coat. Every other day needs a T-shirt. Change a day's number and watch the advice change.",
    hint: "Rule 1: if it is below 5°, Wear a coat. Rule 2: otherwise, Wear a T-shirt.",
    days: [
      { weather: "sunny", temp: 9, want: "tshirt" },
      { weather: "sunny", temp: 3, want: "coat" },
      { weather: "cloudy", temp: 14, want: "tshirt" },
      { weather: "cloudy", temp: 4, want: "coat" },
    ],
    whens: [B(5), B(10), B(15), ELSE],
    shows: ["coat", "tshirt", "hat"],
    start: [],
    editable: true,
    movable: true,
    maxRules: 3,
  },
  {
    id: "finish-the-rules",
    title: "Finish the Rules",
    concept: "Fill in the blanks",
    tier: "Core",
    lesson: "Some rules are only half written. Fill each ... with the right weather or advice.",
    example: "if it is sunny → ...",
    mission: "Finish the three rules so each weather gets the right advice.",
    hint: "Tap each ... and pick. Sunny → hat, rainy → umbrella, snowy → boots.",
    days: [SUNNY_DAY, RAINY_DAY, { weather: "snowy", temp: 0, want: "boots" }],
    whens: [W("sunny"), W("rainy"), W("snowy")],
    shows: ["hat", "umbrella", "boots", "coat"],
    start: [
      { when: W("sunny"), show: null },
      { when: null, show: "umbrella" },
      { when: W("snowy"), show: null },
    ],
    editable: false,
    movable: false,
    maxRules: 3,
  },
  {
    id: "order-matters",
    title: "Order Matters",
    concept: "First true rule wins",
    tier: "Level up",
    lesson: "When two rules are both true, the one higher up wins. A rainy day at 3° is rainy AND cold. Which rule should be first?",
    example: "if it is rainy → Take an umbrella\nif it is below 5° → Wear a coat",
    mission: "On a rainy, cold day the plan says: take an umbrella. Move the rules so every day gets the plan's advice.",
    hint: "The rainy rule has to come before the cold rule. Keep otherwise at the bottom.",
    days: [
      { weather: "rainy", temp: 3, want: "umbrella" },
      { weather: "sunny", temp: 2, want: "coat" },
      { weather: "rainy", temp: 12, want: "umbrella" },
      { weather: "sunny", temp: 18, want: "tshirt" },
    ],
    whens: [W("rainy"), B(5), ELSE],
    shows: ["umbrella", "coat", "tshirt"],
    start: [
      { when: B(5), show: "coat" },
      { when: W("rainy"), show: "umbrella" },
      { when: ELSE, show: "tshirt" },
    ],
    editable: false,
    movable: true,
    maxRules: 3,
  },
  {
    id: "new-weather",
    title: "A New Weather",
    concept: "Write a new rule",
    tier: "Boss",
    lesson: "Today a new weather arrives: windy! No rule knows about it yet. Write one, and put it above otherwise so it gets used.",
    example: "if it is windy → Wear a windbreaker",
    mission: "Add a rule for windy days. Keep the other rules, and keep otherwise last.",
    hint: "Add: if it is windy → Wear a windbreaker. Then move it above otherwise.",
    days: [
      SUNNY_DAY,
      RAINY_DAY,
      { weather: "windy", temp: 11, want: "windbreaker" },
      { weather: "cloudy", temp: 16, want: "tshirt" },
    ],
    whens: [W("sunny"), W("rainy"), W("windy"), ELSE],
    shows: ["hat", "umbrella", "windbreaker", "tshirt"],
    start: [
      { when: W("sunny"), show: "hat" },
      { when: W("rainy"), show: "umbrella" },
      { when: ELSE, show: "tshirt" },
    ],
    editable: true,
    movable: true,
    maxRules: 5,
  },
];

export const WEATHER_CATALOG = WEATHER_LEVELS.map(({ id, title, concept }) => ({ id, title, concept }));
