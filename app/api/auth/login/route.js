import {
  authenticateUser,
  buildSessionCookieHeader,
  createSession,
} from "@/lib/db";

export const runtime = "nodejs";

export async function POST(request) {
  try {
    const body = await request.json().catch(() => null);
    const email = typeof body?.email === "string" ? body.email.trim() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!email || !password) {
      return Response.json(
        { ok: false, error: "Email and password are required." },
        { status: 400 }
      );
    }

    const user = authenticateUser({ email, password });
    if (!user) {
      return Response.json(
        { ok: false, error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const session = createSession(user.id);
    return Response.json(
      { ok: true, user },
      {
        status: 200,
        headers: {
          "Set-Cookie": buildSessionCookieHeader(session.token),
        },
      }
    );
  } catch (err) {
    console.error("[/api/auth/login] Error:", err);
    return Response.json(
      { ok: false, error: "Login failed." },
      { status: 500 }
    );
  }
}
