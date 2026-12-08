/**
 * SERVER ONLY: Fact or Fake Feed levels 6–10 (paid program).
 * Imported only by src/app/api/arcade/levels/route.ts. Do not import this from
 * any client component, or these levels become readable in the public bundle.
 * Every post here is fictional.
 */
import { FLAG, FOR, IF_NO_SOURCE, LET_COUNT, REPORT, UPPER, INCLUDES, type FeedLevel } from "../feed";

export const FEED_PAID_LEVELS: FeedLevel[] = [
  {
    id: "two-clues",
    title: "Double Check",
    concept: "|| in a loop",
    lesson:
      "One loop can look for more than one clue. Use if … else if: the first true check wins, so a post with both clues is flagged only once. Give each clue its own reason so readers know why.",
    example: 'if (p.source === "") {\n  flag(i, "no source");\n} else if (p.headline === p.headline.toUpperCase()) {\n  flag(i, "shouting");\n}',
    mission: "In one loop, flag posts with no source OR a shouting headline. Use a different reason for each clue, and flag each post only once.",
    hint: 'Store the post: const p = posts[i];. Then if (p.source === "") flag(i, "no source"); else if (p.headline === p.headline.toUpperCase()) flag(i, "shouting");',
    starter: "for (let i = 0; i < posts.length; i++) {\n  const p = posts[i];\n  \n}\n",
    par: 6,
    tools: [FOR, { label: "if / else if", insert: 'if (p.source === "") {\n  \n} else if () {\n  \n}\n' }, FLAG, UPPER],
    posts: [
      { headline: "Crew finishes a 100-day sleep study", source: "Station Science Desk", author: "@dr_vega", year: 2026, shares: 610, verdict: "trust", why: "A calm headline from the team that did the study." },
      { headline: "Hidden tunnel found behind the gym", source: "", author: "@explorer_eli", year: 2026, shares: 5400, verdict: "check", why: "No source for a surprising claim. Ask the station crew before sharing." },
      { headline: "Air filters swapped ahead of schedule", source: "Station Engineering", author: "@eng_ezra", year: 2026, shares: 85, verdict: "trust", why: "The engineers reporting their own work." },
      { headline: "SPACE PENGUINS SPOTTED NEAR AIRLOCK", source: "Weird Orbit Blog", author: "@odd_otto", year: 2026, shares: 15000, verdict: "check", why: "Shouting, and a blog that posts weird stories for clicks. Penguins can’t live in space!" },
      { headline: "Kids’ coding club launches a weather app", source: "Lunar Ledger", author: "@club_cora", year: 2026, shares: 720, verdict: "trust", why: "A named source and something you can go and try." },
      { headline: "GRAVITY SWITCHED OFF FOR A WHOLE DAY", source: "", author: "@floaty_fin", year: 2026, shares: 11000, verdict: "check", why: "Two clues at once: shouting AND no source. Definitely check first." },
      { headline: "Moon map updated with three new craters", source: "Orbit Daily", author: "@map_maya", year: 2026, shares: 330, verdict: "trust", why: "Ordinary science news from a named source." },
    ],
    flags: [1, 3, 5],
    tomorrow: {
      posts: [
        { headline: "ROBOT CHEF QUITS IN STYLE", source: "Kitchen Gossip", author: "@chef_cosmo", year: 2026, shares: 4200 },
        { headline: "Docking schedule posted for June", source: "Orbit Daily", author: "@dock_dee", year: 2026, shares: 50 },
        { headline: "Lost cat found asleep in the cargo bay", source: "", author: "@cat_fan_kai", year: 2026, shares: 900 },
        { headline: "Clean-up day this Saturday", source: "Lunar Ledger", author: "@tidy_tia", year: 2026, shares: 75 },
      ],
      flags: [0, 2],
    },
  },
  {
    id: "old-news",
    title: "Old News",
    concept: "Comparing numbers",
    lesson:
      "Old stories get shared again as if they just happened, and that can worry people for no reason. Every post has a year (a number). Compare numbers with <, >, <= and >=. You are given thisYear, so posts[i].year < thisYear means the post is old.",
    example: 'if (posts[i].year < thisYear) {\n  flag(i, "old news");\n}',
    mission: "It’s 2026 on the station. Flag every post from an earlier year, so nobody shares old news as if it’s new.",
    hint: 'In a loop: if (posts[i].year < thisYear) flag(i, "old news");',
    starter: "// thisYear is already set for you.\nconsole.log(thisYear);\n",
    par: 3,
    tools: [FOR, { label: "if old", insert: "if (posts[i].year < thisYear) {\n  \n}\n" }, FLAG],
    extra: { thisYear: 2026 },
    posts: [
      { headline: "Station power outage tonight, stay in your pods", source: "Orbit Daily", author: "@ops_olu", year: 2023, shares: 6200, verdict: "check", why: "This was real… in 2023. Shared today, it would scare people for nothing. Always check the date." },
      { headline: "Spring science fair winners announced", source: "Lunar Ledger", author: "@ms_orbit", year: 2026, shares: 380, verdict: "trust", why: "This year’s news from a named source." },
      { headline: "Water shortage: save every drop!", source: "Station Engineering", author: "@eng_ezra", year: 2024, shares: 4100, verdict: "check", why: "True in 2024, but that problem was fixed. Old news can still look urgent." },
      { headline: "New exercise bikes arrive in the gym", source: "Orbit Daily", author: "@fit_fern", year: 2026, shares: 140, verdict: "trust", why: "Fresh, ordinary news from a named source." },
      { headline: "Asteroid will pass safely next week", source: "Space Weather Office", author: "@wx_wren", year: 2026, shares: 2300, verdict: "trust", why: "Up to date, from the right experts, and it says ‘safely’ without shouting." },
      { headline: "All launches cancelled until further notice", source: "Comet Courier", author: "@launch_lee", year: 2021, shares: 3600, verdict: "check", why: "From 2021! Launches started again long ago. Check the date before you panic." },
    ],
    flags: [0, 2, 5],
    tomorrow: {
      posts: [
        { headline: "Dome repaint begins today", source: "Orbit Daily", author: "@tidy_tia", year: 2026, shares: 40 },
        { headline: "Oxygen garden closed for repairs", source: "Lunar Ledger", author: "@greenhouse_gia", year: 2025, shares: 700 },
        { headline: "Chess club meets on Thursdays", source: "Station Noticeboard", author: "@club_cora", year: 2026, shares: 25 },
        { headline: "Solar flare warning for all crews", source: "Space Weather Office", author: "@wx_wren", year: 2026, shares: 1900 },
        { headline: "Cafeteria runs out of pancakes", source: "Comet Courier", author: "@chef_cosmo", year: 2019, shares: 2600 },
      ],
      flags: [1, 4],
    },
  },
  {
    id: "word-watch",
    title: "Word Watch",
    concept: "Nested loops",
    lesson:
      "A loop inside a loop is a nested loop. The outer loop visits each post; the inner loop checks each clue word in the words array. Make the headline lowercase first so \"Shocking\" and \"shocking\" both match. When you find a word, flag the post and break out of the inner loop, so a post with two clue words is flagged only once.",
    example: 'for (let w = 0; w < words.length; w++) {\n  if (h.includes(words[w])) {\n    flag(i, words[w]);\n    break;\n  }\n}',
    mission: "Flag every post whose headline uses a clue word from the words list. A post with two clue words still gets just one flag.",
    hint: "Outer loop over posts: const h = posts[i].headline.toLowerCase();. Inner loop over words: if (h.includes(words[w])) { flag(i, words[w]); break; }",
    starter: 'console.log(words);\nfor (let i = 0; i < posts.length; i++) {\n  const h = posts[i].headline.toLowerCase();\n  // loop over words here\n}\n',
    par: 6,
    tools: [{ label: "inner loop", insert: "for (let w = 0; w < words.length; w++) {\n  \n}\n" }, { label: "if word", insert: "if (h.includes(words[w])) {\n  \n}\n" }, FLAG, { label: "break;", insert: "break;\n" }],
    extra: { words: ["miracle", "shocking", "secret"] },
    posts: [
      { headline: "Miracle space gel heals any scrape instantly", source: "Gel Shop", author: "@gel_guru", year: 2026, shares: 3800, verdict: "check", why: "‘Miracle’ and ‘any … instantly’ is a big promise from a shop that wants to sell it." },
      { headline: "Shocking secret the cafeteria doesn’t want you to know", source: "", author: "@rumour_rex", year: 2026, shares: 9900, verdict: "check", why: "Two clue words, no source, and it tries to make you curious and suspicious. Classic clickbait." },
      { headline: "New star map shows 12 bright neighbours", source: "Station Science Desk", author: "@dr_vega", year: 2026, shares: 560, verdict: "trust", why: "Calm words, a science source, clear details." },
      { headline: "The secret to better sleep: dim the lights at night", source: "Station Health Team", author: "@nurse_nia", year: 2026, shares: 820, verdict: "trust", why: "Your code flagged ‘secret’, but this is normal advice from the health team. Clue words are hints, not proof. People decide!" },
      { headline: "Crew lunch menu for next week", source: "Orbit Daily", author: "@chef_cosmo", year: 2026, shares: 90, verdict: "trust", why: "Nothing surprising, and a named source." },
      { headline: "SHOCKING: robot dog learns to sit", source: "", author: "@wow_wes", year: 2026, shares: 4700, verdict: "check", why: "A shouty clue word for a tiny story, and no source. Find the real story first." },
      { headline: "Repair team fixes a cracked window seal", source: "Station Engineering", author: "@eng_ezra", year: 2026, shares: 210, verdict: "trust", why: "The engineers reporting their own repair." },
    ],
    flags: [0, 1, 3, 5],
    tomorrow: {
      posts: [
        { headline: "Weekend movie night in the dome", source: "Lunar Ledger", author: "@ms_orbit", year: 2026, shares: 120 },
        { headline: "Secret recipe for moon muffins revealed", source: "Baking Orbit", author: "@chef_cosmo", year: 2026, shares: 1400 },
        { headline: "A miracle shocking discovery in Lab 5", source: "", author: "@odd_otto", year: 2026, shares: 6100 },
        { headline: "Hull safety check finished", source: "Station Engineering", author: "@eng_ezra", year: 2026, shares: 60 },
      ],
      flags: [1, 2],
    },
  },
  {
    id: "off-by-one",
    title: "Off-by-One Bug",
    concept: "Debugging",
    lesson:
      "An off-by-one bug is when a loop starts or stops one step too early or too late. Indexes go from 0 to posts.length - 1. So a loop should start at i = 0 and keep going while i < posts.length (less than, not less than or equal).",
    example: "// 5 posts have indexes 0, 1, 2, 3, 4\nfor (let i = 0; i < posts.length; i++) {\n  console.log(i);\n}",
    mission: "A teammate’s no-source scanner crashes and skips the first post. Find the two off-by-one bugs and fix them.",
    hint: "Look at the first line. Where should i start? Should the loop run while i <= posts.length, or while i < posts.length?",
    starter: 'for (let i = 1; i <= posts.length; i++) {\n  if (posts[i].source === "") {\n    flag(i, "no source");\n  }\n}\n',
    par: 3,
    tools: [{ label: "console.log(i)", insert: "console.log(i);\n" }, IF_NO_SOURCE, FLAG],
    posts: [
      { headline: "Free alien pets for the first 10 kids", source: "", author: "@promo_pix", year: 2026, shares: 8700, verdict: "check", why: "No source and too good to be true. This was the post the buggy loop skipped!" },
      { headline: "Lab gets a new 3D printer for students", source: "Lunar Ledger", author: "@club_cora", year: 2026, shares: 300, verdict: "trust", why: "Ordinary news from a named source." },
      { headline: "Solar sail test goes well", source: "Station Science Desk", author: "@dr_vega", year: 2026, shares: 450, verdict: "trust", why: "The science team reporting on its own test." },
      { headline: "Teachers cancel all homework this year", source: "", author: "@rumour_rex", year: 2026, shares: 13000, verdict: "check", why: "Something lots of kids WANT to be true spreads fast. No source, so check with your teacher!" },
      { headline: "Garden club needs volunteers", source: "Station Noticeboard", author: "@greenhouse_gia", year: 2026, shares: 35, verdict: "trust", why: "A small notice. Nobody gains by making this up." },
      { headline: "Dome lights dim at 10 pm for star-gazing", source: "Orbit Daily", author: "@sky_sam", year: 2026, shares: 260, verdict: "trust", why: "Clear, everyday details from a named source." },
    ],
    flags: [0, 3],
    tomorrow: {
      posts: [
        { headline: "New benches in the observation deck", source: "Orbit Daily", author: "@tidy_tia", year: 2026, shares: 20 },
        { headline: "Spacewalk training starts Monday", source: "Lunar Ledger", author: "@launch_lee", year: 2026, shares: 140 },
        { headline: "Moon ice tastes like strawberries", source: "", author: "@silly_sol", year: 2026, shares: 3300 },
        { headline: "Recycling bins get new labels", source: "Station Noticeboard", author: "@tidy_tia", year: 2026, shares: 15 },
        { headline: "Music club records its first song", source: "Comet Courier", author: "@club_cora", year: 2026, shares: 210 },
        { headline: "Station to get a roller coaster", source: "", author: "@wow_wes", year: 2026, shares: 5100 },
      ],
      flags: [2, 5],
    },
  },
  {
    id: "trust-score",
    title: "Trust Score",
    concept: "Scores in a loop",
    lesson:
      "Real fact-checkers add up clues. Give each post a score: start at 0 and add 1 for each clue (no source, shouting, old, !!!). One clue might be nothing. Two or more means: check before you share. score++ is a short way to write score = score + 1.",
    example: 'let score = 0;\nif (p.source === "") score++;\nif (p.year < thisYear) score++;\nif (score >= 2) {\n  flag(i, "check first");\n}',
    mission: "Give every post a trust score: +1 for no source, shouting, an old year, or !!!. Flag posts that score 2 or more as \"check first\", then report how many you flagged.",
    hint: "Inside the loop: let score = 0; then four ifs that each do score++. Then if (score >= 2) { flag(i, \"check first\"); count++; }. After the loop: report(count);",
    starter: "let count = 0;\nfor (let i = 0; i < posts.length; i++) {\n  const p = posts[i];\n  let score = 0;\n  // add 1 for each clue\n  \n}\nreport(count);\n",
    par: 12,
    tools: [{ label: "if → score++", insert: 'if (p.source === "") score++;\n' }, { label: "if score >= 2", insert: 'if (score >= 2) {\n  flag(i, "check first");\n  count++;\n}\n' }, LET_COUNT, REPORT, INCLUDES],
    extra: { thisYear: 2026 },
    posts: [
      { headline: "Crew completes moonwalk safety course", source: "Orbit Daily", author: "@launch_lee", year: 2026, shares: 240, verdict: "trust", why: "Score 0: a named source, this year, calm headline." },
      { headline: "WIN A TRIP TO SATURN!!!", source: "", author: "@promo_pix", year: 2026, shares: 16000, verdict: "check", why: "Score 3: no source, shouting and !!!. A prize you didn’t enter for is a big warning sign." },
      { headline: "Station water is safe to drink", source: "Station Health Team", author: "@nurse_nia", year: 2022, shares: 900, verdict: "check", why: "Score 1, so your code didn’t flag it. But it’s from 2022: look for a newer update before you share. Code helps, people decide!" },
      { headline: "Rocket fuel prices drop again", source: "", author: "@deal_dina", year: 2024, shares: 1300, verdict: "check", why: "Score 2: no source and old. Prices change, so this may not be true now." },
      { headline: "Hydroponic garden doubles its harvest", source: "Lunar Ledger", author: "@greenhouse_gia", year: 2026, shares: 410, verdict: "trust", why: "Score 0: everything checks out." },
      { headline: "AMAZING NEW SNACK MACHINE", source: "Snack Fans", author: "@crunch_cam", year: 2026, shares: 780, verdict: "trust", why: "Score 1 (shouting), but it’s a small, everyday story from a named source. Probably fine." },
      { headline: "Moon base robot goes rogue!!!", source: "", author: "@odd_otto", year: 2025, shares: 9400, verdict: "check", why: "Score 3: no source, last year’s story, and !!!. Scary stories spread fastest." },
    ],
    flags: [1, 3, 6],
    report: 3,
    tomorrow: {
      posts: [
        { headline: "TOTALLY REAL FLYING CAR!!!", source: "Car Fans", author: "@wow_wes", year: 2026, shares: 5000 },
        { headline: "Comet visible on Thursday night", source: "Orbit Daily", author: "@sky_sam", year: 2026, shares: 300 },
        { headline: "Gym closed for repairs", source: "", author: "@fit_fern", year: 2026, shares: 60 },
        { headline: "Old cargo ship to be recycled", source: "", author: "@dock_dee", year: 2023, shares: 210 },
        { headline: "Spacewalk photos released", source: "Station Science Desk", author: "@dr_vega", year: 2026, shares: 1200 },
      ],
      flags: [0, 3],
      report: 2,
    },
  },
];
