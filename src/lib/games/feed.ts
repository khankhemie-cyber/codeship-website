/**
 * Fact or Fake Feed — Developers (Grades 4–5), Semester 3: arrays, loops and
 * media literacy.
 *
 * The player runs the fact-check desk for the space station's news feed. They
 * write JavaScript that loops over `posts` and calls flag(i, "clue") (or
 * report(count)) to find warning signs, then judge each post themselves:
 * code can find clues, but people decide.
 *
 * `runFeed` is deliberately self-contained (no imports, no closures over
 * module scope) so sandbox.runInWorker can stringify it into a Web Worker.
 * Every post in this game is fictional.
 */
import { countLines, type RawError } from "./sandbox";
import { FEED_CATALOG } from "./catalog";

export { FEED_CATALOG, countLines };

/** What the student's code can read about a post. */
export interface FeedPostData {
  headline: string;
  /** "" means no source is listed. */
  source: string;
  author: string;
  year: number;
  shares: number;
}

/** A post in the visible feed, with the fact-checkers' answer key. */
export interface FeedPost extends FeedPostData {
  verdict: "trust" | "check";
  /** Why the answer is what it is (shown after the player judges). */
  why: string;
}

export interface FeedLevel {
  id: string;
  title: string;
  concept: string;
  lesson: string;
  example: string;
  mission: string;
  hint: string;
  starter: string;
  par: number;
  tools: { label: string; insert: string }[];
  /** Extra read-only values the code can use (e.g. thisYear, words). */
  extra?: Record<string, number | string | string[]>;
  posts: FeedPost[];
  /** Posts that should be flagged, or null when this level only needs report(). */
  flags: number[] | null;
  /** The number report() should give, when the level asks for it. */
  report?: number;
  /** A hidden second feed checked with the same rule (null on level 1). */
  tomorrow: { posts: FeedPostData[]; flags: number[] | null; report?: number } | null;
}

export type FeedEvent =
  | { kind: "look"; i: number }
  | { kind: "flag"; i: number; reason: string }
  | { kind: "report"; n: number }
  | { kind: "log"; msg: string };

export interface FeedRun {
  events: FeedEvent[];
  flags: { i: number; reason: string }[];
  reports: number[];
  error: RawError | null;
}

export interface FeedPayload {
  code: string;
  feeds: FeedPostData[][];
  extra: Record<string, unknown>;
}

/**
 * Runs the (loop-guarded) student code once per feed. Self-contained: it is
 * stringified into a worker, so it may not use anything outside its body.
 */
export function runFeed(payload: FeedPayload): { runs: FeedRun[] } {
  const runs: FeedRun[] = [];
  for (let f = 0; f < payload.feeds.length; f++) {
    const source = payload.feeds[f];
    const events: FeedEvent[] = [];
    const flags: { i: number; reason: string }[] = [];
    const reports: number[] = [];
    let error: RawError | null = null;
    const data = source.map((p) => ({ headline: p.headline, source: p.source, author: p.author, year: p.year, shares: p.shares }));
    let lastLook = -1;
    let loops = 0;
    const __loop = () => {
      loops++;
      if (loops > 20000) throw { __stop: "loop" };
    };
    const posts = new Proxy(data, {
      get(target, key, receiver) {
        if (typeof key === "string" && /^\d+$/.test(key)) {
          const i = Number(key);
          if (i !== lastLook && i < target.length && events.length < 3000) {
            events.push({ kind: "look", i });
            lastLook = i;
          }
        }
        return Reflect.get(target, key, receiver);
      },
    });
    const flag = (i: unknown, reason?: unknown) => {
      if (typeof i !== "number" || Math.floor(i) !== i || i < 0 || i >= data.length) {
        throw {
          __stop: "badflag",
          detail: `flag() needs a post number from 0 to ${data.length - 1}, but it got ${String(i)}. Use the loop counter, like flag(i, "no source").`,
        };
      }
      if (flags.length >= 200) throw { __stop: "loop" };
      const why = reason === undefined ? "clue" : String(reason).slice(0, 40);
      flags.push({ i, reason: why });
      events.push({ kind: "flag", i, reason: why });
    };
    const report = (n: unknown) => {
      if (reports.length >= 50) throw { __stop: "loop" };
      const num = Number(n);
      reports.push(num);
      events.push({ kind: "report", n: num });
    };
    const logger = {
      log: (...args: unknown[]) => {
        if (events.length < 3000) events.push({ kind: "log", msg: args.map((a) => (typeof a === "string" ? a : JSON.stringify(a))).join(" ").slice(0, 120) });
      },
    };
    const extraNames = Object.keys(payload.extra || {});
    const extraValues = extraNames.map((k) => JSON.parse(JSON.stringify((payload.extra as Record<string, unknown>)[k])));
    try {
      const names = ["posts", "flag", "report", "console"].concat(extraNames);
      const fn = new Function(
        ...names,
        "self",
        "postMessage",
        "fetch",
        "importScripts",
        "globalThis",
        "XMLHttpRequest",
        "WebSocket",
        "__loop",
        '"use strict";\n' + payload.code,
      );
      const args: unknown[] = [posts, flag, report, logger].concat(extraValues);
      args.push(undefined, undefined, undefined, undefined, undefined, undefined, undefined, __loop);
      fn(...args);
    } catch (e) {
      const err = e as { __stop?: string; detail?: string; message?: string; name?: string };
      if (err && typeof err === "object" && err.__stop) error = { stop: err.__stop, message: String(err.detail || "") };
      else error = { name: err && err.name ? String(err.name) : "Error", message: String((err && err.message) || e) };
    }
    runs.push({ events, flags, reports, error });
  }
  return { runs };
}

/** Checks one feed's run against what the scanner should find. */
export function checkRun(
  run: FeedRun | undefined,
  expectFlags: number[] | null,
  expectReport: number | undefined,
  count: number,
): { ok: boolean; problems: string[] } {
  if (!run) return { ok: false, problems: ["The scanner didn’t run."] };
  if (run.error) return { ok: false, problems: [] };
  const problems: string[] = [];
  const seen = new Set<number>();
  for (const f of run.flags) {
    if (seen.has(f.i)) problems.push(`Post ${f.i} was flagged more than once. Flag each post only once (break can stop an inner loop).`);
    seen.add(f.i);
  }
  if (expectFlags) {
    const missed = expectFlags.filter((i) => !seen.has(i));
    const extra = Array.from(seen).filter((i) => !expectFlags.includes(i));
    if (missed.length) problems.push(`Missed ${missed.length === 1 ? "post" : "posts"} ${missed.join(", ")}: ${missed.length === 1 ? "it has" : "they have"} the clue too.`);
    if (extra.length) problems.push(`${extra.length === 1 ? "Post" : "Posts"} ${extra.join(", ")} ${extra.length === 1 ? "doesn’t" : "don’t"} have this clue, so ${extra.length === 1 ? "it" : "they"} shouldn’t be flagged.`);
  } else if (seen.size) {
    problems.push("This mission only needs report(), not flag().");
  }
  if (expectReport !== undefined) {
    const last = run.reports[run.reports.length - 1];
    if (last === undefined) problems.push("Don’t forget report(count) at the end, after the loop.");
    else if (last !== expectReport) problems.push(`You reported ${last}, but that isn’t the right count for these ${count} posts. Check where your counter adds 1.`);
  }
  return { ok: problems.length === 0, problems };
}

/** ★ scanner right on both feeds, ★★ every judgement right, ★★★ also par lines or fewer. */
export function scoreFeed(scannerOk: boolean, judgedRight: boolean, lines: number, par: number) {
  if (!scannerOk) return 0;
  let stars = 1;
  if (judgedRight) stars++;
  if (stars === 2 && lines <= par) stars++;
  return stars;
}

export const FOR = { label: "for loop", insert: "for (let i = 0; i < posts.length; i++) {\n  \n}\n" };
export const IF_NO_SOURCE = { label: "if no source", insert: 'if (posts[i].source === "") {\n  \n}\n' };
export const FLAG = { label: "flag()", insert: 'flag(i, "clue");\n' };
export const LET_COUNT = { label: "let count", insert: "let count = 0;\n" };
export const ADD_ONE = { label: "count++", insert: "count = count + 1;\n" };
export const REPORT = { label: "report()", insert: "report(count);\n" };
export const LOG = { label: "console.log", insert: "console.log(posts[i].headline);\n" };
export const UPPER = { label: ".toUpperCase()", insert: "posts[i].headline.toUpperCase()" };
export const INCLUDES = { label: ".includes()", insert: 'posts[i].headline.includes("!!!")' };

/**
 * The free levels (1–5). Levels 6+ are part of the paid program: their data
 * lives only on the server (src/lib/games/paid/feed.ts) and is sent by
 * /api/arcade/levels to a browser that holds the class-password cookie.
 */
export const FEED_FREE_LEVELS: FeedLevel[] = [
  {
    id: "index-detective",
    title: "Post Number 2",
    concept: "Array indexes",
    lesson:
      "posts is an array: a list of posts in order. Each one has a number called its index, and JavaScript starts counting at 0. So the first post is posts[0], the second is posts[1], and the third is posts[2].",
    example: 'console.log(posts[0].headline);\nflag(1, "no source");',
    mission: "The third post in the feed has no source. Flag it with its index number!",
    hint: 'The third post is index 2, because counting starts at 0. Write: flag(2, "no source");',
    starter: "// Posts are numbered from 0.\n// Flag the post that has no source:\n",
    par: 1,
    tools: [FLAG, { label: "console.log", insert: "console.log(posts[2].source);\n" }],
    posts: [
      { headline: "Station crew grows first lettuce in orbit", source: "Orbit Daily", author: "@greenhouse_gia", year: 2026, shares: 420, verdict: "trust", why: "A named news source and a calm headline. It’s fine to trust." },
      { headline: "New telescope photo shows a ringed planet", source: "Station Science Desk", author: "@dr_vega", year: 2026, shares: 1300, verdict: "trust", why: "The science team shared their own photo. That’s a strong source." },
      { headline: "Moon cheese found under a crater, says a friend", source: "", author: "@moonbase_mo", year: 2026, shares: 8800, verdict: "check", why: "No source at all, and ‘a friend said so’ isn’t evidence. Check before sharing." },
      { headline: "Cargo rocket arrives with fresh supplies", source: "Lunar Ledger", author: "@dock_dee", year: 2026, shares: 260, verdict: "trust", why: "Everyday news from a named source. Nothing surprising here." },
    ],
    flags: [2],
    tomorrow: null,
  },
  {
    id: "loop-the-feed",
    title: "Scan the Feed",
    concept: "for loops",
    lesson:
      "A for loop visits every post for you. i starts at 0 and goes up by 1 while i < posts.length, so it works for a feed of any size, today and tomorrow. Inside, posts[i] is the post the loop is looking at.",
    example: 'for (let i = 0; i < posts.length; i++) {\n  if (posts[i].source === "") {\n    flag(i, "no source");\n  }\n}',
    mission: "Use a loop to flag every post with no source. Your scanner will also be tested on tomorrow’s feed!",
    hint: 'Inside the loop, check if (posts[i].source === "") and then flag(i, "no source");',
    starter: "for (let i = 0; i < posts.length; i++) {\n  // Is posts[i].source empty?\n  \n}\n",
    par: 3,
    tools: [FOR, IF_NO_SOURCE, FLAG, LOG],
    posts: [
      { headline: "Robot arm fixes a solar panel on its first try", source: "Orbit Daily", author: "@tech_tam", year: 2026, shares: 420, verdict: "trust", why: "A named source and a believable story." },
      { headline: "Aliens borrowed my space helmet last night", source: "", author: "@luna_lou", year: 2026, shares: 9800, verdict: "check", why: "No source and an amazing claim. Big claims need big evidence." },
      { headline: "Mars rover sends back new rock sample data", source: "Station Science Desk", author: "@dr_vega", year: 2026, shares: 1300, verdict: "trust", why: "The science team is a good source for science news." },
      { headline: "Drinking moon water makes you jump higher", source: "My cousin", author: "@rocket_ravi", year: 2026, shares: 5200, verdict: "check", why: "It lists a ‘source’, but ‘my cousin’ isn’t an expert. Your code only checked for an empty source. People still have to judge the rest!" },
      { headline: "Station pizza night moved to Friday", source: "", author: "@chef_cosmo", year: 2026, shares: 75, verdict: "check", why: "It might be true, but there’s no source. Check the station noticeboard before you share it." },
      { headline: "School tour of the observatory opens in May", source: "Lunar Ledger", author: "@ms_orbit", year: 2026, shares: 310, verdict: "trust", why: "Everyday news from a named source." },
    ],
    flags: [1, 4],
    tomorrow: {
      posts: [
        { headline: "Comet will turn the sky green, trust me", source: "", author: "@sky_sam", year: 2026, shares: 3100 },
        { headline: "Air lock 3 reopens after cleaning", source: "Comet Courier", author: "@ops_olu", year: 2026, shares: 90 },
        { headline: "Reading club picks a new book", source: "Orbit Daily", author: "@bookish_bo", year: 2026, shares: 140 },
        { headline: "Gravity will flip on Tuesday", source: "", author: "@flip_flo", year: 2026, shares: 6400 },
        { headline: "Night lights switch to blue for the eclipse", source: "Lunar Ledger", author: "@ms_orbit", year: 2026, shares: 220 },
      ],
      flags: [0, 3],
    },
  },
  {
    id: "shouting-headlines",
    title: "Shouting Headlines",
    concept: "String checks",
    lesson:
      "Headlines in ALL CAPS shout at you to make you feel excited or scared instead of thinking. .toUpperCase() makes a capital-letter copy of a string. If the headline is the same as its capital copy, it’s shouting!",
    example: 'const h = posts[i].headline;\nif (h === h.toUpperCase()) {\n  flag(i, "shouting");\n}',
    mission: "Flag every headline written in ALL CAPS.",
    hint: 'In a for loop: const h = posts[i].headline; then if (h === h.toUpperCase()) flag(i, "shouting");',
    starter: "for (let i = 0; i < posts.length; i++) {\n  const h = posts[i].headline;\n  \n}\n",
    par: 4,
    tools: [FOR, { label: "if shouting", insert: 'if (h === h.toUpperCase()) {\n  \n}\n' }, FLAG, UPPER],
    posts: [
      { headline: "ZERO GRAVITY MAKES YOU TALLER FOREVER", source: "Gravity Fan Club", author: "@floaty_fin", year: 2026, shares: 7700, verdict: "check", why: "It’s shouting, and ‘forever’ is a big claim. A fan club isn’t a science source." },
      { headline: "Astronauts grow about 3 cm in space, then shrink back", source: "Station Science Desk", author: "@dr_vega", year: 2026, shares: 990, verdict: "trust", why: "A calm headline with details, from the science team." },
      { headline: "New docking port opens on Level 4", source: "Orbit Daily", author: "@dock_dee", year: 2026, shares: 180, verdict: "trust", why: "Everyday news from a named source." },
      { headline: "THE MOON IS MADE OF SPONGE", source: "", author: "@silly_sol", year: 2026, shares: 12000, verdict: "check", why: "Shouting, no source, and lots of shares. Lots of shares doesn’t make something true!" },
      { headline: "Crew votes on a name for the station cat", source: "Lunar Ledger", author: "@cat_fan_kai", year: 2026, shares: 640, verdict: "trust", why: "A fun, ordinary story from a named source." },
      { headline: "Solar storm may cause radio static on Tuesday", source: "Space Weather Office", author: "@wx_wren", year: 2026, shares: 510, verdict: "trust", why: "The weather office is the right expert, and it says ‘may’, not ‘will’." },
    ],
    flags: [0, 3],
    tomorrow: {
      posts: [
        { headline: "Rocket launch delayed by dust storm", source: "Orbit Daily", author: "@launch_lee", year: 2026, shares: 300 },
        { headline: "Fuel cells now last 2 days longer", source: "Station Engineering", author: "@eng_ezra", year: 2026, shares: 150 },
        { headline: "BEST SNACK IN THE GALAXY", source: "Snack Fans", author: "@crunch_cam", year: 2026, shares: 2500 },
        { headline: "Hydroponic tomatoes are ready to pick", source: "Lunar Ledger", author: "@greenhouse_gia", year: 2026, shares: 85 },
        { headline: "YOU WON’T BELIEVE THIS ROBOT", source: "", author: "@wow_wes", year: 2026, shares: 5300 },
      ],
      flags: [2, 4],
    },
  },
  {
    id: "too-many-bangs",
    title: "Too Many!!!",
    concept: "includes()",
    lesson:
      "Three exclamation marks in a row are a clickbait clue: the post wants a big reaction fast. .includes(\"!!!\") asks a string: do you contain these characters? It answers true or false. One ! is fine, so check for exactly \"!!!\".",
    example: 'if (posts[i].headline.includes("!!!")) {\n  flag(i, "too many !!!");\n}',
    mission: "Flag every headline that has !!! in it. A single ! is OK.",
    hint: 'Loop over the posts. Inside: if (posts[i].headline.includes("!!!")) flag(i, "too many !!!");',
    starter: "",
    par: 3,
    tools: [FOR, { label: "if", insert: "if () {\n  \n}\n" }, INCLUDES, FLAG],
    posts: [
      { headline: "Ring dance competition this weekend!", source: "Orbit Daily", author: "@dance_dot", year: 2026, shares: 230, verdict: "trust", why: "One ! is just excitement. A named source, an ordinary event." },
      { headline: "Water recycler upgrade finished", source: "Station Engineering", author: "@eng_ezra", year: 2026, shares: 120, verdict: "trust", why: "The engineers are the right source for this." },
      { headline: "Free rocket rides for everyone!!!", source: "", author: "@promo_pix", year: 2026, shares: 9100, verdict: "check", why: "!!! and ‘free for everyone’ sounds too good to be true, and there’s no source." },
      { headline: "Meteor shower peaks at 9 pm, best seen from the dome", source: "Space Weather Office", author: "@wx_wren", year: 2026, shares: 870, verdict: "trust", why: "Clear details from the right expert." },
      { headline: "Lost: blue glove near the airlock", source: "Station Noticeboard", author: "@tidy_tia", year: 2026, shares: 12, verdict: "trust", why: "A small notice. Nobody gains by making this up." },
      { headline: "This one trick makes homework vanish!!!", source: "Hack Hub", author: "@trickster_tom", year: 2026, shares: 6600, verdict: "check", why: "!!! and ‘one trick’ are clickbait signs. If it sounds too easy, it usually is." },
    ],
    flags: [2, 5],
    tomorrow: {
      posts: [
        { headline: "Library adds 40 new e-books", source: "Lunar Ledger", author: "@bookish_bo", year: 2026, shares: 60 },
        { headline: "Robots will do ALL your chores!!!", source: "Robo Deals", author: "@deal_dina", year: 2026, shares: 4800 },
        { headline: "Greenhouse open to visitors!", source: "Orbit Daily", author: "@greenhouse_gia", year: 2026, shares: 140 },
        { headline: "Telescope booking is now online", source: "Station Science Desk", author: "@dr_vega", year: 2026, shares: 95 },
      ],
      flags: [1],
    },
  },
  {
    id: "count-clues",
    title: "Clue Counter",
    concept: "Counting in a loop",
    lesson:
      "To count things, make a variable before the loop: let count = 0;. Each time the loop finds a clue, add 1 with count = count + 1;. After the loop ends, count holds the total.",
    example: "let count = 0;\nfor (let i = 0; i < posts.length; i++) {\n  count = count + 1;\n}\nreport(count);",
    mission: "How many posts have no source? Count them and report(count). No flags this time!",
    hint: 'let count = 0; before the loop. Inside: if (posts[i].source === "") count = count + 1;. After the loop: report(count);',
    starter: "let count = 0;\n\n// loop here\n\nreport(count);\n",
    par: 5,
    tools: [LET_COUNT, FOR, IF_NO_SOURCE, ADD_ONE, REPORT],
    posts: [
      { headline: "Moon dust cleaners arrive Monday", source: "Orbit Daily", author: "@tidy_tia", year: 2026, shares: 70, verdict: "trust", why: "Ordinary news from a named source." },
      { headline: "I heard the station is moving to Mars", source: "", author: "@rumour_rex", year: 2026, shares: 7300, verdict: "check", why: "‘I heard’ with no source is a rumour, even if lots of people share it." },
      { headline: "Coding club wins station award", source: "Lunar Ledger", author: "@club_cora", year: 2026, shares: 450, verdict: "trust", why: "A named source and a believable story." },
      { headline: "Gravity boots on sale, half price today only", source: "", author: "@deal_dina", year: 2026, shares: 2100, verdict: "check", why: "An ad with no source. Ask: who gains if I believe this?" },
      { headline: "Night shift crew gets a new lounge", source: "Station Noticeboard", author: "@ops_olu", year: 2026, shares: 55, verdict: "trust", why: "A small, ordinary notice from the station." },
      { headline: "Star count project needs helpers", source: "Station Science Desk", author: "@dr_vega", year: 2026, shares: 390, verdict: "trust", why: "The science team asking for help. Easy to check, too." },
      { headline: "Robots will replace all teachers soon", source: "", author: "@future_fred", year: 2026, shares: 5600, verdict: "check", why: "A big prediction with no source. Words like ‘all’ are a clue to slow down." },
    ],
    flags: null,
    report: 3,
    tomorrow: {
      posts: [
        { headline: "Space whale seen outside window 9", source: "", author: "@whale_wanda", year: 2026, shares: 4100 },
        { headline: "Supply list for next cargo run posted", source: "Orbit Daily", author: "@dock_dee", year: 2026, shares: 40 },
        { headline: "Art show opens in the dome", source: "Lunar Ledger", author: "@ms_orbit", year: 2026, shares: 160 },
        { headline: "Fixed: the noisy fan in Lab 2", source: "Comet Courier", author: "@eng_ezra", year: 2026, shares: 30 },
        { headline: "Everyone gets a day off, I promise", source: "", author: "@rumour_rex", year: 2026, shares: 3900 },
      ],
      flags: null,
      report: 2,
    },
  },
];
