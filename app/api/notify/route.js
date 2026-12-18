import { send } from "@/lib/denotifier";

export const runtime = "nodejs";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request) {
  try {
    const body = await request.json().catch(() => null);
    const email = typeof body?.email === "string" ? body.email.trim() : "";
    const results = body?.results;
    const profile =
      body?.profile && typeof body.profile === "object" ? body.profile : undefined;

    if (!EMAIL_REGEX.test(email) || !Array.isArray(results)) {
      return Response.json(
        { ok: false, error: "Valid email and results array are required." },
        { status: 400 }
      );
    }

    const outcome = await send({ results, email, profile });
    return Response.json(outcome, { status: 200 });
  } catch (err) {
    console.error("[/api/notify] Error:", err);
    return Response.json(
      { ok: false, error: "Failed to process notification request." },
      { status: 500 }
    );
  }
}
