import { askDNotifierAI } from "@/lib/llm";

export const runtime = "nodejs";

const MODE_INSTRUCTIONS = {
  sop: "Write a compelling, authentic 3-paragraph Statement of Purpose / Motivation Letter tailored specifically to this opportunity and the student's actual degree, skills, and goals. Avoid generic filler.",
  cv_tailor:
    "Write a COMPLETE, ATS-ready tailored CV / Resume ready to export as PDF or Word (.docx) for this specific opportunity. Use clean Markdown headings (## Professional Summary, ## Education, ## Technical Skills, ## Tailored Experience & Projects, ## Key Highlights & Alignment). Ground every section in the student's real profile and CV summary; use [bracketed placeholders] only for missing personal info like phone/GitHub.",
  email:
    "Draft a concise, respectful cold email (with Subject line) to the professor, program coordinator, or hiring manager for this opportunity, referencing the student's concrete background.",
  checklist:
    "Create a clear, step-by-step application preparation plan and document checklist tailored to this opportunity's deadline and eligibility.",
};

function buildFallbackDraft(mode, profile, item, lang) {
  const name = profile?.name || "[Your Full Name]";
  const degree = profile?.degree || "Undergraduate Student";
  const city = profile?.city || "Pakistan";
  const skills = profile?.skills || "Python, SQL, Problem Solving";
  const isUrdu = lang === "ur";

  if (mode === "email") {
    return `Subject: Application Inquiry — ${item.title} (${degree})\n\nDear ${item.org} Team,\n\nI am ${name}, a ${degree} student based in ${city} with hands-on skills in ${skills}. I am very interested in ${item.title} (${item.city || item.country || "Global"}) and would appreciate confirming if my profile aligns with your upcoming cohort.\n\nI have attached my tailored CV for your review. Thank you for your time and consideration.\n\nBest regards,\n${name}`;
  }

  if (mode === "cv_tailor") {
    return [
      `# ${name}`,
      `${city} | [Email Address] | [GitHub / LinkedIn URL]`,
      "",
      "## Professional Summary",
      `Motivated ${degree} candidate targeting ${item.title} at ${item.org}. Skilled in ${skills} with a focus on delivering measurable academic and software engineering results.`,
      "",
      "## Education",
      `- **${degree}** — [University Name], ${city}${profile?.cgpa ? ` | CGPA: ${profile.cgpa}` : ""}`,
      "",
      "## Technical Skills",
      `- ${skills}`,
      "",
      "## Tailored Experience & Projects",
      `- **Applied Project aligned with ${item.org}:** Built and tested an end-to-end solution using ${skills}, demonstrating readiness for ${item.title}.`,
      `- **Team Engineering / Research Work:** Collaborated on modular architecture, documentation, and quantitative evaluation.`,
      "",
      "## Application Alignment Notes",
      `- Verify required documents before ${item.deadline}: ${(item.requirements || ["CV", "Transcript"]).join(", ")}.`,
    ].join("\n");
  }

  if (mode === "checklist") {
    const reqs =
      Array.isArray(item.requirements) && item.requirements.length > 0
        ? item.requirements
        : ["Updated CV", "Academic Transcript", "Motivation Letter", "Official Portal Submission"];
    return `## Application Checklist — ${item.title}\nDeadline: **${item.deadline}**\n\n${reqs
      .map((r, i) => `${i + 1}. **${r}** — Prepare, proofread, and export as PDF.`)
      .join("\n")}\n\n- Submit at least 48 hours early via: ${item.url}`;
  }

  return isUrdu
    ? `## Statement of Purpose — ${item.title}\n\nMain ${degree} ka student hoon aur meri core skills ${skills} hain. ${item.org} ki ${item.title} mere career goals ke bilkul mutabiq hai kyunke yeh mujhe practical aur global exposure degi.\n\nApne academic projects ke zariye maine real-world problems solve ki hain aur main is opportunity mein full dedication ke sath contribute karna chahta hoon.`
    : `## Statement of Purpose — ${item.title}\n\nAs a ${degree} candidate with practical skills in ${skills}, I am excited to apply for ${item.title} at ${item.org}. This opportunity directly aligns with my goal of applying my technical foundation to high-impact projects.\n\nThrough my coursework and hands-on work in ${skills}, I have developed strong problem-solving habits and the discipline required to thrive in ${item.org}'s environment. I look forward to contributing meaningfully and growing through this program.`;
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => null);
    const profile = body?.profile || {};
    const item = body?.item;
    const mode = MODE_INSTRUCTIONS[body?.mode] ? body.mode : "sop";
    const lang = body?.lang === "ur" ? "ur" : "en";

    if (!item || !item.title) {
      return Response.json(
        { ok: false, error: "An opportunity item is required." },
        { status: 400 }
      );
    }

    const langLine =
      lang === "ur"
        ? "LANGUAGE RULE (STRICT): Write strictly in clear Roman Urdu (Urdu in Latin script) so the student can understand easily; keep formal section headings clear."
        : "LANGUAGE RULE (STRICT): Write strictly in clear, crisp professional English ONLY. Do NOT include any Urdu or Roman Urdu.";

    const prompt = [
      "You are TALAASH AI Application Copilot.",
      MODE_INSTRUCTIONS[mode],
      langLine,
      "Do NOT invent fake GPA, fake publications, or fake awards not present in the student profile. Use [bracketed placeholders] if a detail is missing.",
      "",
      "Student Profile:",
      JSON.stringify(profile),
      "",
      "Target Opportunity:",
      JSON.stringify({
        title: item.title,
        type: item.type,
        org: item.org,
        city: item.city,
        country: item.country,
        deadline: item.deadline,
        eligibility: item.eligibility,
        requirements: item.requirements,
        summary: item.summary,
      }),
    ].join("\n");

    try {
      const content = await askDNotifierAI(prompt, 16000);
      return Response.json({ ok: true, source: "ai", content }, { status: 200 });
    } catch (err) {
      console.error("[/api/copilot] AI failed, using fallback:", err?.message || err);
      const content = buildFallbackDraft(mode, profile, item, lang);
      return Response.json({ ok: true, source: "fallback", content }, { status: 200 });
    }
  } catch (err) {
    console.error("[/api/copilot] Error:", err);
    return Response.json(
      { ok: false, error: "Failed to generate copilot draft." },
      { status: 500 }
    );
  }
}
