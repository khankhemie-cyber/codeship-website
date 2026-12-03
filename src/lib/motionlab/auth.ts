/**
 * Motion Lab access: who may play, on which laptop, under which licence.
 *
 * - Each instructor has their own account (email + password, PBKDF2-hashed).
 * - Each browser gets a device cookie; a new device waits for the owner's
 *   approval, and a licence allows only its number of approved devices.
 * - The owner (Khemie) signs in to the admin screen with the existing
 *   instructor password (QUIZ_INSTRUCTOR_PASSWORD) and can play anywhere.
 * Every check runs on the server, again on each licence renewal, so switching
 * off a licence, an instructor or a device stops play within minutes.
 */

import { cookies } from "next/headers";
import { INSTRUCTOR_COOKIE, isInstructor } from "@/lib/quizzes";
import { safeEqual } from "@/lib/workbooks";
import {
  ensureSchema,
  getMotionDb,
  newId,
  nowIso,
  orgLive,
  type D1Database,
  type Device,
  type Instructor,
  type Org,
} from "@/lib/motionlab/db";

export const SESSION_COOKIE = "cs_ml_session";
export const DEVICE_COOKIE = "cs_ml_device";
export const SESSION_HOURS = 12;
export const DEVICE_COOKIE_MAX_AGE = 60 * 60 * 24 * 400;
const PBKDF2_ITERATIONS = 100_000; // the most Cloudflare Workers allows
const MAX_FAILED = 5;
const LOCK_MINUTES = 15;

const enc = new TextEncoder();
const hex = (buf: ArrayBuffer | Uint8Array) =>
  Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");

export function randomToken(bytes = 32) {
  return hex(crypto.getRandomValues(new Uint8Array(bytes)));
}

export async function sha256(text: string) {
  return hex(await crypto.subtle.digest("SHA-256", enc.encode(text)));
}

export async function hashPassword(password: string, saltHex?: string, iterations = PBKDF2_ITERATIONS) {
  const salt = saltHex ?? randomToken(16);
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: enc.encode(salt), iterations },
    key,
    256,
  );
  return { hash: hex(bits), salt, iterations };
}

/** A readable temporary password, e.g. "kite-river-4821". The instructor must change it on first sign-in. */
export function tempPassword() {
  const words = ["kite", "river", "maple", "comet", "harbour", "pixel", "robot", "lantern", "meadow", "rocket", "orbit", "cedar", "puzzle", "glacier", "falcon", "ember"];
  const r = crypto.getRandomValues(new Uint32Array(3));
  return `${words[r[0] % words.length]}-${words[r[1] % words.length]}-${1000 + (r[2] % 9000)}`;
}

export const validPassword = (p: unknown): p is string => typeof p === "string" && p.length >= 10 && p.length <= 200;

export async function isOwner() {
  return isInstructor(cookies().get(INSTRUCTOR_COOKIE)?.value);
}

const cookieBase = { httpOnly: true, secure: true, sameSite: "strict" as const, path: "/" };

export function setSessionCookie(token: string) {
  cookies().set(SESSION_COOKIE, token, { ...cookieBase, maxAge: SESSION_HOURS * 3600 });
}
export function clearSessionCookie() {
  cookies().set(SESSION_COOKIE, "", { ...cookieBase, maxAge: 0 });
}

/** Returns this browser's device row, creating a pending one for the instructor's organisation if needed. */
async function deviceFor(db: D1Database, inst: Instructor, label: string) {
  const token = cookies().get(DEVICE_COOKIE)?.value;
  if (token) {
    const d = await db
      .prepare("SELECT * FROM ml_devices WHERE token_hash = ?")
      .bind(await sha256(token))
      .first<Device>();
    if (d && d.org_id === inst.org_id) return d;
  }
  const fresh = randomToken();
  const device: Device = {
    id: newId("dev"),
    org_id: inst.org_id,
    instructor_id: inst.id,
    label: label.slice(0, 60) || "Laptop",
    token_hash: await sha256(fresh),
    status: "pending",
    created: nowIso(),
    approved_at: null,
    last_seen: nowIso(),
  };
  await db
    .prepare(
      "INSERT INTO ml_devices (id, org_id, instructor_id, label, token_hash, status, created, last_seen) VALUES (?, ?, ?, ?, ?, 'pending', ?, ?)",
    )
    .bind(device.id, device.org_id, device.instructor_id, device.label, device.token_hash, device.created, device.last_seen)
    .run();
  cookies().set(DEVICE_COOKIE, fresh, { ...cookieBase, maxAge: DEVICE_COOKIE_MAX_AGE });
  return device;
}

export type LoginResult = { ok: true; mustChange: boolean; device: Device["status"] } | { ok: false; error: "invalid" | "locked" | "inactive" };

export async function login(db: D1Database, emailRaw: string, password: string, label: string): Promise<LoginResult> {
  await ensureSchema(db);
  const email = emailRaw.trim().toLowerCase();
  const inst = await db.prepare("SELECT * FROM ml_instructors WHERE email = ?").bind(email).first<Instructor>();
  if (!inst) {
    await hashPassword(password); // same work either way, so timing does not reveal which emails exist
    return { ok: false, error: "invalid" };
  }
  if (inst.locked_until && inst.locked_until > nowIso()) return { ok: false, error: "locked" };
  const { hash } = await hashPassword(password, inst.pw_salt, inst.pw_iter);
  if (!safeEqual(hash, inst.pw_hash)) {
    const failed = inst.failed + 1;
    const lock = failed >= MAX_FAILED ? new Date(Date.now() + LOCK_MINUTES * 60_000).toISOString() : null;
    await db
      .prepare("UPDATE ml_instructors SET failed = ?, locked_until = ? WHERE id = ?")
      .bind(lock ? 0 : failed, lock, inst.id)
      .run();
    return { ok: false, error: lock ? "locked" : "invalid" };
  }
  if (!inst.active) return { ok: false, error: "inactive" };
  const device = await deviceFor(db, inst, label);
  const token = randomToken();
  const expires = new Date(Date.now() + SESSION_HOURS * 3600_000).toISOString();
  await db.batch([
    db.prepare("UPDATE ml_instructors SET failed = 0, locked_until = NULL, last_login = ? WHERE id = ?").bind(nowIso(), inst.id),
    db
      .prepare("INSERT INTO ml_sessions (token_hash, instructor_id, device_id, created, expires) VALUES (?, ?, ?, ?, ?)")
      .bind(await sha256(token), inst.id, device.id, nowIso(), expires),
    db.prepare("DELETE FROM ml_sessions WHERE expires < ?").bind(nowIso()),
  ]);
  setSessionCookie(token);
  return { ok: true, mustChange: !!inst.must_change, device: device.status };
}

export interface Access {
  /** Allowed to open games right now. */
  canPlay: boolean;
  /** Why not, for the instructor (never shown to children). */
  reason?: "signin" | "device_pending" | "device_revoked" | "licence_off" | "must_change" | "not_configured";
  owner: boolean;
  instructor?: Pick<Instructor, "id" | "name" | "email" | "must_change">;
  org?: Pick<Org, "id" | "name" | "expires">;
  device?: Pick<Device, "id" | "label" | "status">;
  sessionHash?: string;
}

/** The single access check used by every Motion Lab route. */
export async function resolveAccess(): Promise<Access> {
  const owner = await isOwner();
  const db = getMotionDb();
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (!db || !token) {
    if (owner) return { canPlay: true, owner };
    return { canPlay: false, owner, reason: db ? "signin" : "not_configured" };
  }
  await ensureSchema(db);
  const sessionHash = await sha256(token);
  const row = await db
    .prepare(
      `SELECT s.expires AS s_expires,
              i.id AS i_id, i.name AS i_name, i.email AS i_email, i.active AS i_active, i.must_change AS i_must,
              o.id AS o_id, o.name AS o_name, o.active AS o_active, o.starts AS o_starts, o.expires AS o_expires, o.device_seats AS o_seats,
              d.id AS d_id, d.label AS d_label, d.status AS d_status, d.org_id AS d_org
         FROM ml_sessions s
         JOIN ml_instructors i ON i.id = s.instructor_id
         JOIN ml_orgs o ON o.id = i.org_id
         JOIN ml_devices d ON d.id = s.device_id
        WHERE s.token_hash = ?`,
    )
    .bind(sessionHash)
    .first<Record<string, string | number>>();
  if (!row || String(row.s_expires) < nowIso() || !row.i_active) {
    if (owner) return { canPlay: true, owner };
    return { canPlay: false, owner, reason: "signin" };
  }
  const org = {
    id: String(row.o_id),
    name: String(row.o_name),
    active: Number(row.o_active),
    starts: String(row.o_starts),
    expires: String(row.o_expires),
  };
  const access: Access = {
    canPlay: false,
    owner,
    sessionHash,
    instructor: { id: String(row.i_id), name: String(row.i_name), email: String(row.i_email), must_change: Number(row.i_must) },
    org: { id: org.id, name: org.name, expires: org.expires },
    device: { id: String(row.d_id), label: String(row.d_label), status: row.d_status as Device["status"] },
  };
  await db.prepare("UPDATE ml_devices SET last_seen = ? WHERE id = ?").bind(nowIso(), access.device!.id).run();
  if (owner) return { ...access, canPlay: true };
  if (row.i_must) return { ...access, reason: "must_change" };
  if (!orgLive({ ...org, device_seats: Number(row.o_seats), created: "" } as Org)) return { ...access, reason: "licence_off" };
  if (row.d_org !== row.o_id || row.d_status === "revoked") return { ...access, reason: "device_revoked" };
  if (row.d_status !== "approved") return { ...access, reason: "device_pending" };
  return { ...access, canPlay: true };
}

export async function logout() {
  const db = getMotionDb();
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (db && token) {
    await ensureSchema(db);
    await db.prepare("DELETE FROM ml_sessions WHERE token_hash = ?").bind(await sha256(token)).run();
  }
  clearSessionCookie();
}
