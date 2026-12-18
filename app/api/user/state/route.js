import {
  getSessionUser,
  getUserState,
  readCookieFromRequest,
  saveUserState,
} from "@/lib/db";

export const runtime = "nodejs";

export async function GET(request) {
  const token = readCookieFromRequest(request);
  const user = getSessionUser(token);
  if (!user) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const state = getUserState(user.id);
  return Response.json({ ok: true, state: state || null }, { status: 200 });
}

export async function PUT(request) {
  const token = readCookieFromRequest(request);
  const user = getSessionUser(token);
  if (!user) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return Response.json({ ok: false, error: "Invalid state" }, { status: 400 });
  }
  const updatedAt = saveUserState(user.id, body.state || body);
  return Response.json({ ok: true, updatedAt }, { status: 200 });
}
