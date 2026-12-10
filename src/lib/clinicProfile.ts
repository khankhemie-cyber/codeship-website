/**
 * Clinic profile (curriculum v1.2, games map "Clinic profile"): one set of
 * five settings a teacher sets once per device. The tools read it from the
 * browser's own storage; nothing is sent anywhere and there are no accounts.
 * Robot Lab reads it today (pictures only, sound off, no typing, slower pace);
 * "class turns" is a setting for the shared board that no tool reads yet.
 */

export type ClinicProfile = { picturesOnly: boolean; soundOff: boolean; noTyping: boolean; slowerPace: boolean; classTurns: boolean };

export const CLINIC_OFF: ClinicProfile = { picturesOnly: false, soundOff: false, noTyping: false, slowerPace: false, classTurns: false };
export const CLINIC_ON: ClinicProfile = { picturesOnly: true, soundOff: true, noTyping: true, slowerPace: true, classTurns: true };
export const CLINIC_KEY = "codeship-clinic-profile-v1";

export const CLINIC_SETTINGS: { key: keyof ClinicProfile; label: string; help: string }[] = [
  { key: "picturesOnly", label: "Pictures only", help: "Block words are hidden. Pictures stay." },
  { key: "soundOff", label: "Sound off", help: "No music or sound effects. The screen shows the cue." },
  { key: "noTyping", label: "No typing", help: "Blocks only. The JavaScript and Python tabs are hidden." },
  { key: "slowerPace", label: "Slower pace", help: "Playback starts at half speed." },
  { key: "classTurns", label: "Class turns", help: "One shared screen, one learner at a time. (Marked for the instructor; tools do not use it yet.)" },
];

export function readClinicProfile(): ClinicProfile {
  try {
    const raw = JSON.parse(localStorage.getItem(CLINIC_KEY) ?? "null");
    if (!raw || typeof raw !== "object") return CLINIC_OFF;
    return Object.fromEntries(Object.keys(CLINIC_OFF).map((k) => [k, raw[k] === true])) as ClinicProfile;
  } catch {
    return CLINIC_OFF;
  }
}

export function writeClinicProfile(p: ClinicProfile) {
  try {
    localStorage.setItem(CLINIC_KEY, JSON.stringify(p));
  } catch {
    // Storage blocked: the setting lasts until the page closes.
  }
}
