import { cookies } from "next/headers";
import { hashPassword, SESSION_COOKIE, sha256, validPassword } from "@/lib/motionlab/auth";
import { ensureSchema, getMotionDb, type Instructor } from "@/lib/motionlab/db";
import { safeEqual } from "@/lib/workbooks";

export const runtime = "edge";

const H = { "Cache-Control": "private, no-store" };

/** A signed-in instructor changes their own password. Body: { current, next }. */
export async function POST(request: Request) {
  const db = getMotionDb();
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (!db || !token) return Response.json({ ok: false }, { status: 401, headers: H });
  try {
    await ensureSchema(db);
    const { current, next } = (await request.json()) as Record<string, unknown>;
    if (typeof current !== "string" || !validPassword(next)) {
      return Response.json({ ok: false, error: "weak" }, { status: 400, headers: H });
    }
    const inst = await db
      .prepare("SELECT i.* FROM ml_sessions s JOIN ml_instructors i ON i.id = s.instructor_id WHERE s.token_hash = ? AND s.expires > ?")
      .bind(await sha256(token), new Date().toISOString())
      .first<Instructor>();
    if (!inst) return Response.json({ ok: false }, { status: 401, headers: H });
    const check = await hashPassword(current, inst.pw_salt, inst.pw_iter);
    if (!safeEqual(check.hash, inst.pw_hash)) return Response.json({ ok: false, error: "current" }, { status: 401, headers: H });
    const fresh = await hashPassword(next);
    await db
      .prepare("UPDATE ml_instructors SET pw_hash = ?, pw_salt = ?, pw_iter = ?, must_change = 0 WHERE id = ?")
      .bind(fresh.hash, fresh.salt, fresh.iterations, inst.id)
      .run();
    return Response.json({ ok: true }, { headers: H });
  } catch {
    return Response.json({ ok: false }, { status: 400, headers: H });
  }
}
