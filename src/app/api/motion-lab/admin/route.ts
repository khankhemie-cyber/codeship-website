import { hashPassword, isOwner, tempPassword } from "@/lib/motionlab/auth";
import { ensureSchema, getMotionDb, newId, nowIso, type D1Database } from "@/lib/motionlab/db";

export const runtime = "edge";

const H = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow, noarchive" };
const fail = (error: string, status = 400) => Response.json({ ok: false, error }, { status, headers: H });
const isDate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

async function overview(db: D1Database) {
  const since = new Date(Date.now() - 30 * 86400_000).toISOString();
  const [orgs, instructors, devices, usage] = await Promise.all([
    db.prepare("SELECT id, name, device_seats, starts, expires, active, created FROM ml_orgs ORDER BY name").all(),
    db
      .prepare("SELECT id, org_id, email, name, active, must_change, created, last_login FROM ml_instructors ORDER BY name")
      .all(),
    db
      .prepare(
        "SELECT d.id, d.org_id, d.label, d.status, d.created, d.approved_at, d.last_seen, i.name AS instructor FROM ml_devices d LEFT JOIN ml_instructors i ON i.id = d.instructor_id WHERE d.status != 'revoked' ORDER BY d.status DESC, d.created DESC",
      )
      .all(),
    db
      .prepare(
        "SELECT org_id, game, COUNT(*) AS sessions, CAST(SUM((julianday(last_seen) - julianday(started)) * 1440) AS INTEGER) AS minutes FROM ml_usage WHERE started >= ? GROUP BY org_id, game ORDER BY org_id, game",
      )
      .bind(since)
      .all(),
  ]);
  return { orgs: orgs.results, instructors: instructors.results, devices: devices.results, usage: usage.results };
}

/** Owner only: everything on the admin screen. */
export async function GET() {
  if (!(await isOwner())) return fail("signin", 401);
  const db = getMotionDb();
  if (!db) return fail("not_configured", 500);
  await ensureSchema(db);
  return Response.json({ ok: true, ...(await overview(db)) }, { headers: H });
}

/** Owner only: one change at a time. Body: { action, ...fields }. */
export async function POST(request: Request) {
  if (!(await isOwner())) return fail("signin", 401);
  const db = getMotionDb();
  if (!db) return fail("not_configured", 500);
  await ensureSchema(db);
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return fail("bad_request");
  }
  const id = text(body.id, 40);
  let extra: Record<string, unknown> = {};

  switch (body.action) {
    case "saveOrg": {
      const name = text(body.name, 80);
      const seats = Number(body.device_seats);
      if (!name || !Number.isInteger(seats) || seats < 1 || seats > 100 || !isDate(body.starts) || !isDate(body.expires) || body.starts > body.expires) {
        return fail("org_fields");
      }
      const active = body.active === false ? 0 : 1;
      if (id) {
        const used = await db
          .prepare("SELECT COUNT(*) AS n FROM ml_devices WHERE org_id = ? AND status = 'approved'")
          .bind(id)
          .first<{ n: number }>();
        if ((used?.n ?? 0) > seats) return fail("seats_below_approved");
        await db
          .prepare("UPDATE ml_orgs SET name = ?, device_seats = ?, starts = ?, expires = ?, active = ? WHERE id = ?")
          .bind(name, seats, body.starts, body.expires, active, id)
          .run();
      } else {
        await db
          .prepare("INSERT INTO ml_orgs (id, name, device_seats, starts, expires, active, created) VALUES (?, ?, ?, ?, ?, ?, ?)")
          .bind(newId("org"), name, seats, body.starts, body.expires, active, nowIso())
          .run();
      }
      break;
    }
    case "addInstructor": {
      const email = text(body.email, 200).toLowerCase();
      const name = text(body.name, 80);
      const org = text(body.org_id, 40);
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !name) return fail("instructor_fields");
      if (!(await db.prepare("SELECT id FROM ml_orgs WHERE id = ?").bind(org).first())) return fail("org_missing");
      if (await db.prepare("SELECT id FROM ml_instructors WHERE email = ?").bind(email).first()) return fail("email_taken");
      const temp = tempPassword();
      const pw = await hashPassword(temp);
      await db
        .prepare(
          "INSERT INTO ml_instructors (id, org_id, email, name, pw_hash, pw_salt, pw_iter, must_change, active, created) VALUES (?, ?, ?, ?, ?, ?, ?, 1, 1, ?)",
        )
        .bind(newId("ins"), org, email, name, pw.hash, pw.salt, pw.iterations, nowIso())
        .run();
      extra = { tempPassword: temp };
      break;
    }
    case "resetPassword": {
      const temp = tempPassword();
      const pw = await hashPassword(temp);
      await db.batch([
        db
          .prepare("UPDATE ml_instructors SET pw_hash = ?, pw_salt = ?, pw_iter = ?, must_change = 1, failed = 0, locked_until = NULL WHERE id = ?")
          .bind(pw.hash, pw.salt, pw.iterations, id),
        db.prepare("DELETE FROM ml_sessions WHERE instructor_id = ?").bind(id),
      ]);
      extra = { tempPassword: temp };
      break;
    }
    case "setInstructorActive": {
      const active = body.active ? 1 : 0;
      const stmts = [db.prepare("UPDATE ml_instructors SET active = ? WHERE id = ?").bind(active, id)];
      if (!active) stmts.push(db.prepare("DELETE FROM ml_sessions WHERE instructor_id = ?").bind(id));
      await db.batch(stmts);
      break;
    }
    case "approveDevice": {
      const dev = await db.prepare("SELECT org_id FROM ml_devices WHERE id = ?").bind(id).first<{ org_id: string }>();
      if (!dev) return fail("device_missing");
      const seats = await db
        .prepare(
          "SELECT o.device_seats AS seats, (SELECT COUNT(*) FROM ml_devices WHERE org_id = o.id AND status = 'approved') AS used FROM ml_orgs o WHERE o.id = ?",
        )
        .bind(dev.org_id)
        .first<{ seats: number; used: number }>();
      if (!seats || seats.used >= seats.seats) return fail("seats_full");
      await db.prepare("UPDATE ml_devices SET status = 'approved', approved_at = ? WHERE id = ?").bind(nowIso(), id).run();
      break;
    }
    case "revokeDevice": {
      await db.batch([
        db.prepare("UPDATE ml_devices SET status = 'revoked' WHERE id = ?").bind(id),
        db.prepare("DELETE FROM ml_sessions WHERE device_id = ?").bind(id),
      ]);
      break;
    }
    case "renameDevice": {
      const label = text(body.label, 60);
      if (!label) return fail("label");
      await db.prepare("UPDATE ml_devices SET label = ? WHERE id = ?").bind(label, id).run();
      break;
    }
    default:
      return fail("unknown_action");
  }
  return Response.json({ ok: true, ...extra, ...(await overview(db)) }, { headers: H });
}
