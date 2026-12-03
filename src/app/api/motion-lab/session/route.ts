import { resolveAccess } from "@/lib/motionlab/auth";

export const runtime = "edge";

/** What the Motion Lab page should show this browser: sign-in, a waiting message, or the games. */
export async function GET() {
  const a = await resolveAccess();
  return Response.json(
    {
      ok: a.canPlay,
      reason: a.reason ?? null,
      owner: a.owner,
      name: a.instructor?.name ?? null,
      org: a.org?.name ?? null,
      expires: a.org?.expires ?? null,
      device: a.device ? { label: a.device.label, status: a.device.status } : null,
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
