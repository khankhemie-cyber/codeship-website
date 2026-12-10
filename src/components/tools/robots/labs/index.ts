/**
 * The Robot Lab classes that lead up to each semester's challenge, one file
 * per program so lanes of work don't collide. Explorers and Builders: labs
 * 1 to 3 here (lab 4 is the challenge in ../missions.ts). Developers and
 * Engineers: labs 1 to 5 here (lab 6 is the challenge). Every mission has
 * its own place, character, story and new coding move (CEO, 2026-11-19).
 * Which class and tier each one plays in is set in ../classSets.ts.
 */

import { EXPLORER_LABS as EXPLORER_BASE } from "./explorers";
import { EXPLORER_V12 } from "./explorers12";
export const EXPLORER_LABS = [...EXPLORER_BASE, ...EXPLORER_V12];
import { BUILDER_LABS as BUILDER_BASE } from "./builders";
import { BUILDER_V12 } from "./builders12";
export const BUILDER_LABS = [...BUILDER_BASE, ...BUILDER_V12];
import { DEVELOPER_LABS as DEVELOPER_BASE } from "./developers";
import { DEVELOPER_V12 } from "./developers12";
export const DEVELOPER_LABS = [...DEVELOPER_BASE, ...DEVELOPER_V12];
import { ENGINEER_LABS as ENGINEER_BASE, WAVE_ROUNDS } from "./engineers";
import { ENGINEER_V12 } from "./engineers12";
export const ENGINEER_LABS = [...ENGINEER_BASE, ...ENGINEER_V12];
export { WAVE_ROUNDS };
