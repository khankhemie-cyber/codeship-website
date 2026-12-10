/**
 * Style Station "Tag Tour" (Builders, Semester 1, classes 2, 4 and 6): meet the
 * tags <h1>, <p> and <img>, close every tag, and put a page in order.
 *
 * Nothing here is raw HTML. A page is a list of parts (title, paragraph,
 * picture) drawn with React elements, and a "tag" is only a label the learner
 * taps. Every level has 1 to 3 stages (Core, Level up, Boss in the class
 * packs); each stage is checked by the pure functions below.
 */

export type TagName = "h1" | "p" | "img";

export interface PagePart {
  /** Which tag makes this part. */
  tag: TagName;
  /** The words (or, for a picture, what it shows). */
  text: string;
  emoji?: string;
}

export const TAG_INFO: Record<TagName, { label: string; does: string; emoji: string }> = {
  h1: { label: "<h1>", does: "the big title", emoji: "🔠" },
  p: { label: "<p>", does: "a paragraph of words", emoji: "📝" },
  img: { label: "<img>", does: "a picture", emoji: "🖼️" },
};

/** One thing to do. */
export type Stage =
  | {
      kind: "tap";
      /** Questions in order, repeated from the top if the streak breaks. */
      rounds: { ask: string; answer: TagName }[];
      /** Right answers in a row needed. */
      streak: number;
      /** "Core", "Level up" or "Boss" for the learner's tier chip. */
      tier: Tier;
    }
  | {
      kind: "build";
      tier: Tier;
      /** The plan, in order. */
      plan: PagePart[];
      /** Cards in the tray (tag + words). */
      tray: PagePart[];
    }
  | {
      kind: "scramble";
      tier: Tier;
      plan: PagePart[];
      /** The parts in the wrong order to start with. */
      start: PagePart[];
    }
  | {
      kind: "close";
      tier: Tier;
      /** Lines of the page. `closed` false means the closing tag is missing. */
      lines: { tag: "h1" | "p"; text: string; closed: boolean }[];
    }
  | {
      kind: "nest";
      tier: Tier;
      /** Tokens in the wrong order. */
      start: string[];
      /** The right order. */
      goal: string[];
    };

export type Tier = "Core" | "Level up" | "Boss";

export interface TagLevel {
  id: string;
  title: string;
  concept: string;
  lesson: string;
  example: string;
  mission: string;
  hint: string;
  stages: Stage[];
}

const T = (text: string): PagePart => ({ tag: "h1", text });
const P = (text: string): PagePart => ({ tag: "p", text });
const I = (text: string, emoji = "🚀"): PagePart => ({ tag: "img", text, emoji });

export const TAG_TOUR_LEVELS: TagLevel[] = [
  {
    id: "meet-the-tags",
    title: "Meet the Tags",
    concept: "<h1>, <p>, <img>",
    lesson: "A tag is a word in angle brackets that tells the page what to make. <h1> makes the big title. <p> makes a paragraph of words. <img> shows a picture.",
    example: "<h1>Launch Day</h1>\n<p>Blast off at ten.</p>\n<img>",
    mission: "Tap the tag that makes each thing. Get 3 right in a row.",
    hint: "h1 is the big title. p is words. img is a picture.",
    stages: [
      {
        kind: "tap",
        tier: "Core",
        streak: 3,
        rounds: [
          { ask: "Which tag makes the title?", answer: "h1" },
          { ask: "Which tag shows a picture?", answer: "img" },
          { ask: "Which tag makes a paragraph of words?", answer: "p" },
          { ask: "Which tag makes the title?", answer: "h1" },
          { ask: "Which tag makes a paragraph of words?", answer: "p" },
          { ask: "Which tag shows a picture?", answer: "img" },
        ],
      },
    ],
  },
  {
    id: "build-a-page",
    title: "Build a Page",
    concept: "Putting tags together",
    lesson: "A page is a stack of parts, top to bottom. Tap a tag card to add that part. The order you tap is the order on the page.",
    example: "<h1>Our Ship</h1>\n<p>It is fast.</p>\n<img>",
    mission: "Build the page from tag cards so it matches the plan.",
    hint: "Look at the plan from the top. Tap the card for the first part, then the next.",
    stages: [
      {
        kind: "build",
        tier: "Level up",
        plan: [T("Our Ship"), P("It is fast.")],
        tray: [T("Our Ship"), P("It is fast."), I("A rocket")],
      },
      {
        kind: "build",
        tier: "Boss",
        plan: [T("Moon Trip"), P("We leave at ten."), I("A moon", "🌙")],
        tray: [I("A moon", "🌙"), P("We leave at ten."), T("Moon Trip"), P("Pack a snack.")],
      },
    ],
  },
  {
    id: "close-it",
    title: "Close It!",
    concept: "Closing tags </p>",
    lesson: "Every tag that opens needs a tag that closes. A closing tag has a slash: </p>. Without it, the browser does not know where the paragraph ends.",
    example: "<p>Hello</p>",
    mission: "Some tags are not closed. Tap Close it on each line that is missing its closing tag.",
    hint: "A line is fine when it ends with a slash tag like </p>. Find the ones that do not.",
    stages: [
      {
        kind: "close",
        tier: "Core",
        lines: [
          { tag: "h1", text: "Space Club", closed: true },
          { tag: "p", text: "We meet on Fridays.", closed: false },
          { tag: "p", text: "Bring a snack.", closed: true },
        ],
      },
      {
        kind: "close",
        tier: "Level up",
        lines: [
          { tag: "h1", text: "Our Crew", closed: false },
          { tag: "p", text: "Nova flies the ship.", closed: false },
          { tag: "p", text: "Robo fixes things.", closed: true },
        ],
      },
    ],
  },
  {
    id: "nest-right",
    title: "Nest It Right",
    concept: "Close in the right order",
    lesson: "Tags nest like boxes. The last tag you open is the first one you close. <p><b>Hi</b></p> is right. <p><b>Hi</p></b> crosses the boxes.",
    example: "<p><b>Hi</b></p>",
    mission: "The closing tags are in the wrong order. Move them so the boxes nest.",
    hint: "Last opened, first closed. Which tag opened last?",
    stages: [
      {
        kind: "nest",
        tier: "Boss",
        start: ["<p>", "<b>", "Hello crew", "</p>", "</b>"],
        goal: ["<p>", "<b>", "Hello crew", "</b>", "</p>"],
      },
    ],
  },
  {
    id: "page-in-order",
    title: "Page in Order",
    concept: "Heading, paragraph, picture",
    lesson: "Pages read from top to bottom. A good page starts with the title, then words, then the picture. A plan shows which part goes where.",
    example: "<h1>Title</h1>\n<p>Words</p>\n<img>",
    mission: "The parts are mixed up. Move them until the page matches the plan.",
    hint: "Title first. Then the words. Pictures often go last.",
    stages: [
      {
        kind: "scramble",
        tier: "Core",
        plan: [T("Rocket Day"), P("Count down from ten."), I("A rocket")],
        start: [I("A rocket"), T("Rocket Day"), P("Count down from ten.")],
      },
      {
        kind: "scramble",
        tier: "Level up",
        plan: [T("Our Pet"), P("Comet is a dog."), P("He loves walks."), I("A dog", "🐶")],
        start: [P("He loves walks."), I("A dog", "🐶"), T("Our Pet"), P("Comet is a dog.")],
      },
      {
        kind: "scramble",
        tier: "Boss",
        plan: [I("A star", "⭐"), T("Star Club"), P("We watch the sky."), P("Join us!")],
        start: [P("Join us!"), T("Star Club"), I("A star", "⭐"), P("We watch the sky.")],
      },
    ],
  },
];

export const TAG_TOUR_CATALOG = TAG_TOUR_LEVELS.map(({ id, title, concept }) => ({ id, title, concept }));

/* ------------------------------------------------------------------ */
/* Checking                                                             */
/* ------------------------------------------------------------------ */

const same = (a: PagePart, b: PagePart) => a.tag === b.tag && a.text === b.text;
export const pagesMatch = (a: PagePart[], b: PagePart[]) => a.length === b.length && a.every((p, i) => same(p, b[i]));

/** Answers a streak: a wrong tap sends the learner back to a streak of 0. */
export function tapStreak(stage: Extract<Stage, { kind: "tap" }>, answers: TagName[]): { streak: number; done: boolean; wrong: number; asked: number } {
  let streak = 0;
  let wrong = 0;
  for (let i = 0; i < answers.length; i++) {
    const round = stage.rounds[i % stage.rounds.length];
    if (answers[i] === round.answer) streak++;
    else {
      streak = 0;
      wrong++;
    }
    if (streak >= stage.streak) return { streak, done: true, wrong, asked: i + 1 };
  }
  return { streak, done: false, wrong, asked: answers.length };
}

/** The question to show next. */
export const nextRound = (stage: Extract<Stage, { kind: "tap" }>, answered: number) => stage.rounds[answered % stage.rounds.length];

/** Lines that still need their closing tag, after the learner closed some. */
export const unclosed = (stage: Extract<Stage, { kind: "close" }>, closed: number[]) =>
  stage.lines.map((l, i) => (l.closed || closed.includes(i) ? -1 : i)).filter((i) => i >= 0);

/** A line of the code, with or without its closing tag. */
export const lineCode = (l: { tag: string; text: string }, closed: boolean) => `<${l.tag}>${l.text}${closed ? `</${l.tag}>` : ""}`;

/** Is the nest in the right order? */
export const nestOk = (stage: Extract<Stage, { kind: "nest" }>, order: string[]) => order.join("") === stage.goal.join("");

export interface TagScore {
  /** Stages done (0 to the number of stages). */
  stars: number;
  mistakes: number;
}

/**
 * ★ per stage cleared when a level has 2 or 3 stages. A one-stage level gives
 * ★ for finishing, ★ for 2 or fewer mistakes, ★ for none.
 */
export function tagStars(level: TagLevel, cleared: number, mistakes: number): number {
  if (cleared < level.stages.length) return level.stages.length > 1 ? Math.max(0, Math.min(2, cleared)) : 0;
  if (level.stages.length === 1) return 1 + (mistakes <= 2 ? 1 : 0) + (mistakes === 0 ? 1 : 0);
  return 3;
}
