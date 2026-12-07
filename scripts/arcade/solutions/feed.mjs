// Fact or Fake Feed reference solutions and judgements (test-only: never import from src).
// `code` must win the scanner star within par; `verdicts` come from the answer key check.
export const FEED_SOLUTIONS = {
  "index-detective": `flag(2, "no source");`,
  "loop-the-feed": `for (let i = 0; i < posts.length; i++) {
  if (posts[i].source === "") {
    flag(i, "no source");
  }
}`,
  "shouting-headlines": `for (let i = 0; i < posts.length; i++) {
  const h = posts[i].headline;
  if (h === h.toUpperCase()) {
    flag(i, "shouting");
  }
}`,
  "too-many-bangs": `for (let i = 0; i < posts.length; i++) {
  if (posts[i].headline.includes("!!!")) {
    flag(i, "too many !!!");
  }
}`,
  "count-clues": `let count = 0;
for (let i = 0; i < posts.length; i++) {
  if (posts[i].source === "") {
    count = count + 1;
  }
}
report(count);`,
  "two-clues": `for (let i = 0; i < posts.length; i++) {
  const p = posts[i];
  if (p.source === "") {
    flag(i, "no source");
  } else if (p.headline === p.headline.toUpperCase()) {
    flag(i, "shouting");
  }
}`,
  "old-news": `for (let i = 0; i < posts.length; i++) {
  if (posts[i].year < thisYear) {
    flag(i, "old news");
  }
}`,
  "word-watch": `for (let i = 0; i < posts.length; i++) {
  const h = posts[i].headline.toLowerCase();
  for (let w = 0; w < words.length; w++) {
    if (h.includes(words[w])) {
      flag(i, words[w]);
      break;
    }
  }
}`,
  "off-by-one": `for (let i = 0; i < posts.length; i++) {
  if (posts[i].source === "") {
    flag(i, "no source");
  }
}`,
  "trust-score": `let count = 0;
for (let i = 0; i < posts.length; i++) {
  const p = posts[i];
  let score = 0;
  if (p.source === "") score++;
  if (p.headline === p.headline.toUpperCase()) score++;
  if (p.year < thisYear) score++;
  if (p.headline.includes("!!!")) score++;
  if (score >= 2) {
    flag(i, "check first");
    count++;
  }
}
report(count);`,
};
