import { z } from "zod";
import { askDNotifierAI, stripMarkdownFences } from "@/lib/llm";

export const runtime = "nodejs";

const QuestionsSchema = z.object({
  questions: z.array(
    z.object({
      id: z.coerce.string(),
      question: z.string(),
      focus: z.string().default("General fit"),
    })
  ),
});

const EvaluationSchema = z.object({
  score: z.number().min(1).max(10),
  spokenReply: z.string().default(""),
  strengths: z.array(z.string()).default([]),
  missing: z.string().default(""),
  starRewrite: z.string().default(""),
});

function fallbackQuestions(item) {
  return {
    questions: [
      {
        id: "1",
        question: `Why are you applying for ${item.title} at ${item.org}, and how does it fit your goals?`,
        focus: "Motivation & Alignment",
      },
      {
        id: "2",
        question: `Walk us through a technical or academic project that best proves your readiness for this ${item.type}.`,
        focus: "Project Depth",
      },
      {
        id: "3",
        question: "Tell us about a difficult problem you debugged or solved under a tight deadline.",
        focus: "STAR Problem Solving",
      },
      {
        id: "4",
        question: `What is one skill gap you still want to strengthen during ${item.title}?`,
        focus: "Self-Awareness & Growth",
      },
    ],
  };
}

function fallbackEvaluation(answer) {
  const words = String(answer || "").trim().split(/\s+/).filter(Boolean).length;
  const score = words >= 45 ? 8 : words >= 20 ? 7 : 5;
  return {
    score,
    spokenReply:
      score >= 7
        ? `Good answer — I'd score that ${score} out of 10. To make it even stronger, add a concrete project metric showing your direct impact.`
        : `That's a solid start at ${score} out of 10. Try expanding your answer with a specific project example using the STAR method.`,
    strengths: [
      words >= 20 ? "Clear and direct response addressing the prompt." : "Concise starting point.",
      "Shows motivation to engage with the opportunity.",
    ],
    missing:
      "Add a concrete project example with measurable results (Situation, Task, Action, Result).",
    starRewrite:
      "Situation: In my university capstone project, we faced a key performance bottleneck. Task: I was responsible for redesigning the core pipeline. Action: Using Python and SQL, I profiled the workflow and implemented a cleaner modular architecture. Result: We cut processing time by 40% and delivered ahead of schedule — the exact rigor I will bring to this program.",
  };
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => null);
    const action = body?.action === "evaluate" ? "evaluate" : "questions";
    const profile = body?.profile || {};
    const item = body?.item;
    const lang = body?.lang === "ur" ? "ur" : "en";

    if (!item || !item.title) {
      return Response.json(
        { ok: false, error: "An opportunity item is required." },
        { status: 400 }
      );
    }

    if (action === "questions") {
      const prompt = [
        "You are an expert voice interviewer for global scholarships, internships, conferences, and research fellowships.",
        "Generate 4 realistic, conversational, specific interview questions for this opportunity and student profile.",
        "Keep each question crisp and natural to speak aloud (1-2 sentences).",
        'Return ONLY valid JSON: { "questions": [{ "id": "1", "question": "...", "focus": "..." }] }',
        "",
        "Student Profile:",
        JSON.stringify(profile),
        "",
        "Opportunity:",
        JSON.stringify({
          title: item.title,
          type: item.type,
          org: item.org,
          eligibility: item.eligibility,
          summary: item.summary,
        }),
      ].join("\n");

      try {
        const raw = await askDNotifierAI(prompt, 14000);
        const parsed = QuestionsSchema.parse(JSON.parse(stripMarkdownFences(raw)));
        return Response.json({ ok: true, source: "ai", ...parsed }, { status: 200 });
      } catch (err) {
        console.error("[/api/interview] questions AI failed:", err?.message || err);
        return Response.json(
          { ok: true, source: "fallback", ...fallbackQuestions(item) },
          { status: 200 }
        );
      }
    }

    const question = typeof body?.question === "string" ? body.question : "";
    const answer = typeof body?.answer === "string" ? body.answer.trim() : "";
    if (!answer) {
      return Response.json(
        { ok: false, error: "Please provide an answer to evaluate." },
        { status: 400 }
      );
    }

    const evalPrompt = [
      "You are TALAASH AI's Live Voice Interview Coach.",
      "Evaluate the student's spoken or typed interview answer for the target opportunity.",
      `Respond in ${lang === "ur" ? "Roman Urdu (keep STAR labels clear)" : "English"}.`,
      'Return ONLY valid JSON: { "score": number (1-10), "spokenReply": "2 natural conversational sentences to speak aloud as immediate warm coaching feedback", "strengths": string[], "missing": string, "starRewrite": string }',
      "",
      `Opportunity: ${item.title} at ${item.org}`,
      `Question: ${question}`,
      `Student Answer: ${answer}`,
      `Student Profile: ${JSON.stringify(profile)}`,
    ].join("\n");

    try {
      const raw = await askDNotifierAI(evalPrompt, 14000);
      const parsed = EvaluationSchema.parse(JSON.parse(stripMarkdownFences(raw)));
      if (!parsed.spokenReply) {
        parsed.spokenReply = `Nice effort — I'd give that ${parsed.score} out of 10. ${parsed.missing || "Keep building on your concrete project impact."}`;
      }
      return Response.json({ ok: true, source: "ai", evaluation: parsed }, { status: 200 });
    } catch (err) {
      console.error("[/api/interview] evaluate AI failed:", err?.message || err);
      return Response.json(
        { ok: true, source: "fallback", evaluation: fallbackEvaluation(answer) },
        { status: 200 }
      );
    }
  } catch (err) {
    console.error("[/api/interview] Error:", err);
    return Response.json({ ok: false, error: "Interview simulator failed." }, { status: 500 });
  }
}
