import { cookies } from "next/headers";
import { INSTRUCTOR_COOKIE, isInstructor } from "@/lib/quizzes";

export const runtime = "edge";

/** Lets the Motion Lab page know whether this browser has an instructor signed in. */
export async function GET() {
  const ok = await isInstructor(cookies().get(INSTRUCTOR_COOKIE)?.value);
  return Response.json({ ok }, { headers: { "Cache-Control": "private, no-store" } });
}
