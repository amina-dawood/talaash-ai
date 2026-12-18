import { extractText } from "unpdf";
import { z } from "zod";
import { askDNotifierAI, stripMarkdownFences } from "@/lib/llm";

export const runtime = "nodejs";

const CvAnalysisSchema = z.object({
  degree: z.string().default(""),
  city: z.string().default(""),
  cgpa: z.string().default(""),
  ielts: z.string().default(""),
  skills: z.array(z.string()).default([]),
  interests: z.string().default(""),
  summary: z.string().default(""),
  readinessScore: z.number().min(0).max(100).default(70),
  strengths: z.array(z.string()).default([]),
  missing: z.array(z.string()).default([]),
  suggestions: z.array(z.string()).default([]),
});

const KNOWN_SKILLS = [
  "Python",
  "JavaScript",
  "TypeScript",
  "React",
  "Next.js",
  "Node.js",
  "SQL",
  "PostgreSQL",
  "MySQL",
  "MongoDB",
  "PyTorch",
  "TensorFlow",
  "Machine Learning",
  "Deep Learning",
  "NLP",
  "Computer Vision",
  "Docker",
  "Linux",
  "Git",
  "Django",
  "FastAPI",
  "Java",
  "C++",
  "C#",
  "Flutter",
  "Data Analysis",
  "Power BI",
  "Excel",
  "Cloud",
  "AWS",
  "HTML",
  "CSS",
  "Tailwind",
];

const PLACEHOLDER_RE =
  /^(not provided|n\/a|na|none|unknown|null|undefined|-+|not mentioned|not specified)$/i;

function cleanField(val) {
  const s = String(val || "").trim();
  if (!s || PLACEHOLDER_RE.test(s)) return "";
  return s;
}

function sanitizeAnalysis(raw) {
  return {
    degree: cleanField(raw.degree),
    city: cleanField(raw.city),
    cgpa: cleanField(raw.cgpa),
    ielts: cleanField(raw.ielts),
    skills: Array.isArray(raw.skills)
      ? raw.skills.map(cleanField).filter(Boolean).slice(0, 12)
      : [],
    interests: cleanField(raw.interests),
    summary: cleanField(raw.summary),
    readinessScore: Math.max(
      0,
      Math.min(100, Math.round(Number(raw.readinessScore) || 0))
    ),
    strengths: Array.isArray(raw.strengths)
      ? raw.strengths.map(cleanField).filter(Boolean).slice(0, 4)
      : [],
    missing: Array.isArray(raw.missing)
      ? raw.missing.map(cleanField).filter(Boolean).slice(0, 4)
      : [],
    suggestions: Array.isArray(raw.suggestions)
      ? raw.suggestions.map(cleanField).filter(Boolean).slice(0, 4)
      : [],
  };
}

function fallbackAnalyzeCv(cvText) {
  const text = String(cvText || "");
  const lower = text.toLowerCase();

  const degreeMatch = text.match(
    /\b(BS|B\.S\.|BSc|BE|B\.E\.|MS|M\.S\.|MSc|MPhil|BBA|MBA|PhD|Bachelor(?:'s)?|Master(?:'s)?)\s+(?:of\s+|in\s+)?([A-Za-z &/]{3,45})/i
  );
  const degree = degreeMatch
    ? `${degreeMatch[1]} ${degreeMatch[2].replace(/\s+/g, " ").trim()}`
    : "";

  const cities = [
    "Lahore",
    "Karachi",
    "Islamabad",
    "Rawalpindi",
    "Peshawar",
    "Faisalabad",
    "Multan",
    "Quetta",
    "Sialkot",
    "Gujranwala",
  ];
  const city = cities.find((c) => lower.includes(c.toLowerCase())) || "";

  const cgpaMatch = text.match(/(?:cgpa|gpa)\s*[:\-]?\s*([0-4]\.\d{1,2})/i);
  const cgpa = cgpaMatch ? cgpaMatch[1] : "";

  const ieltsMatch = text.match(/(?:ielts|toefl)\s*[:\-]?\s*([0-9.]+)/i);
  const ielts = ieltsMatch ? `IELTS/TOEFL ${ieltsMatch[1]}` : "";

  const skills = KNOWN_SKILLS.filter((s) => lower.includes(s.toLowerCase()));

  const missing = [];
  if (!ielts)
    missing.push("English proficiency score (IELTS/TOEFL) for abroad scholarships");
  if (!/github\.com|portfolio/i.test(text))
    missing.push("GitHub or live project portfolio link");
  if (!/publication|paper|research/i.test(text))
    missing.push("Research abstract or quantified project metrics");

  const readinessScore = Math.min(
    95,
    45 +
      Math.min(25, skills.length * 4) +
      (cgpa ? 10 : 0) +
      (ielts ? 10 : 0) +
      (degree ? 5 : 0)
  );

  return sanitizeAnalysis({
    degree,
    city,
    cgpa,
    ielts,
    skills: skills.slice(0, 12),
    interests: skills.some((s) => /ai|ml|pytorch|nlp|tensorflow/i.test(s))
      ? "AI research internship, international conferences, fully funded scholarships"
      : "Software engineering internship, remote global tech roles",
    summary: text.slice(0, 300).replace(/\s+/g, " ").trim(),
    readinessScore,
    strengths: [
      skills.length > 0
        ? `Detected ${skills.length} technical skills (${skills.slice(0, 4).join(", ")})`
        : "Structured academic background",
      cgpa ? `Reported CGPA: ${cgpa}` : "Clear career focus",
    ],
    missing: missing.slice(0, 3),
    suggestions: [
      "Quantify project impact with metrics (accuracy, latency, users).",
      "Add GitHub/demo links for your top 2 projects.",
      "Prepare a concise 1-paragraph research or career goal statement.",
    ],
  });
}

async function extractTextFromUploadedFile(file) {
  const name = String(file.name || "").toLowerCase();
  const buffer = await file.arrayBuffer();

  if (name.endsWith(".pdf") || file.type === "application/pdf") {
    const result = await extractText(new Uint8Array(buffer), {
      mergePages: true,
    });
    const text = Array.isArray(result?.text)
      ? result.text.join("\n")
      : String(result?.text || "");
    return text.replace(/\s+\n/g, "\n").replace(/[ \t]{2,}/g, " ").trim();
  }

  return new TextDecoder("utf-8").decode(buffer).trim();
}

export async function POST(request) {
  try {
    let cvText = "";
    let fileName = null;

    const contentType = request.headers.get("content-type") || "";
    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file");
      if (!file || typeof file === "string") {
        return Response.json(
          { ok: false, error: "No resume file received." },
          { status: 400 }
        );
      }
      fileName = file.name || "resume";
      try {
        cvText = await extractTextFromUploadedFile(file);
      } catch (err) {
        console.error("[/api/cv/analyze] File extraction failed:", err);
        return Response.json(
          {
            ok: false,
            error:
              "Could not parse this PDF file. Please try another PDF or paste your CV text.",
          },
          { status: 400 }
        );
      }
    } else {
      const body = await request.json().catch(() => null);
      cvText = typeof body?.cvText === "string" ? body.cvText.trim() : "";
    }

    if (cvText.length < 25 || /^%PDF-\d/i.test(cvText)) {
      return Response.json(
        {
          ok: false,
          error:
            "This PDF appears to be a scanned image or contains no readable text. Please copy & paste your CV text below.",
        },
        { status: 400 }
      );
    }

    const prompt = [
      "You are TALAASH AI's CV & Student Profile Analyzer.",
      "Extract structured profile data and evaluate global opportunity readiness from the student CV below.",
      "Return ONLY valid JSON with exact keys:",
      '{ "degree": string, "city": string, "cgpa": string, "ielts": string, "skills": string[], "interests": string, "summary": string, "readinessScore": number (0-100), "strengths": string[], "missing": string[], "suggestions": string[] }',
      'IMPORTANT: If a field (like cgpa or ielts) is not present in the CV, return an empty string "" — NEVER write "Not provided" or "N/A".',
      "Keep skills concise (max 12), strengths/missing/suggestions max 3 items each.",
      "",
      "CV Text:",
      cvText.slice(0, 6000),
    ].join("\n");

    try {
      const raw = await askDNotifierAI(prompt, 15000);
      const parsed = CvAnalysisSchema.parse(
        JSON.parse(stripMarkdownFences(raw))
      );
      const analysis = sanitizeAnalysis(parsed);
      return Response.json(
        {
          ok: true,
          source: "ai",
          fileName,
          extractedText: cvText.slice(0, 4000),
          analysis,
        },
        { status: 200 }
      );
    } catch (err) {
      console.error(
        "[/api/cv/analyze] AI failed, using fallback:",
        err?.message || err
      );
      const fallback = fallbackAnalyzeCv(cvText);
      return Response.json(
        {
          ok: true,
          source: "fallback",
          fileName,
          extractedText: cvText.slice(0, 4000),
          analysis: fallback,
        },
        { status: 200 }
      );
    }
  } catch (err) {
    console.error("[/api/cv/analyze] Error:", err);
    return Response.json(
      { ok: false, error: "Failed to analyze CV." },
      { status: 500 }
    );
  }
}
