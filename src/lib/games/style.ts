/**
 * Style Station — Builders (Grades 2–3), Semester 2: CSS styling and lists.
 *
 * Kids make a launch-day poster match "the plan" by tapping real CSS rules
 * (part → property → value) and building an HTML list. Nothing they build is
 * ever injected as raw HTML/CSS: rules are data, checked against a whitelist,
 * and the preview is drawn with React elements and inline styles.
 *
 * CSS rules work like a real browser: a rule with an unknown property or a
 * missing value is skipped, and a later rule for the same part and property
 * wins over an earlier one.
 *
 * The free levels (1–5) are here. Levels 6+ live only on the server in
 * src/lib/games/paid/style.ts and are sent by /api/arcade/levels to a browser
 * holding the Builders class-password cookie. Never import the paid file from
 * client code.
 */
import { STYLE_CATALOG } from "./catalog";

export { STYLE_CATALOG };

export type Part = "body" | "h1" | "p" | ".badge" | "ul" | "li";
export type Prop = "color" | "background-color" | "font-size" | "text-align" | "border" | "padding" | "list-style-type";

export const PARTS: Part[] = ["body", "h1", "p", ".badge", "ul", "li"];

/** Every value the game will ever draw, per property (the whitelist). */
export const ALLOWED: Record<Prop, string[]> = {
  color: ["gold", "tomato", "skyblue", "navy", "white", "black", "mediumpurple", "limegreen", "hotpink"],
  "background-color": ["gold", "tomato", "skyblue", "navy", "white", "black", "mediumpurple", "limegreen", "hotpink"],
  "font-size": ["16px", "24px", "32px", "48px"],
  "text-align": ["left", "center", "right"],
  border: ["3px solid gold", "4px dashed gold", "3px solid white", "4px dashed white", "3px solid navy", "4px dotted tomato"],
  padding: ["0", "8px", "16px", "24px"],
  "list-style-type": ["disc", "circle", "square", "none"],
};

export const PROPS = Object.keys(ALLOWED) as Prop[];

/**
 * One CSS declaration, written as `sel { prop: value; }`. `prop` and `value`
 * are plain strings so the bug-fix level can start with broken ones
 * (e.g. "colour", or an empty value).
 */
export interface CssRule {
  sel: string;
  prop: string;
  value: string;
}

export interface ListItem {
  id: string;
  label: string;
  emoji: string;
}

export interface StyleLevel {
  id: string;
  title: string;
  concept: string;
  /** "Learn it" card text. */
  lesson: string;
  /** Example CSS / HTML shown in the Learn it card. */
  example: string;
  mission: string;
  hint: string;
  /** What is on the poster. */
  poster: { emoji: string; title: string; text?: string; badge?: string };
  /** Parts (selectors) the kid can pick. */
  parts: Part[];
  /** Properties the kid can pick. */
  props: Prop[];
  /** Value chips per property (subset of ALLOWED). */
  values: Partial<Record<Prop, string[]>>;
  /** The plan: every rule the finished poster needs. */
  target: CssRule[];
  /** Rules already in the code when the level starts. */
  start: CssRule[];
  /** List items available (only list levels). */
  items?: ListItem[];
  /** The plan's list, as item ids in order. */
  listTarget?: string[];
  /** The list when the level starts. */
  listStart?: string[];
  /** Can the kid add, move and remove list items? */
  listEditable?: boolean;
}

/** Why the browser would skip a rule, or null when it is fine. */
export function ruleProblem(rule: CssRule): "property" | "value" | "selector" | null {
  if (!(PARTS as string[]).includes(rule.sel)) return "selector";
  if (!(PROPS as string[]).includes(rule.prop)) return "property";
  if (!rule.value || !ALLOWED[rule.prop as Prop].includes(rule.value)) return "value";
  return null;
}

export type StyleMap = Partial<Record<Part, Partial<Record<Prop, string>>>>;

/** The styles the browser actually uses: broken rules skipped, last rule wins. */
export function effectiveStyles(rules: CssRule[]): StyleMap {
  const out: StyleMap = {};
  for (const r of rules) {
    if (ruleProblem(r)) continue;
    const part = r.sel as Part;
    out[part] = { ...(out[part] ?? {}), [r.prop as Prop]: r.value };
  }
  return out;
}

/** Index of rules that are skipped (broken) or overridden by a later rule. */
export function ruleStatus(rules: CssRule[]): ("ok" | "broken" | "overridden")[] {
  return rules.map((r, i) => {
    if (ruleProblem(r)) return "broken";
    const later = rules.slice(i + 1).some((o) => !ruleProblem(o) && o.sel === r.sel && o.prop === r.prop);
    return later ? "overridden" : "ok";
  });
}

/** Parts of the poster that look different from the plan. */
export function diffParts(level: StyleLevel, rules: CssRule[], list: string[]): Part[] {
  const mine = effectiveStyles(rules);
  const plan = effectiveStyles(level.target);
  const diffs = new Set<Part>();
  for (const part of PARTS) {
    const a = mine[part] ?? {};
    const b = plan[part] ?? {};
    for (const prop of PROPS) {
      if ((a[prop] ?? "") !== (b[prop] ?? "")) diffs.add(part);
    }
  }
  if (level.listTarget && JSON.stringify(list) !== JSON.stringify(level.listTarget)) {
    diffs.add("ul");
  }
  return PARTS.filter((p) => diffs.has(p));
}

export interface StyleScore {
  match: boolean;
  /** 0 when it does not match yet, else 1–3. */
  stars: number;
  withinChecks: boolean;
  clean: boolean;
  diffs: Part[];
  /** How many rules the browser skipped. */
  skipped: number;
}

export const CHECK_PAR = 3;

/**
 * ★ the poster matches the plan, ★ matched in CHECK_PAR checks or fewer,
 * ★ clean code: every rule is used (no broken or overridden rules).
 */
export function scoreStyle(level: StyleLevel, rules: CssRule[], list: string[], checks: number): StyleScore {
  const diffs = diffParts(level, rules, list);
  const status = ruleStatus(rules);
  const clean = status.every((s) => s === "ok");
  const match = diffs.length === 0;
  const withinChecks = checks <= CHECK_PAR;
  const stars = match ? 1 + (withinChecks ? 1 : 0) + (clean ? 1 : 0) : 0;
  return { match, stars, withinChecks, clean, diffs, skipped: status.filter((s) => s === "broken").length };
}

/** CSS text for one rule, as it appears in the code panel. */
export function ruleText(r: CssRule) {
  return `${r.sel} { ${r.prop}:${r.value ? " " + r.value : ""}; }`;
}

/** Shared list items (supplies and crew). */
export const CREW: ListItem[] = [
  { id: "nova", label: "Nova", emoji: "🧑‍🚀" },
  { id: "ray", label: "Captain Ray", emoji: "🧑‍✈️" },
  { id: "robo", label: "Robo", emoji: "🤖" },
  { id: "comet", label: "Comet", emoji: "🐶" },
  { id: "luna", label: "Luna", emoji: "🐱" },
];

export const SUPPLIES: ListItem[] = [
  { id: "apple", label: "Apple", emoji: "🍎" },
  { id: "carrot", label: "Carrot", emoji: "🥕" },
  { id: "battery", label: "Battery", emoji: "🔋" },
  { id: "cookie", label: "Cookie", emoji: "🍪" },
  { id: "banana", label: "Banana", emoji: "🍌" },
];

const COLORS = ["gold", "tomato", "skyblue", "limegreen", "mediumpurple"];

export const STYLE_FREE_LEVELS: StyleLevel[] = [
  {
    id: "paint-it",
    title: "Paint the Title",
    concept: "color",
    lesson: "CSS changes how a page looks. A rule picks a part, then says what to change. color changes the colour of the words.",
    example: "h1 { color: limegreen; }",
    mission: "Make the title tomato red, like the plan.",
    hint: "Tap h1, then color, then tomato.",
    poster: { emoji: "🚀", title: "Launch Day!", text: "Blast off at ten." },
    parts: ["h1", "p"],
    props: ["color"],
    values: { color: COLORS },
    target: [{ sel: "h1", prop: "color", value: "tomato" }],
    start: [],
  },
  {
    id: "sky-colour",
    title: "Sky Background",
    concept: "background-color",
    lesson: "background-color paints behind the words. Use body to paint the whole poster.",
    example: "body { background-color: gold; }",
    mission: "Paint the whole poster sky blue.",
    hint: "Tap body, then background-color, then skyblue.",
    poster: { emoji: "☀️", title: "Clear Skies", text: "Perfect day to fly." },
    parts: ["body", "h1"],
    props: ["background-color", "color"],
    values: { "background-color": COLORS, color: COLORS },
    target: [{ sel: "body", prop: "background-color", value: "skyblue" }],
    start: [],
  },
  {
    id: "big-words",
    title: "Big Words",
    concept: "font-size",
    lesson: "font-size makes words bigger or smaller. px means pixels, tiny dots on the screen. More px = bigger words.",
    example: "p { font-size: 32px; }",
    mission: "Make the title 48px and the words under it 24px.",
    hint: "Two rules: h1 → font-size → 48px. Then p → font-size → 24px.",
    poster: { emoji: "🌟", title: "Countdown", text: "Ten, nine, eight…" },
    parts: ["h1", "p"],
    props: ["font-size"],
    values: { "font-size": ["16px", "24px", "32px", "48px"] },
    target: [
      { sel: "h1", prop: "font-size", value: "48px" },
      { sel: "p", prop: "font-size", value: "24px" },
    ],
    start: [],
  },
  {
    id: "centre-stage",
    title: "Centre Stage",
    concept: "text-align",
    lesson: "text-align moves words left, center or right. CSS uses the American spelling: center.",
    example: "h1 { text-align: right; }",
    mission: "The title is already red. Put the title and the words in the middle.",
    hint: "Keep the red rule. Add h1 → text-align → center, and p → text-align → center.",
    poster: { emoji: "🛰️", title: "Mission Ready", text: "All crew on board." },
    parts: ["h1", "p"],
    props: ["text-align", "color"],
    values: { "text-align": ["left", "center", "right"], color: COLORS },
    target: [
      { sel: "h1", prop: "color", value: "tomato" },
      { sel: "h1", prop: "text-align", value: "center" },
      { sel: "p", prop: "text-align", value: "center" },
    ],
    start: [{ sel: "h1", prop: "color", value: "tomato" }],
  },
  {
    id: "crew-list",
    title: "Crew List",
    concept: "Lists: <ul> and <li>",
    lesson: "A list is a <ul>. Each thing in it is an <li> (list item). The order you add them is the order they show.",
    example: "<ul>\n  <li>Nova</li>\n  <li>Robo</li>\n</ul>",
    mission: "Build the crew list in the same order as the plan. Then make the names purple.",
    hint: "Tap Nova, then Robo, then Luna. Then li → color → mediumpurple.",
    poster: { emoji: "🧑‍🚀", title: "Our Crew" },
    parts: ["li", "h1"],
    props: ["color"],
    values: { color: COLORS },
    target: [{ sel: "li", prop: "color", value: "mediumpurple" }],
    start: [],
    items: CREW,
    listTarget: ["nova", "robo", "luna"],
    listStart: [],
    listEditable: true,
  },
];
