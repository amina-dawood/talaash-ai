import {
  buildSessionCookieHeader,
  createSession,
  createUser,
} from "@/lib/db";

export const runtime = "nodejs";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request) {
  try {
    const body = await request.json().catch(() => null);
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const email = typeof body?.email === "string" ? body.email.trim() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (name.length < 2) {
      return Response.json(
        { ok: false, error: "Please enter your name (at least 2 characters)." },
        { status: 400 }
      );
    }
    if (!EMAIL_RE.test(email)) {
      return Response.json(
        { ok: false, error: "Please enter a valid email address." },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return Response.json(
        { ok: false, error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const user = createUser({ name, email, password });
    const session = createSession(user.id);

    return Response.json(
      { ok: true, user },
      {
        status: 201,
        headers: {
          "Set-Cookie": buildSessionCookieHeader(session.token),
        },
      }
    );
  } catch (err) {
    const message = err?.message || "Registration failed.";
    const status = message.includes("already exists") ? 409 : 500;
    return Response.json({ ok: false, error: message }, { status });
  }
}
