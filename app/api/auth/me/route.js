import { getSessionUser, readCookieFromRequest } from "@/lib/db";

export const runtime = "nodejs";

export async function GET(request) {
  const token = readCookieFromRequest(request);
  const user = getSessionUser(token);
  return Response.json({ ok: true, user: user || null }, { status: 200 });
}
