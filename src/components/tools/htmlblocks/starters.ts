/**
 * HTML Blocks starters for Builders (curriculum v1.2, games map sections 4.3
 * and 4.4): one starter page per screen class, with the Core, Level up and
 * Boss jobs shown beside it. HTML Blocks cards always close their own tags,
 * so the Semester 1 "Broken page" (a paragraph with no close) is a Launchpad
 * job and has no starter here. The Semester 2 weather rule card (build T3)
 * is not built: its pack says to use a starter page with the advice written
 * beside each day, which is what "Weather advice" is. Everything on the
 * pages is made up: no real names, places or facts about a child.
 */

import { newCard, newPage, STAGES, type Card, type Project, type Stage } from "./model";

export type HtmlStarter = {
  id: string;
  stage: Stage;
  /** Class of the 8-week semester. */
  classNo: number;
  title: string;
  core: string;
  levelup: string;
  boss: string;
  build: () => Project;
};

const text = (kind: "h1" | "h2" | "p", t: string): Card => ({ ...newCard(kind), text: t });
const pic = (image: string): Card => ({ ...newCard("img"), image });
const rule = (target: Card["target"], color: string, fontSize?: number): Card => ({ ...newCard("style", 2), target, color, ...(fontSize ? { fontSize } : {}) });

function project(stage: Stage, title: string, cards: Card[], styles: Card[] = []): Project {
  const page = { ...newPage("Home", "index.html", cards), styles };
  return { kind: "codeship-html-blocks", version: 1, title: title || STAGES.find((s) => s.id === stage)!.project, stage, pages: [page] };
}

export const HTML_STARTERS: HtmlStarter[] = [
  {
    id: "s1-c2",
    stage: 1,
    classNo: 2,
    title: "Starter page",
    core: "Change the words in the h1 heading.",
    levelup: "Add a p paragraph.",
    boss: "Launchpad: type the same three tags.",
    build: () => project(1, "Starter page", [text("h1", "Hello, world"), pic("teal"), text("p", "This is my first page.")]),
  },
  {
    id: "s1-c6",
    stage: 1,
    classNo: 6,
    title: "Scrambled page",
    core: "Put the title, the paragraph and the picture in order: title first, picture, then paragraph.",
    levelup: "Add a second paragraph.",
    boss: "Match your drawn plan exactly.",
    build: () => project(1, "Scrambled page", [text("p", "I like to build robots."), pic("gold"), text("h1", "My robot page")]),
  },
  {
    id: "s1-c8",
    stage: 1,
    classNo: 8,
    title: "About me",
    core: "Add two safe facts (a favourite food, a favourite game).",
    levelup: "One fact is private. Swap it for a safe one.",
    boss: "Add a robot picture and a caption.",
    build: () => project(1, "About me", [text("h1", "All about me"), text("p", "My street is Maple Street."), text("p", "I like robots.")]),
  },
  {
    id: "s2-c2",
    stage: 2,
    classNo: 2,
    title: "Weather page",
    core: "Add a colour to the heading with a style card.",
    levelup: "Make the heading bigger with font-size.",
    boss: "Style body, h1 and p, and keep the page easy to read.",
    build: () => project(2, "Weather page", [text("h1", "Today's weather"), text("p", "It is sunny and warm."), pic("silver")]),
  },
  {
    id: "s2-c4",
    stage: 2,
    classNo: 4,
    title: "Weather advice",
    core: "Sunny shows \"Wear a hat\".",
    levelup: "Two weathers: each shows its own advice.",
    boss: "Three weathers and a number rule: below 5, a coat. Change the number from 9 to 3 and the advice changes.",
    build: () =>
      project(2, "Weather advice", [
        text("h1", "Weather advice"),
        text("p", "Day 1: sunny, 21. Advice: Wear a hat."),
        text("p", "Day 2: rainy, 11. Advice: (write it)"),
        text("p", "Day 3: snowy, 1. Advice: (write it)"),
      ]),
  },
  {
    id: "s2-c6",
    stage: 2,
    classNo: 6,
    title: "If-then rules",
    core: "Finish the three rules so each weather has advice.",
    levelup: "Two rules are both true on a cold rainy day. Change the order. Which one wins?",
    boss: "Add a rule for snow and an else rule for everything else.",
    build: () =>
      project(2, "If-then rules", [
        text("h1", "My weather rules"),
        text("p", "Rule 1: if raining, show an umbrella."),
        text("p", "Rule 2: if below 5, show a coat."),
        text("p", "Rule 3: if sunny, (write it)"),
      ]),
  },
  {
    id: "s2-c8",
    stage: 2,
    classNo: 8,
    title: "My colours",
    core: "Pick colours that pass the contrast check, so the warning goes away.",
    levelup: "Change font-size to make reading easier, and say why.",
    boss: "Launchpad: write the CSS rules for body, h1 and p by hand.",
    build: () =>
      project(
        2,
        "My colours",
        [text("h1", "My Weather Helper"), text("p", "It reads the weather and gives advice."), text("p", "I styled it with colour and size.")],
        [rule("h1", "gold", 32), rule("p", "pink", 16)],
      ),
  },
];
