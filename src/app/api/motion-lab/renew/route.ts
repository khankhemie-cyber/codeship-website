import { resolveAccess } from "@/lib/motionlab/auth";
import { getMotionDb, nowIso } from "@/lib/motionlab/db";
import { checkLicence, issueLicence } from "@/lib/motionlab/games";

export const runtime = "edge";

/** Renews a game licence only if every access check still passes (licence, instructor, device, session). */
export async function POST(request: Request) {
  const headers = { "Cache-Control": "private, no-store" };
  try {
    const { licence } = (await request.json()) as { licence?: unknown };
    const access = await resolveAccess();
    const session = access.sessionHash ?? "owner";
    const usage = access.canPlay ? await checkLicence(licence, session) : null;
    if (!usage) return Response.json({ ok: false, error: access.reason ?? "licence" }, { status: 401, headers });
    const db = getMotionDb();
    if (db && access.instructor) await db.prepare("UPDATE ml_usage SET last_seen = ? WHERE id = ?").bind(nowIso(), usage).run();
    return Response.json({ ok: true, ...(await issueLicence(usage, session)) }, { headers });
  } catch {
    return Response.json({ ok: false }, { status: 400, headers });
  }
}
