/**
 * Motion Lab licensing data, in Cloudflare D1 (binding MOTION_DB).
 *
 * Stores licences (one per organisation, e.g. CODEship or a partner clinic),
 * instructor accounts, approved devices, sign-in sessions and a usage log.
 * It never stores anything about children: no names, images or body data.
 * The tables are created on first use, so a new database needs no manual step.
 */

import { getRequestContext } from "@cloudflare/next-on-pages";

export interface D1Result<T> {
  results: T[];
}
export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  run(): Promise<unknown>;
  all<T>(): Promise<D1Result<T>>;
  first<T>(): Promise<T | null>;
}
export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch(statements: D1PreparedStatement[]): Promise<unknown[]>;
}

export interface Org {
  id: string;
  name: string;
  device_seats: number;
  starts: string;
  expires: string;
  active: number;
  created: string;
}
export interface Instructor {
  id: string;
  org_id: string;
  email: string;
  name: string;
  pw_hash: string;
  pw_salt: string;
  pw_iter: number;
  must_change: number;
  active: number;
  failed: number;
  locked_until: string | null;
  created: string;
  last_login: string | null;
}
export interface Device {
  id: string;
  org_id: string;
  instructor_id: string;
  label: string;
  token_hash: string;
  status: "pending" | "approved" | "revoked";
  created: string;
  approved_at: string | null;
  last_seen: string | null;
}

export function getMotionDb(): D1Database | null {
  try {
    return (getRequestContext().env as { MOTION_DB?: D1Database }).MOTION_DB ?? null;
  } catch {
    return null;
  }
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS ml_orgs (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    device_seats INTEGER NOT NULL,
    starts TEXT NOT NULL,
    expires TEXT NOT NULL,
    active INTEGER NOT NULL DEFAULT 1,
    created TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS ml_instructors (
    id TEXT PRIMARY KEY,
    org_id TEXT NOT NULL REFERENCES ml_orgs(id),
    email TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    pw_hash TEXT NOT NULL,
    pw_salt TEXT NOT NULL,
    pw_iter INTEGER NOT NULL,
    must_change INTEGER NOT NULL DEFAULT 1,
    active INTEGER NOT NULL DEFAULT 1,
    failed INTEGER NOT NULL DEFAULT 0,
    locked_until TEXT,
    created TEXT NOT NULL,
    last_login TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS ml_devices (
    id TEXT PRIMARY KEY,
    org_id TEXT NOT NULL REFERENCES ml_orgs(id),
    instructor_id TEXT NOT NULL,
    label TEXT NOT NULL,
    token_hash TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL DEFAULT 'pending',
    created TEXT NOT NULL,
    approved_at TEXT,
    last_seen TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS ml_sessions (
    token_hash TEXT PRIMARY KEY,
    instructor_id TEXT NOT NULL,
    device_id TEXT NOT NULL,
    created TEXT NOT NULL,
    expires TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS ml_usage (
    id TEXT PRIMARY KEY,
    org_id TEXT NOT NULL,
    instructor_id TEXT NOT NULL,
    device_id TEXT NOT NULL,
    game TEXT NOT NULL,
    started TEXT NOT NULL,
    last_seen TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS ml_usage_by_org ON ml_usage (org_id, started)`,
  `CREATE INDEX IF NOT EXISTS ml_devices_by_org ON ml_devices (org_id, status)`,
];

let schemaReady: Promise<void> | null = null;

export function ensureSchema(db: D1Database) {
  schemaReady ??= (async () => {
    for (const sql of SCHEMA) await db.prepare(sql).run();
  })().catch((err) => {
    schemaReady = null;
    throw err;
  });
  return schemaReady;
}

export const nowIso = () => new Date().toISOString();

export function newId(prefix: string) {
  const b = crypto.getRandomValues(new Uint8Array(9));
  return `${prefix}_${Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("")}`;
}

/** A licence is live when it is switched on and today falls between its start and expiry dates (inclusive). */
export function orgLive(org: Org | null, now = new Date()) {
  if (!org || !org.active) return false;
  const today = now.toISOString().slice(0, 10);
  return org.starts <= today && today <= org.expires;
}
