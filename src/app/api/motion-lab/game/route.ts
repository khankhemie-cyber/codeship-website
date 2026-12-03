import { resolveAccess } from "@/lib/motionlab/auth";
import { getMotionDb, newId, nowIso } from "@/lib/motionlab/db";
import { decryptGame, encryptedGamePath, getMotionGame, issueLicence } from "@/lib/motionlab/games";
import { fetchAsset } from "@/lib/motionlab/assets";

export const runtime = "edge";

const POSE_MODEL_GOOGLE =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

const noStore = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow, noarchive" };

/** Hands one game and a short licence to a signed-in instructor on an approved device. Nothing here is cached or public. */
export async function GET(request: Request) {
  const game = getMotionGame(new URL(request.url).searchParams.get("id"));
  if (!game || !game.ready) return Response.json({ ok: false }, { status: 404, headers: noStore });
  const access = await resolveAccess();
  if (!access.canPlay) return Response.json({ ok: false, error: access.reason }, { status: 401, headers: noStore });
  try {
    const [enc, ver] = await Promise.all([
      fetchAsset(encryptedGamePath(game.id), request.url),
      fetchAsset("/motion-lab/vendor/versions.json", request.url),
    ]);
    if (!enc.ok || !ver.ok) throw new Error(`assets: ${enc.status} ${ver.status}`);
    const versions = (await ver.json()) as { three: string; mediapipe: string };

    // One usage row per game opened: who, which licence, which laptop, which game. Nothing about children.
    const usage = newId("use");
    const db = getMotionDb();
    if (db && access.instructor && access.org && access.device) {
      await db
        .prepare("INSERT INTO ml_usage (id, org_id, instructor_id, device_id, game, started, last_seen) VALUES (?, ?, ?, ?, ?, ?, ?)")
        .bind(usage, access.org.id, access.instructor.id, access.device.id, game.id, nowIso(), nowIso())
        .run();
    }
    const lic = await issueLicence(usage, access.sessionHash ?? "owner");
    const config = {
      mediapipe: `/motion-lab/vendor/${versions.mediapipe}`,
      model: "/motion-lab/models/pose_landmarker_lite.task",
      modelFallback: POSE_MODEL_GOOGLE,
      // An invisible mark so a leaked copy can be traced to its session.
      mark: usage,
    };
    const html = (await decryptGame(game.id, await enc.arrayBuffer()))
      .replaceAll("%%THREE%%", `/motion-lab/vendor/${versions.three}`)
      .replace("%%CONFIG%%", JSON.stringify(config));
    return Response.json({ ok: true, html, ...lic }, { headers: noStore });
  } catch (e) {
    console.error("[motion-lab/game]", e);
    return Response.json({ ok: false, error: "not_configured" }, { status: 500, headers: noStore });
  }
}
