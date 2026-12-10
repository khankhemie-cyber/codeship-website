/** Helpers shared by the Robot Lab mission files (one file per program). */

import type { Trace, World, Zone } from "../kit";
import { classNoFor, inZone, numbersIn, type Mission, type Program, type Semester, type Story } from "../kit";

export type LabSpec = Omit<Mission, "program" | "semester" | "fits" | "skills" | "lab" | "classNo" | "story"> & { skills?: string[]; story: Story };

export function semester(program: Program, sem: Semester, fits: string, skills: string[]) {
  return (lab: number, spec: LabSpec): Mission => ({ ...spec, program, semester: sem, fits, skills: spec.skills ?? skills, lab, classNo: classNoFor(program, lab) });
}

export const starter = (title: string, js: string, py = js) => ({ js: `// ${title}\n${js}`, py: `# ${title}\n${py}` });
export const blank = (title: string) => starter(title, "", "");

export const firstSoundAt = (trace: Trace) => {
  const s = trace.sounds.find((x) => x.kind === "beep" || x.kind === "note");
  return s ? s.t : Infinity;
};
export const arrivedAt = (trace: Trace, z: Zone) => trace.frames.find((f) => inZone(f, z))?.t ?? Infinity;

/** Share of frames where the light matches the dark (on) and bright (off) places, skipping the edges. */
export function lightMatch(trace: Trace, world: World, onlyDark = false) {
  let good = 0;
  let counted = 0;
  for (const f of trace.frames) {
    let level = world.light;
    let edge = false;
    for (const z of world.lightZones) {
      const inside = f.x >= z.x && f.x <= z.x + z.w && f.y >= z.y && f.y <= z.y + z.h;
      if (inside) level = z.level;
      if (Math.abs(f.x - z.x) < 6 || Math.abs(f.x - z.x - z.w) < 6) edge = true;
    }
    if (edge || (onlyDark && level >= 30)) continue;
    counted++;
    if ((level < 30) === (f.led !== "off")) good++;
  }
  return counted ? good / counted : 0;
}

export const firstShown = (trace: Trace, text: string) => trace.frames.find((f) => f.display === text)?.t ?? Infinity;
export const printed = (trace: Trace, n: number, tol = 0.01) => trace.log.some((l) => numbersIn(l.text).some((x) => Math.abs(x - n) <= tol));

/** Did the robot move or turn at any time between t0 and t1 (seconds)? */
export function movedBetween(trace: Trace, t0: number, t1: number) {
  for (let i = 1; i < trace.frames.length; i++) {
    const a = trace.frames[i - 1];
    const b = trace.frames[i];
    if (b.t > t0 + 0.01 && b.t < t1 - 0.01 && (Math.abs(a.x - b.x) > 0.05 || Math.abs(a.y - b.y) > 0.05 || a.heading !== b.heading)) return true;
  }
  return false;
}
/** The robot's light colour (or "off") at time t. */
export const ledAt = (trace: Trace, t: number) => (trace.frames.find((f) => f.t >= t - 0.001) ?? trace.frames[trace.frames.length - 1]).led;
/** Where the robot was at time t. */
export const spotAt = (trace: Trace, t: number) => trace.frames.find((f) => f.t >= t - 0.001) ?? trace.frames[trace.frames.length - 1];
/** The texts the robot's screen showed, in order, without repeats and without blanks. */
export function screenSeq(trace: Trace): string[] {
  const out: string[] = [];
  for (const f of trace.frames) if (f.display && f.display !== out[out.length - 1]) out.push(f.display);
  return out;
}
/** Beeps heard while the robot was inside a zone. */
export const beepsIn = (trace: Trace, z: Zone) => trace.sounds.filter((s) => s.kind === "beep" && inZone(spotAt(trace, s.t), z)).length;

/**
 * What the robot did, in order: each screen text, light colour, sound and
 * start of a drive or turn, and each pause of a second or more. A rough count
 * of the blocks a learner used ("7 or more blocks").
 */
export function steps(trace: Trace): { t: number; kind: "screen" | "light" | "sound" | "move" | "wait" }[] {
  const out: { t: number; kind: "screen" | "light" | "sound" | "move" | "wait" }[] = [];
  let prev = trace.frames[0];
  let movingSince = -1;
  let idleFrom = 0;
  for (let i = 1; i < trace.frames.length; i++) {
    const f = trace.frames[i];
    const moved = Math.abs(f.x - prev.x) > 0.05 || Math.abs(f.y - prev.y) > 0.05 || f.heading !== prev.heading;
    const changed = moved || f.display !== prev.display || f.led !== prev.led;
    if (f.display !== prev.display && f.display) out.push({ t: f.t, kind: "screen" });
    if (f.led !== prev.led && f.led !== "off") out.push({ t: f.t, kind: "light" });
    if (moved && movingSince < 0) out.push({ t: f.t, kind: "move" });
    movingSince = moved ? f.t : -1;
    if (changed) {
      if (f.t - idleFrom >= 0.99 && i > 1) out.push({ t: idleFrom, kind: "wait" });
      idleFrom = f.t;
    }
    prev = f;
  }
  for (const s of trace.sounds) if (s.kind === "beep" || s.kind === "note") out.push({ t: s.t, kind: "sound" });
  return out.sort((a, b) => a.t - b.t);
}
