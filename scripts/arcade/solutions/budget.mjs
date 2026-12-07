// Budget Quest reference solutions (tests only — never imported by the site).
export const SOLUTIONS = {
  "first-payday": `for (let i = 1; i <= 6; i++) {
  payday();
  save(5);
}`,
  "treat-yourself": `for (let i = 1; i <= 6; i++) {
  payday();
  spend(1, "snack");
  save(4);
}`,
  "chore-bonus": `for (let i = 1; i <= 6; i++) {
  payday();
  if (week() % 2 === 0) {
    earn(4, "chores");
  }
  save(wallet());
}`,
  "needs-first": `for (let i = 1; i <= 6; i++) {
  payday();
  spend(2, "bus");
  save(2);
  if (wallet() >= 3) {
    spend(3, "comic");
  }
}`,
  "how-many-weeks": `while (savings() < 40) {
  payday();
  save(5);
}
report(week());`,
  "price-check": `for (let i = 1; i <= 4; i++) {
  payday();
}
let cheapest = prices[0];
for (let i = 1; i < prices.length; i++) {
  if (prices[i] < cheapest) {
    cheapest = prices[i];
  }
}
spend(cheapest, "headlamp");`,
  "savings-match": `for (let i = 1; i <= 8; i++) {
  payday();
  save(5);
  if (week() % 4 === 0) {
    earn(Math.floor(savings() / 5), "match");
    save(wallet());
  }
}`,
  "overdraft-bug": `for (let i = 1; i <= 6; i++) {
  payday();
  spend(2, "bus");
  save(3);
}`,
  "rainy-day": `for (let i = 1; i <= 8; i++) {
  payday();
  spend(1, "juice");
  save(wallet() - 3);
}`,
  "launch-kit": `for (let i = 1; i <= 10; i++) {
  payday();
  spend(2, "bus");
  spend(1, "snack");
  if (week() % 3 === 0) {
    earn(4, "chores");
  }
  save(wallet());
}`,
};

/** Plausible wrong plans and the stars they should get. */
export const WRONG = [
  { level: "treat-yourself", stars: 1, why: "skips the snack (goal met, rule broken)", code: `for (let i = 1; i <= 6; i++) {\n  payday();\n  save(5);\n}` },
  { level: "chore-bonus", stars: 0, why: "chores every week is not allowed", code: `for (let i = 1; i <= 6; i++) {\n  payday();\n  earn(4, "chores");\n  save(wallet());\n}` },
  { level: "needs-first", stars: 1, why: "saves before paying the bus", code: `for (let i = 1; i <= 6; i++) {\n  payday();\n  save(2);\n  spend(2, "bus");\n  if (wallet() >= 3) {\n    spend(3, "comic");\n  }\n}` },
  { level: "how-many-weeks", stars: 1, why: "reports the wrong number", code: `while (savings() < 40) {\n  payday();\n  save(5);\n}\nreport(10);` },
  { level: "price-check", stars: 1, why: "buys at the first shop", code: `for (let i = 1; i <= 4; i++) {\n  payday();\n}\nspend(prices[0], "headlamp");` },
  { level: "savings-match", stars: 0, why: "match before saving gives too little", code: `for (let i = 1; i <= 8; i++) {\n  payday();\n  if (week() % 4 === 0) {\n    earn(Math.floor(savings() / 5), "match");\n  }\n  save(wallet());\n}` },
  { level: "rainy-day", stars: 1, why: "saves everything, no buffer", code: `for (let i = 1; i <= 8; i++) {\n  payday();\n  spend(1, "juice");\n  save(wallet());\n}` },
  { level: "launch-kit", stars: 0, why: "forgets the chores", code: `for (let i = 1; i <= 10; i++) {\n  payday();\n  spend(2, "bus");\n  spend(1, "snack");\n  save(wallet());\n}` },
  { level: "first-payday", stars: 2, why: "works but writes every week out (over par)", code: Array.from({ length: 6 }, () => "payday();\nsave(5);").join("\n") },
];
