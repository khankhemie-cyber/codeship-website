import { logout } from "@/lib/motionlab/auth";

export const runtime = "edge";

export async function POST() {
  await logout();
  return Response.json({ ok: true }, { headers: { "Cache-Control": "private, no-store" } });
}
