/**
 * Robot Lab class sets (curriculum v1.2, GAMES_AND_LEVELS_MAP sections 2 and 3).
 *
 * One set for each Robot Lab class. A set has up to three tiers, Core, Level
 * up and Boss, in that order; a learner who passes one moves straight on. A
 * mission can play in more than one set (a Boss in one class is often the
 * Core of the next), so a set lists mission ids and the tier each plays at
 * there. Mission ids never change: saved work and progress are keyed by id.
 *
 * Set ids read "ES1-R2": Explorers, Semester 1, Robot Lab 2 (the second
 * Robot Lab of the semester, which is class 4 for Explorers).
 *
 * Wave 1 lists the missions that exist. A set with no missions yet is kept,
 * so later lanes of work only add ids to the lists below. The sets of
 * semesters 3 and 4 and the capstone are made from the old one-mission labs
 * (see buildClassSets in missions.ts).
 */

import { classNoFor, type Mission, type Program, type Semester, type Tier } from "./kit";

export type SetMember = { id: string; tier: Tier };
export type ClassSet = {
  /** "ES1-R2" */
  id: string;
  program: Program;
  semester: Semester;
  /** Robot Lab number within the semester (1 to 4, or 1 to 6). */
  lab: number;
  /** Class of the 8-week semester (see classNoFor). */
  classNo: number;
  title: string;
  members: SetMember[];
  /** Free practice for this class: missions that have no tier here (ids). */
  practice?: string[];
};

const core = (id: string): SetMember => ({ id, tier: "core" });
const up = (id: string): SetMember => ({ id, tier: "levelup" });
const boss = (id: string): SetMember => ({ id, tier: "boss" });

const PREFIX: Record<string, string> = { Explorers: "E", Builders: "B", Developers: "D", Engineers: "G" };
const SEM: Record<string, string> = { S1: "S1", S2: "S2", S3: "S3", S4: "S4", Capstone: "C" };

function set(program: Program, semester: Semester, lab: number, title: string, members: SetMember[] = [], practice: string[] = []): ClassSet {
  return { id: `${PREFIX[program]}${SEM[semester]}-R${lab}`, program, semester, lab, classNo: classNoFor(program, lab), title, members, ...(practice.length ? { practice } : {}) };
}

export const CLASS_SETS: ClassSet[] = [
  // ---- Explorers S1 · My Helpful Robot
  set("Explorers", "S1", 1, "First move", [core("farm-rooster"), up("rooster-back"), boss("hen-corner")], ["farm-piglets"]),
  set("Explorers", "S1", 2, "Farmer Rosa's helper: wave to start", [core("wave-go"), up("wave-back"), boss("wave-code")]),
  set("Explorers", "S1", 3, "The chore", [core("farm-backward"), up("hay-wave"), boss("two-bales")]),
  set("Explorers", "S1", 4, "Egg hunt and fix the robot", [core("egg-hunt"), up("egg-hunt-wave"), boss("egg-hunt-fix")], ["fix-robot-1"]),
  // ---- Explorers S2 · Kindness Cards
  set("Explorers", "S2", 1, "Say kindness with lights and a tune", [core("music-hello"), up("light-song"), boss("hello-three")]),
  set("Explorers", "S2", 2, "A pattern for each feeling", [core("gym-steps"), up("feeling-spots"), boss("guess-feeling")]),
  set("Explorers", "S2", 3, "Wave-count delivery", [core("party-surprise"), up("wave-count-delivery"), boss("three-waves")]),
  set("Explorers", "S2", 4, "Personal delivery", [core("wave-concert"), up("concert-for-two"), boss("encore-code")]),
  // ---- Builders S1 · All About Me Page
  set("Builders", "S1", 1, "Meet the robot", [core("mebot-hello-1"), up("mebot-hello-2"), boss("mebot-hello-3")], ["dressing-name"]),
  set("Builders", "S1", 2, "Hello light and sound", [core("rooftop-colours"), up("classroom-intro"), boss("dance-party")]),
  set("Builders", "S1", 3, "Robot photo spot", [core("photo-spot-1"), up("photo-spot-2"), boss("photo-spot-3")]),
  set("Builders", "S1", 4, "Demo", [core("dance-party"), up("dance-caption"), boss("dance-twice")]),
  // ---- Builders S2 · Weather Helper
  set("Builders", "S2", 1, "Read the light sensor", [core("meadow-shade"), up("shade-record"), boss("firefly-forest")]),
  set("Builders", "S2", 2, "If dark, then lights on", [core("firefly-forest"), up("owl-watch"), boss("night-train")]),
  set("Builders", "S2", 3, "Go outside?", [core("owl-watch"), up("go-outside-1"), boss("go-outside-2")]),
  set("Builders", "S2", 4, "Film it for the page", [core("night-train"), up("train-record"), boss("go-outside-2")]),
  // ---- Developers S1 · Homework Timer & Focus Tool
  set("Developers", "S1", 1, "Variables on the screen", [core("control-crew"), up("hangar-trip"), boss("lab-beacon")]),
  set("Developers", "S1", 2, "Focus pod countdown", [core("focus-pod-1"), up("focus-pod-2"), boss("focus-pod-3")]),
  set("Developers", "S1", 3, "Reset wave", [core("reset-wave-1"), up("reset-wave-2"), boss("bridge-signal")]),
  set("Developers", "S1", 4, "Signal colours", [core("bridge-signal"), up("signal-loop"), boss("rocket-alert")]),
  set("Developers", "S1", 5, "Fuel calculator", [core("depot-fuel")]),
  set("Developers", "S1", 6, "Rocket countdown", [core("rocket-countdown"), up("rocket-log"), boss("rocket-alert")]),
  // ---- Developers S2 · Healthy Snack Calculator
  set("Developers", "S2", 1, "Input from buttons", [core("boardwalk-toss"), up("serving-counter")]),
  set("Developers", "S2", 2, "Operators", [core("pier-add"), up("snackbar-total"), boss("picnic-share")]),
  set("Developers", "S2", 3, "Test with three counts", [core("serving-counter")]),
  set("Developers", "S2", 4, "Measuring tape", [core("measuring-tape"), up("measure-function"), boss("measure-error")]),
  set("Developers", "S2", 5, "Snack cart", [core("snack-cart-1"), up("snack-cart-2"), boss("snack-cart-3")]),
  set("Developers", "S2", 6, "How far off?", [core("beach-toss")], ["cove-halfway"]),
  // ---- Engineers S1 · Password Strength Checker
  set("Engineers", "S1", 1, "The first passcode", [core("deck-read")]),
  set("Engineers", "S1", 2, "Wave lock", [core("wave-code-lock"), up("wave-sequence-lock"), boss("wave-lockout")], ["cave-length"]),
  set("Engineers", "S1", 3, "Strength meter", [core("dock-digit")], ["beach-strong"]),
  set("Engineers", "S1", 4, "Hash vault", [core("hash-vault")]),
  set("Engineers", "S1", 5, "Practice vault", [core("practice-vault-1"), boss("practice-vault-2")]),
  set("Engineers", "S1", 6, "Lockout and attack logs", [core("fort-lockout"), boss("treasure-vault")]),
  // ---- Engineers S2 · Smart Sorting AI
  set("Engineers", "S2", 1, "Readings are data", [core("qa-colour"), boss("colour-readings")]),
  set("Engineers", "S2", 2, "Nearest average", [core("warehouse-lookup"), up("nearest-average")]),
  set("Engineers", "S2", 3, "Test ten, count right and wrong", [core("market-two")]),
  set("Engineers", "S2", 4, "Sort by class", [core("loading-goto"), up("greenhouse-unknown")]),
  set("Engineers", "S2", 5, "Night shift", [core("night-shift-1"), up("night-shift-2")]),
  set("Engineers", "S2", 6, "Fruit packing factory", [core("fruit-factory")]),
];

/** Fills in each mission's lab, class number and tier from the first set it appears in. */
export function applyClassSets(missions: Mission[], sets: ClassSet[] = CLASS_SETS): Mission[] {
  const home = new Map<string, { set: ClassSet; tier?: Tier }>();
  for (const s of sets) for (const m of s.members) if (!home.has(m.id)) home.set(m.id, { set: s, tier: m.tier });
  for (const s of sets) for (const id of s.practice ?? []) if (!home.has(id)) home.set(id, { set: s });
  return missions.map((m) => {
    const h = home.get(m.id);
    return h ? { ...m, lab: h.set.lab, classNo: h.set.classNo, tier: h.tier } : m;
  });
}
