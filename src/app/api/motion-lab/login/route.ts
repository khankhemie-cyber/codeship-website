import { login } from "@/lib/motionlab/auth";
import { getMotionDb } from "@/lib/motionlab/db";

export const runtime = "edge";

const H = { "Cache-Control": "private, no-store" };

/** Instructor sign-in. Body: { email, password, device } (device = a label such as "Classroom laptop"). */
export async function POST(request: Request) {
  const db = getMotionDb();
  if (!db) return Response.json({ ok: false, error: "not_configured" }, { status: 500, headers: H });
  try {
    const { email, password, device } = (await request.json()) as Record<string, unknown>;
    if (typeof email !== "string" || typeof password !== "string" || email.length > 200 || password.length > 200) {
      return Response.json({ ok: false, error: "invalid" }, { status: 400, headers: H });
    }
    const r = await login(db, email, password, typeof device === "string" ? device : "");
    return Response.json(r, { status: r.ok ? 200 : r.error === "locked" ? 429 : 401, headers: H });
  } catch (e) {
    console.error("[motion-lab/login]", e);
    return Response.json({ ok: false, error: "invalid" }, { status: 400, headers: H });
  }
}
