/**
 * Robot Lab missions that stretch one of the semester challenges (curriculum
 * v1.2 class packs: "Egg hunt after the wave", "Dance party stretch" and so
 * on). Each keeps the challenge's mat and adds one rule, so a learner meets
 * the same place again with a harder job. The challenges themselves stay in
 * missions.ts; they are handed in here to avoid a circular import.
 */
import { last, notYet, pass, type Mission } from "./kit";

type Challenges = Record<"eggHunt" | "concert" | "disco" | "nightTrain" | "rocket" | "beachToss", Mission>;

const startedEarly = (t: Parameters<Mission["check"]>[0], sec: number) => t.stats.firstMoveAt >= 0 && t.stats.firstMoveAt < sec - 0.01;

export function deriveMissions(c: Challenges): Mission[] {
  const { eggHunt } = c;
  return [
    {
      ...eggHunt,
      id: "egg-hunt-wave",
      title: "Egg hunt after the wave",
      story: { who: "Farmer Rosa", face: "👩‍🌾", says: "Same egg hunt, but wait for my wave first! Then count the 3 eggs with a beep each, and park in the basket." },
      goal: "Wait for the wave first. Then stop on each egg and beep once. Park in the basket.",
      hint: "Start with wait for a wave. Then forward 20, beep, three times, and drive on to the basket.",
      challenge: undefined,
      world: { ...eggHunt.world, waves: [3] },
      check: (trace, world) => (startedEarly(trace, 3) ? notYet("You left before the wave. Put wait for a wave first.") : eggHunt.check(trace, world)),
      starter: { js: "// Egg hunt after the wave\nwaitForWave();\n", py: "# Egg hunt after the wave\nwait_for_wave()\n" },
    },
  ];
}
void last; void pass;
