/**
 * Ship It! Arcade — titles-only level catalogs for the newer games.
 *
 * This file is tiny on purpose: the arcade hub imports it for the game cards
 * (level ids, star totals) without pulling in any level content. Each game's
 * own module (focus.ts, snack.ts, feed.ts, budget.ts, style.ts) holds the free
 * levels 1–5; levels 6+ live only on the server in src/lib/games/paid/ and are
 * sent by /api/arcade/levels to a browser holding the class-password cookie.
 *
 * Order here is play order. The first FREE_LEVELS (5) are free.
 */
export interface CatalogEntry {
  id: string;
  title: string;
  concept: string;
  /** A level that is open as soon as the class password is in (no need to finish the one before). */
  open?: boolean;
}

/** Focus Lab — Developers (Grades 4–5), Semester 1: variables, functions, events. */
export const FOCUS_CATALOG: CatalogEntry[] = [
  { id: "screen-check", title: "Screen Check", concept: "Output & strings" },
  { id: "store-it", title: "Store It", concept: "Variables" },
  { id: "button-press", title: "Button Press", concept: "Events & functions" },
  { id: "tap-counter", title: "Tap Counter", concept: "Changing variables" },
  { id: "reset-button", title: "Reset Button", concept: "Two events" },
  { id: "countdown", title: "Countdown Clock", concept: "Timer events" },
  { id: "add-minutes", title: "Minute Adder", concept: "Function parameters" },
  { id: "mode-switch", title: "Focus / Break Switch", concept: "Return values" },
  { id: "gadget-bugs", title: "Gadget Bug Hunt", concept: "Debugging" },
  { id: "habit-tracker", title: "Habit Tracker", concept: "Many variables" },
  { id: "launch-guard", title: "Launch Guard", concept: "Guard with a boolean" },
];

/** Snack Detective — Developers (Grades 4–5), Semester 2: conditionals, functions. */
export const SNACK_CATALOG: CatalogEntry[] = [
  { id: "first-clue", title: "The Sugar Clue", concept: "if" },
  { id: "fruit-or-not", title: "Fruit or Not?", concept: "if / else" },
  { id: "traffic-light", title: "Traffic-Light Label", concept: "else if" },
  { id: "power-snack", title: "Power Snack", concept: "&& (and)" },
  { id: "fresh-finds", title: "Fresh Finds", concept: "|| (or)" },
  { id: "snack-points", title: "Snack Points", concept: "Adding up points" },
  { id: "helper-function", title: "Helper Detective", concept: "Helper functions" },
  { id: "order-matters", title: "Order Matters", concept: "Debugging else if" },
  { id: "allergy-alert", title: "Allergy Alert", concept: "Nested ifs" },
  { id: "crew-menu", title: "Crew Menu Report", concept: "Combining rules" },
  // "Serving Maths" (Developers Semester 2): numbers in, numbers out.
  { id: "per-serving", title: "Per Serving", concept: "Multiply: *", open: true },
  { id: "bracket-trap", title: "Bracket Trap", concept: "Brackets ( )", open: true },
  { id: "typed-input", title: "Typed Input", concept: "Number()", open: true },
  { id: "fair-shares", title: "Fair Shares", concept: "/ and %", open: true },
  { id: "average-score", title: "Average Score", concept: "Mean with brackets", open: true },
  { id: "delivery-time", title: "Delivery Time", concept: "time = distance / speed", open: true },
  { id: "how-far-off", title: "How Far Off?", concept: "Error and average error", open: true },
];

/** Fact or Fake Feed — Developers (Grades 4–5), Semester 3: arrays, loops, media literacy. */
export const FEED_CATALOG: CatalogEntry[] = [
  { id: "index-detective", title: "Post Number 2", concept: "Array indexes" },
  { id: "loop-the-feed", title: "Scan the Feed", concept: "for loops" },
  { id: "shouting-headlines", title: "Shouting Headlines", concept: "String checks" },
  { id: "too-many-bangs", title: "Too Many!!!", concept: "includes()" },
  { id: "count-clues", title: "Clue Counter", concept: "Counting in a loop" },
  { id: "two-clues", title: "Double Check", concept: "|| in a loop" },
  { id: "old-news", title: "Old News", concept: "Comparing numbers" },
  { id: "word-watch", title: "Word Watch", concept: "Nested loops" },
  { id: "off-by-one", title: "Off-by-One Bug", concept: "Debugging" },
  { id: "trust-score", title: "Trust Score", concept: "Scores in a loop" },
];

/** Budget Quest — Developers (Grades 4–5), Semester 4: loops, conditionals, financial literacy. */
export const BUDGET_CATALOG: CatalogEntry[] = [
  { id: "first-payday", title: "First Payday", concept: "for loops" },
  { id: "treat-yourself", title: "Treat Yourself", concept: "Spending in a loop" },
  { id: "chore-bonus", title: "Chore Bonus", concept: "if + every other week" },
  { id: "needs-first", title: "Needs First", concept: "Needs vs wants" },
  { id: "how-many-weeks", title: "How Many Weeks?", concept: "while loops" },
  { id: "price-check", title: "Price Check", concept: "Looping over prices" },
  { id: "savings-match", title: "Savings Match", concept: "Variables & math" },
  { id: "overdraft-bug", title: "Overdraft Bug", concept: "Debugging" },
  { id: "rainy-day", title: "Rainy-Day Fund", concept: "Keeping a buffer" },
  { id: "launch-kit", title: "Launch Kit Goal", concept: "Putting it together" },
];

/** Style Station — Builders (Grades 2–3), Semester 2: CSS styling, lists. */
export const STYLE_CATALOG: CatalogEntry[] = [
  { id: "paint-it", title: "Paint the Title", concept: "color" },
  { id: "sky-colour", title: "Sky Background", concept: "background-color" },
  { id: "big-words", title: "Big Words", concept: "font-size" },
  { id: "centre-stage", title: "Centre Stage", concept: "text-align" },
  { id: "crew-list", title: "Crew List", concept: "Lists: <ul> and <li>" },
  { id: "badge-border", title: "Badge Border", concept: "border" },
  { id: "list-bullets", title: "Bullet Switch", concept: "Styling lists" },
  { id: "room-to-breathe", title: "Room to Breathe", concept: "padding" },
  { id: "style-bugs", title: "Style Bug Fix", concept: "Debugging CSS" },
  { id: "launch-poster", title: "Launch Poster", concept: "Putting it together" },
];
