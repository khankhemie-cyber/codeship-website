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
