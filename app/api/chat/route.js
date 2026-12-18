import items from "@/data/items.json";
import { isOpen } from "@/lib/fallback";
import { askDNotifierAI } from "@/lib/llm";

export const runtime = "nodejs";

export async function POST(request) {
  try {
    const body = await request.json().catch(() => null);
    const message = typeof body?.message === "string" ? body.message.trim() : "";
    const profile = body?.profile || {};
    const lang = body?.lang === "ur" ? "ur" : "en";

    if (!message) {
      return Response.json(
        { ok: false, error: "Please enter a question." },
        { status: 400 }
      );
    }

    const openSample = items
      .filter(isOpen)
      .slice(0, 12)
      .map((i) => `${i.title} (${i.type}, ${i.country || i.city}, deadline ${i.deadline})`)
      .join("; ");

    const prompt = [
      "You are Talash AI Career Assistant inside a student opportunity dashboard.",
      lang === "ur"
        ? "LANGUAGE RULE (STRICT): Reply concisely in 2-3 helpful sentences strictly in natural Roman Urdu (Urdu written in Latin script). Keep technical names in English."
        : "LANGUAGE RULE (STRICT): Reply concisely in 2-3 helpful sentences strictly in clear English ONLY. Do NOT use Urdu or Roman Urdu.",
      "Recommend concrete next steps (e.g., uploading CV, opening AI Copilot, or checking specific matching opportunities from the catalog below).",
      "",
      `Student Profile: ${JSON.stringify(profile)}`,
      `Catalog snapshot: ${openSample}`,
      `Student asks: ${message}`,
    ].join("\n");

    try {
      const reply = await askDNotifierAI(prompt, 12000);
      return Response.json({ ok: true, source: "ai", reply }, { status: 200 });
    } catch (err) {
      console.error("[/api/chat] AI failed:", err?.message || err);
      const fallbackReply =
        lang === "ur"
          ? "Main aap ki madad kar sakta hoon! Apna CV upload karein ya Discover & Match tab mein ja kar scholarships, internships aur conferences explore karein."
          : "I can help you find matching scholarships, global internships, and conferences! Try uploading your CV on Discover & Match or open AI Copilot to draft your tailored resume and SOP.";
      return Response.json(
        { ok: true, source: "fallback", reply: fallbackReply },
        { status: 200 }
      );
    }
  } catch (err) {
    console.error("[/api/chat] Error:", err);
    return Response.json(
      { ok: false, error: "Assistant failed to reply." },
      { status: 500 }
    );
  }
}
