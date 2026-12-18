import {
  buildSessionCookieHeader,
  deleteSession,
  readCookieFromRequest,
} from "@/lib/db";

export const runtime = "nodejs";

export async function POST(request) {
  const token = readCookieFromRequest(request);
  if (token) {
    deleteSession(token);
  }
  return Response.json(
    { ok: true },
    {
      status: 200,
      headers: {
        "Set-Cookie": buildSessionCookieHeader("", 0),
      },
    }
  );
}
