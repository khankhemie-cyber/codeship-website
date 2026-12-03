/**
 * Motion Lab: CODEship's camera movement games, for instructor-led classes.
 *
 * Access is decided on the server. An instructor signs in with the instructor
 * password (the same one as the quiz results page, QUIZ_INSTRUCTOR_PASSWORD),
 * which sets an HttpOnly cookie. Game files sit in this public repo only in
 * encrypted form (public/motion-lab/encrypted/<id>.bin) and are decrypted on
 * the server with MOTION_LAB_FILE_KEY after the instructor check. Each game is
 * handed out with a licence that lasts LICENCE_SECONDS and is renewed quietly
 * while the instructor is still signed in; when renewal fails, play stops.
 * Setup steps: docs/motion-lab.md.
 */

import { hmacHex, safeEqual } from "@/lib/workbooks";
import { getInstructorPassword } from "@/lib/quizzes";

import { MOTION_GAMES } from "@/lib/motionlabGames";

export { MOTION_GAMES };

export function getMotionGame(id: string | null | undefined) {
  return MOTION_GAMES.find((g) => g.id === id);
}

export const encryptedGamePath = (id: string) => `/motion-lab/encrypted/${id}.bin`;

export const LICENCE_SECONDS = 10 * 60;

/** Decrypts a file written by scripts/motionlab/encrypt.mjs: 12-byte IV, then AES-256-GCM ciphertext with the tag. */
export async function decryptGame(id: string, data: ArrayBuffer) {
  const keyB64 = process.env.MOTION_LAB_FILE_KEY;
  if (!keyB64) throw new Error("MOTION_LAB_FILE_KEY is not set");
  const raw = Uint8Array.from(atob(keyB64), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
  const bytes = new Uint8Array(data);
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: bytes.slice(0, 12), additionalData: new TextEncoder().encode(`motionlab:${id}`) },
    key,
    bytes.slice(12),
  );
  return new TextDecoder().decode(plain);
}

/** A licence is "<expiry seconds>.<signature>", signed with the instructor password. */
export async function issueLicence(now = Date.now()) {
  const password = getInstructorPassword();
  if (!password) return null;
  const exp = Math.floor(now / 1000) + LICENCE_SECONDS;
  return { licence: `${exp}.${await hmacHex(password, `codeship-motionlab:${exp}`)}`, exp };
}

export async function licenceValid(licence: string | null | undefined, now = Date.now()) {
  const password = getInstructorPassword();
  if (!password || !licence) return false;
  const [expStr, sig] = licence.split(".");
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || !sig || exp * 1000 < now) return false;
  return safeEqual(sig, await hmacHex(password, `codeship-motionlab:${exp}`));
}
