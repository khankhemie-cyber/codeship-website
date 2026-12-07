/**
 * SERVER ONLY: Budget Quest plans 6–10 (paid program).
 * Imported only by src/app/api/arcade/levels/route.ts. Do not import this from
 * any client component, or these levels become readable in the public bundle.
 */
import { EARN, FOR, IF_WEEK, LOG, PAYDAY, READS, SAVE, SPEND, type BudgetLevel } from "../budget";

export const BUDGET_PAID_LEVELS: BudgetLevel[] = [
  {
    id: "price-check",
    title: "Price Check",
    concept: "Looping over prices",
    lesson:
      "prices is an array: a list of numbers. prices[0] is the first one and prices.length is how many there are. Loop through it and keep the smallest number you have seen so far.",
    example: "let best = prices[0];\nfor (let i = 1; i < prices.length; i++) {\n  if (prices[i] < best) {\n    best = prices[i];\n  }\n}",
    mission: "Four shops on Crater Street sell the same moonwalk headlamp. Collect 4 paydays, then buy it at the lowest price.",
    weeks: 4,
    allowance: 5,
    income: [],
    prices: [12, 9, 15, 10],
    shops: ["Moon Mart", "Orbit Outlet", "Comet Corner", "Rocket Shack"],
    goal: { item: "moonwalk headlamp", emoji: "🔦", buy: "headlamp" },
    rules: [{ kind: "lowestPrice", label: "headlamp", text: "Pay the lowest price for the headlamp" }],
    starter:
      "for (let i = 1; i <= 4; i++) {\n  payday();\n}\nlet cheapest = prices[0];\n// 1. Loop through prices to find a smaller one.\n// 2. Then buy it: spend(cheapest, \"headlamp\");\n",
    par: 7,
    hint: "Loop i from 1 while i < prices.length. If prices[i] < cheapest, set cheapest = prices[i]. Buy after the loop.",
    tools: [PAYDAY, SPEND, FOR, LOG],
  },
  {
    id: "savings-match",
    title: "Savings Match",
    concept: "Variables & math",
    lesson:
      "Math.floor() rounds down to a whole number. If a grown-up gives 1 coin for every 5 you have saved, the match is Math.floor(savings() / 5). Saving first makes the match bigger!",
    example: "let match = Math.floor(savings() / 5);\nearn(match, \"match\");",
    mission: "Every 4th week Grandpa Orbit matches your jar: 1 coin for every 5 saved. Save 52 coins for a solar-system lamp in 8 weeks.",
    weeks: 8,
    allowance: 5,
    income: [{ label: "match", every: 4, divisor: 5 }],
    goal: { item: "solar-system lamp", emoji: "🪐", savings: 52 },
    rules: [{ kind: "earnEvery", label: "match", text: "Collect the match on weeks 4 and 8" }],
    starter: "for (let i = 1; i <= 8; i++) {\n  payday();\n  save(5);\n}\n",
    par: 6,
    hint: 'After save(5), add: if (week() % 4 === 0) { earn(Math.floor(savings() / 5), "match"); save(wallet()); }',
    tools: [PAYDAY, SAVE, EARN, IF_WEEK, READS, FOR],
  },
  {
    id: "overdraft-bug",
    title: "Overdraft Bug",
    concept: "Debugging",
    lesson:
      "An overdraft means trying to pay with money you don’t have yet. Read the error: it tells you the week and how much was in the wallet. Fix the order of the steps and the amounts.",
    example: "payday();        // money comes in first\nspend(2, \"bus\"); // then pay\nsave(3);        // then save what is left",
    mission: "This plan keeps bouncing! Fix it so the bus is paid every week and 18 coins are saved for a satellite kit.",
    weeks: 6,
    allowance: 5,
    income: [],
    goal: { item: "satellite kit", emoji: "🛰️", savings: 18 },
    rules: [{ kind: "spendEachWeek", label: "bus", min: 2, need: true, text: "Bus fare of 2 paid every week" }],
    starter: "for (let i = 1; i <= 6; i++) {\n  spend(2, \"bus\");\n  payday();\n  save(4);\n}\n",
    par: 4,
    hint: "Two bugs: payday() must come first, and after the 2-coin bus only 3 coins are left to save.",
    tools: [PAYDAY, SPEND, SAVE, FOR],
  },
  {
    id: "rainy-day",
    title: "Rainy-Day Fund",
    concept: "Keeping a buffer",
    lesson:
      "A rainy-day fund is a few coins you keep ready for surprises. save(wallet() - 3) saves everything except 3 coins, so your wallet never runs dry.",
    example: "save(wallet() - 3);",
    mission: "Buy a 1-coin juice each week, keep 3 coins in your wallet for surprises, and save the rest. Reach 37 for a meteor-shower camping trip.",
    weeks: 8,
    allowance: 6,
    income: [],
    goal: { item: "camping trip", emoji: "⛺", savings: 37 },
    rules: [
      { kind: "spendEachWeek", label: "juice", min: 1, text: "Buy a juice every week" },
      { kind: "minWallet", amount: 3, text: "Keep at least 3 coins in your wallet at the end of every week" },
    ],
    starter: 'for (let i = 1; i <= 8; i++) {\n  payday();\n  spend(1, "juice");\n}\n',
    par: 4,
    hint: 'After the juice, add save(wallet() - 3); so 3 coins always stay in the wallet.',
    tools: [PAYDAY, SPEND, SAVE, READS, FOR],
  },
  {
    id: "launch-kit",
    title: "Launch Kit Goal",
    concept: "Putting it together",
    lesson:
      "Real budgets mix everything: income, needs, a treat and saving. Plan one week carefully inside the loop, and use an if for things that only happen some weeks.",
    example: 'payday();\nspend(2, "bus");\nif (week() % 3 === 0) {\n  earn(4, "chores");\n}\nsave(wallet());',
    mission: "Save 60 coins for the Launch-Day rocket kit in 10 weeks: pay the bus, enjoy a snack, and do chores every 3rd week.",
    weeks: 10,
    allowance: 8,
    income: [{ label: "chores", amount: 4, every: 3 }],
    goal: { item: "rocket kit", emoji: "🚀", savings: 60 },
    rules: [
      { kind: "spendEachWeek", label: "bus", min: 2, need: true, text: "Bus fare of 2 paid every week" },
      { kind: "spendEachWeek", label: "snack", min: 1, text: "A 1-coin snack every week" },
      { kind: "earnEvery", label: "chores", text: "Chores on every 3rd week (weeks 3, 6, 9)" },
    ],
    starter: "for (let i = 1; i <= 10; i++) {\n  payday();\n  \n}\n",
    par: 7,
    hint: 'Each week: payday(); spend(2, "bus"); spend(1, "snack"); if (week() % 3 === 0) { earn(4, "chores"); } save(wallet());',
    tools: [PAYDAY, SPEND, EARN, SAVE, IF_WEEK, READS, FOR],
  },
];
