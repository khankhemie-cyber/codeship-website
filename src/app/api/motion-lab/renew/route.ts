import { cookies } from "next/headers";
import { INSTRUCTOR_COOKIE, isInstructor } from "@/lib/quizzes";
import { issueLicence, licenceValid } from "@/lib/motionlab";

export const runtime = "edge";

/** Renews a game licence while the instructor is still signed in and the old licence has not run out. */
export async function POST(request: Request) {
  const headers = { "Cache-Control": "private, no-store" };
  try {
    const { licence } = (await request.json()) as { licence?: string };
    if (!(await isInstructor(cookies().get(INSTRUCTOR_COOKIE)?.value)) || !(await licenceValid(licence))) {
      return Response.json({ ok: false }, { status: 401, headers });
    }
    const lic = await issueLicence();
    if (!lic) return Response.json({ ok: false }, { status: 500, headers });
    return Response.json({ ok: true, ...lic }, { headers });
  } catch {
    return Response.json({ ok: false }, { status: 400, headers });
  }
}
