/**
 * Motion Lab: CODEship's camera movement games, for instructor-led classes.
 *
 * Access is decided on the server (see auth.ts). Game files sit in this public repo only in
 * encrypted form (public/motion-lab/encrypted/<id>.bin) and are decrypted on
 * the server with MOTION_LAB_FILE_KEY after the access check. Each game is
 * handed out with a licence that lasts LICENCE_SECONDS and is renewed quietly
 * while access still holds; when renewal fails, play stops.
 * Setup steps: docs/motion-lab.md.
 */

import { hmacHex, safeEqual } from "@/lib/workbooks";

import { MOTION_GAMES } from "@/lib/motionlab/list";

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

/**
 * A licence is "<expiry>.<usage id>.<signature>", signed with MOTION_LAB_FILE_KEY
 * and tied to the sign-in session it was issued to, so it cannot be reused elsewhere.
 */
async function sign(exp: number, usage: string, session: string) {
  const key = process.env.MOTION_LAB_FILE_KEY;
  if (!key) throw new Error("MOTION_LAB_FILE_KEY is not set");
  return hmacHex(key, `codeship-motionlab:${exp}:${usage}:${session}`);
}

export async function issueLicence(usage: string, session: string, now = Date.now()) {
  const exp = Math.floor(now / 1000) + LICENCE_SECONDS;
  return { licence: `${exp}.${usage}.${await sign(exp, usage, session)}`, exp };
}

/** Returns the usage id when the licence is genuine, unexpired and belongs to this session. */
export async function checkLicence(licence: unknown, session: string, now = Date.now()) {
  if (typeof licence !== "string") return null;
  const [expStr, usage, sig] = licence.split(".");
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || !usage || !sig || exp * 1000 < now) return null;
  return safeEqual(sig, await sign(exp, usage, session)) ? usage : null;
}
