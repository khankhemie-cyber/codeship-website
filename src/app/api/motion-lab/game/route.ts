import { cookies } from "next/headers";
import { INSTRUCTOR_COOKIE, isInstructor } from "@/lib/quizzes";
import { decryptGame, encryptedGamePath, getMotionGame, issueLicence } from "@/lib/motionlab";
import { fetchAsset } from "@/lib/motionlabAssets";

export const runtime = "edge";

const POSE_MODEL_GOOGLE =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

const noStore = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow, noarchive" };

/** Hands a signed-in instructor one game and a short licence. Nothing here is cached or public. */
export async function GET(request: Request) {
  const game = getMotionGame(new URL(request.url).searchParams.get("id"));
  if (!game || !game.ready) return Response.json({ ok: false }, { status: 404, headers: noStore });
  if (!(await isInstructor(cookies().get(INSTRUCTOR_COOKIE)?.value))) {
    return Response.json({ ok: false, error: "signin" }, { status: 401, headers: noStore });
  }
  try {
    const [enc, ver] = await Promise.all([
      fetchAsset(encryptedGamePath(game.id), request.url),
      fetchAsset("/motion-lab/vendor/versions.json", request.url),
    ]);
    if (!enc.ok || !ver.ok) throw new Error(`assets: ${enc.status} ${ver.status}`);
    const versions = (await ver.json()) as { three: string; mediapipe: string };
    const lic = await issueLicence();
    if (!lic) throw new Error("QUIZ_INSTRUCTOR_PASSWORD is not set");
    const config = {
      mediapipe: `/motion-lab/vendor/${versions.mediapipe}`,
      model: "/motion-lab/models/pose_landmarker_lite.task",
      modelFallback: POSE_MODEL_GOOGLE,
      // An invisible mark so a leaked copy can be traced to its session.
      mark: lic.licence.slice(-12),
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
