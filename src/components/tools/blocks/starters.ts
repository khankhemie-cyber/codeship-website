/**
 * Starter projects for Explorers (curriculum v1.2, GAMES_AND_LEVELS_MAP
 * section 4): a scene with the characters already on the page and a Start
 * block waiting, so a class opens one and gets straight to the lesson. The
 * learner adds the blocks (Core, Level up, Boss in the map's tables).
 *
 * Each one is plain project data, the same as an opened .codeship file, and
 * is checked by scripts/blocks/test-blocks.mjs (it opens, parses, runs, and
 * does not do the lesson's job on its own).
 *
 * Erasable TypeScript only: the acceptance tests import this into Node.
 */

import { scriptsOf, stackJson, type StepList } from "./levels";
import { FORMAT, FORMAT_VERSION, type Actor, type Page, type Project, type Scripts } from "./model";

export type StarterProject = {
  id: string;
  /** Semester of the Explorers program it belongs to. */
  semester: 1 | 2;
  /** The class of the semester it opens in (curriculum v1.1 class order). */
  classNo: number;
  name: { en: string; fr: string };
  /** The costume shown beside its name in the menu. */
  icon: string;
  build: () => Project;
};

type Place = { costume: string; x: number; y: number; steps?: StepList };

const character = (costume: string) => ({ id: `c-${costume}`, costume });
const scriptsFor = (steps?: StepList): Scripts => (steps ? scriptsOf(stackJson(steps)) : scriptsOf());

function page(id: string, background: string, places: Place[]): Page {
  const actors: Actor[] = places.map((p, i) => ({ id: `${id}-${p.costume}${i}`, characterId: `c-${p.costume}`, x: p.x, y: p.y, scripts: scriptsFor(p.steps) }));
  return { id, background, actors };
}

function project(name: string, pages: Page[]): Project {
  const costumes = [...new Set(pages.flatMap((pg) => pg.actors.map((a) => a.characterId.replace(/^c-/, ""))))];
  return { format: FORMAT, version: FORMAT_VERSION, name, characters: costumes.map(character), pages, recordings: {} };
}

export const STARTER_PROJECTS: StarterProject[] = [
  {
    // S1 class 1: put 3 steps in order. The toy is 3 squares from the robot.
    id: "robot-to-the-toy",
    icon: "robot",
    semester: 1,
    classNo: 1,
    name: { en: "Robot to the toy", fr: "Le robot va au jouet" },
    build: () => project("Robot to the toy", [page("p1", "room", [{ costume: "ball", x: 4, y: 4 }, { costume: "robot", x: 1, y: 4, steps: ["start_tap"] }])]),
  },
  {
    // S1 class 3: a trigger block starts the code.
    id: "ill-help",
    icon: "robot",
    semester: 1,
    classNo: 3,
    name: { en: "I'll help!", fr: "Je vais t'aider !" },
    build: () => project("I'll help!", [page("p1", "room", [{ costume: "robot", x: 2, y: 4, steps: ["start_tap"] }])]),
  },
  {
    // S2 class 1: a card that says one kind message.
    id: "kindness-card",
    icon: "card",
    semester: 2,
    classNo: 1,
    name: { en: "Kindness card", fr: "Carte de gentillesse" },
    build: () => project("Kindness card", [page("p1", "sky", [{ costume: "card", x: 4, y: 3, steps: ["start_tap"] }])]),
  },
  {
    // S2 class 3: two pages, a card on each; Go to Page joins them.
    id: "card-pages",
    icon: "card",
    semester: 2,
    classNo: 3,
    name: { en: "Card pages", fr: "Pages de la carte" },
    build: () =>
      project("Card pages", [
        page("p1", "sky", [{ costume: "card", x: 4, y: 3, steps: ["start_tap"] }]),
        page("p2", "party", [{ costume: "card", x: 4, y: 3 }]),
      ]),
  },
  {
    // S2 class 5: three characters, each ready for its own trigger and message.
    id: "three-friends",
    icon: "cat",
    semester: 2,
    classNo: 5,
    name: { en: "Three friends", fr: "Trois amis" },
    build: () =>
      project("Three friends", [
        page("p1", "grass", [
          { costume: "cat", x: 1, y: 4, steps: ["start_tap"] },
          { costume: "dog", x: 4, y: 4, steps: ["start_tap"] },
          { costume: "robot", x: 7, y: 4, steps: ["start_tap"] },
        ]),
      ]),
  },
  {
    // S2 class 7: a blank card and a picture bank of friends to make it for.
    id: "my-card-for",
    icon: "card",
    semester: 2,
    classNo: 7,
    name: { en: "My card for...", fr: "Ma carte pour..." },
    build: () =>
      project("My card for", [
        page("p1", "sky", [
          { costume: "card", x: 4, y: 3, steps: ["start_tap"] },
          { costume: "cat", x: 1, y: 6 },
          { costume: "dog", x: 4, y: 6 },
          { costume: "robot", x: 7, y: 6 },
        ]),
      ]),
  },
];
