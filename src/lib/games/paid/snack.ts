/**
 * SERVER ONLY: Snack Detective cases 6–10 (paid program).
 * Imported only by src/app/api/arcade/levels/route.ts. Do not import this from
 * any client component, or these levels become readable in the public bundle.
 */
import { S, T, type Snack, type SnackLevel } from "../snack";

const extra = (
  name: string,
  emoji: string,
  sugar: number,
  fiber: number,
  protein: number,
  tags: { fruit?: boolean; veggie?: boolean; nuts?: boolean } = {}
): Snack => ({ name, emoji, sugar, fiber, protein, fruit: !!tags.fruit, veggie: !!tags.veggie, nuts: !!tags.nuts });

const granola = extra("Quasar Granola Bar", "🌾", 9, 5, 6, { nuts: true });
const lentils = extra("Lunar Lentil Cups", "🫙", 2, 7, 9, { veggie: true });
const pancake = extra("Saturn Syrup Pancake", "🥞", 20, 1, 4);
const peanuts = extra("Pulsar Peanut Bites", "🥜", 6, 3, 8, { nuts: true });
const yogurt = extra("Galaxy Yogurt Swirl", "🥛", 13, 0, 7);

export const SNACK_PAID_LEVELS: SnackLevel[] = [
  {
    id: "snack-points",
    title: "Snack Points",
    concept: "Adding up points",
    lesson:
      "A function can return a number. Start a variable at 0, then let several separate if statements each add or take away points. Every if is checked, one after another.",
    example: "let score = 0;\nif (snack.protein >= 5) {\n  score = score + 2;\n}\nreturn score;",
    mission: "Score every snack for the mission log: +2 for 5 g of protein or more, +2 for 3 g of fiber or more, and −1 if sugar is over 10 g.",
    fn: "points",
    starter: "function points(snack) {\n  let score = 0;\n  // +2 if protein is 5 or more\n  // +2 if fiber is 3 or more\n  // -1 if sugar is more than 10\n  return score;\n}\n",
    par: 9,
    hint: "Use three separate ifs (not else if), because a snack can earn all of them. Inside each one: score = score + 2; or score = score - 1;",
    tools: [T.IF, T.LET, T.RETURN, T.LOG],
    cases: [
      { snack: S.toast, expect: 4 },
      { snack: S.muffin, expect: -1 },
      { snack: S.trail, expect: 4 },
      { snack: S.egg, expect: 2 },
      { snack: S.banana, expect: 1 },
      { snack: S.donut, expect: -1 },
      { snack: S.beans, expect: 4, hidden: true },
      { snack: S.pizza, expect: 2, hidden: true },
      { snack: S.soda, expect: -1, hidden: true },
      { snack: granola, expect: 4, hidden: true },
    ],
  },
  {
    id: "helper-function",
    title: "Helper Detective",
    concept: "Helper functions",
    lesson:
      "Big jobs are easier when you split them up. A helper function answers one small question (true or false), and another function uses it like any other command.",
    example: "function isBig(n) {\n  return n > 100;\n}\n\nif (isBig(150)) {\n  // ...\n}",
    mission: "Build a helper isSugary(snack) that returns true for more than 10 g of sugar. Then use it inside label(snack): \"sometimes\" for sugary snacks, \"anytime\" for the rest.",
    fn: "label",
    mustCall: ["isSugary"],
    starter:
      'function isSugary(snack) {\n  // true when sugar is more than 10\n  return false;\n}\n\nfunction label(snack) {\n  // Ask your helper here!\n  return "anytime";\n}\n',
    par: 6,
    hint: 'isSugary can be one line: return snack.sugar > 10; Then in label: if (isSugary(snack)) { return "sometimes"; }',
    tools: [T.IF, T.RETURN, T.LOG],
    cases: [
      { fn: "isSugary", snack: S.muffin, expect: true },
      { fn: "isSugary", snack: S.carrots, expect: false },
      { fn: "isSugary", snack: S.melon, expect: false },
      { snack: S.donut, expect: "sometimes" },
      { snack: S.toast, expect: "anytime" },
      { snack: S.cookie, expect: "sometimes" },
      { snack: S.apple, expect: "anytime" },
      { snack: pancake, expect: "sometimes", hidden: true },
      { snack: lentils, expect: "anytime", hidden: true },
      { fn: "isSugary", snack: yogurt, expect: true, hidden: true },
    ],
  },
  {
    id: "order-matters",
    title: "Order Matters",
    concept: "Debugging else if",
    lesson:
      "JavaScript checks else if questions from top to bottom and stops at the first yes. If a wide question comes first, a narrower one below it can never be reached.",
    example: '// 20 > 5 is already true, so "red" is never reached!\nif (sugar > 5) {\n  return "yellow";\n} else if (sugar > 15) {\n  return "red";\n}',
    mission: "Bug report from the galley: no snack ever gets a \"red\" light! Over 15 g is red, over 5 g is yellow, the rest are green. Find the bug and fix it.",
    fn: "light",
    starter:
      'function light(snack) {\n  if (snack.sugar > 5) {\n    return "yellow";\n  } else if (snack.sugar > 15) {\n    return "red";\n  } else {\n    return "green";\n  }\n}\n',
    par: 6,
    hint: "Ask the biggest question first: check sugar > 15 before sugar > 5.",
    tools: [T.ELSE_IF, T.RETURN, T.LOG],
    cases: [
      { snack: S.muffin, expect: "red" },
      { snack: S.berries, expect: "yellow" },
      { snack: S.carrots, expect: "green" },
      { snack: S.donut, expect: "red" },
      { snack: S.cookie, expect: "yellow" },
      { snack: S.toast, expect: "green" },
      { snack: pancake, expect: "red", hidden: true },
      { snack: yogurt, expect: "yellow", hidden: true },
      { snack: lentils, expect: "green", hidden: true },
    ],
  },
  {
    id: "allergy-alert",
    title: "Allergy Alert",
    concept: "Nested ifs",
    lesson:
      "You can put an if inside another if. The inner question is only asked when the outer one is true. Compare text with ===, like crew === \"Pip\".",
    example: 'if (crew === "Pip") {\n  if (snack.nuts) {\n    return "not for Pip";\n  }\n}',
    mission: "Pip can’t eat nuts. Check every snack before it goes in Pip’s launch bag. Juno can eat anything.",
    fn: "canPack",
    starter:
      'function canPack(snack, crew) {\n  // Only Pip has a nut allergy.\n  if (snack.nuts) {\n    return "not for Pip";\n  }\n  return "pack it";\n}\n',
    par: 5,
    hint: 'Wrap the nuts check inside if (crew === "Pip") { ... } so Juno’s snacks always get "pack it".',
    tools: [T.IF, T.AND, T.RETURN, T.LOG],
    cases: [
      { snack: S.trail, crew: "Pip", expect: "not for Pip" },
      { snack: S.trail, crew: "Juno", expect: "pack it" },
      { snack: S.banana, crew: "Pip", expect: "pack it" },
      { snack: peanuts, crew: "Pip", expect: "not for Pip" },
      { snack: S.cookie, crew: "Juno", expect: "pack it" },
      { snack: S.toast, crew: "Pip", expect: "pack it" },
      { snack: peanuts, crew: "Juno", expect: "pack it", hidden: true },
      { snack: granola, crew: "Pip", expect: "not for Pip", hidden: true },
      { snack: lentils, crew: "Pip", expect: "pack it", hidden: true },
    ],
  },
  {
    id: "crew-menu",
    title: "Crew Menu Report",
    concept: "Combining rules",
    lesson:
      "Real programs mix everything: a variable that collects points, several ifs that change it, and an if / else if / else at the end that turns the number into a label.",
    example: 'if (points >= 4) {\n  return "power pack";\n} else if (points >= 2) {\n  return "good";\n} else {\n  return "treat";\n}',
    mission: "Write the final menu report. Score the snack, then label it: 4 points or more is \"power pack\", 2 or more is \"good\", anything less is \"treat\".",
    fn: "report",
    starter:
      'function report(snack) {\n  let points = 0;\n  if (snack.protein >= 5) {\n    points = points + 2;\n  }\n  if (snack.fiber >= 3) {\n    points = points + 2;\n  }\n  // -2 points if sugar is more than 10\n  // 4 or more: "power pack", 2 or more: "good", else "treat"\n  return "treat";\n}\n',
    par: 13,
    hint: 'Add if (snack.sugar > 10) { points = points - 2; }. Then replace the last return with if / else if / else, checking points >= 4 first.',
    tools: [T.IF, T.ELSE_IF, T.ELSE, T.RETURN, T.LOG],
    cases: [
      { snack: S.toast, expect: "power pack" },
      { snack: S.muffin, expect: "treat" },
      { snack: S.egg, expect: "good" },
      { snack: S.banana, expect: "treat" },
      { snack: S.trail, expect: "power pack" },
      { snack: S.carrots, expect: "good" },
      { snack: yogurt, expect: "treat" },
      { snack: lentils, expect: "power pack", hidden: true },
      { snack: pancake, expect: "treat", hidden: true },
      { snack: granola, expect: "power pack", hidden: true },
      { snack: S.pizza, expect: "good", hidden: true },
    ],
  },
];
