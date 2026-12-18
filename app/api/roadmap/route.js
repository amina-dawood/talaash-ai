import { z } from "zod";
import { askDNotifierAI, stripMarkdownFences } from "@/lib/llm";

export const runtime = "nodejs";

const CareerSchema = z.object({
  careers: z.array(
    z.object({
      id: z.coerce.string(),
      title: z.string(),
      match: z.number().min(0).max(100),
      whatTheyDo: z.string(),
      coreSkills: z.array(z.string()).default([]),
      learnFirst: z.string(),
      starterProject: z.string(),
      globalOpportunities: z.string(),
    })
  ),
});

const RoadmapSchema = z.object({
  title: z.string(),
  subtitle: z.string().default(""),
  milestones: z.array(
    z.object({
      id: z.coerce.string(),
      phase: z.string(),
      title: z.string(),
      level: z.string().default("Beginner"),
      skills: z.array(z.string()).default([]),
      resources: z
        .array(z.object({ name: z.string(), type: z.string().default("Free") }))
        .default([]),
      miniProject: z.string(),
      opportunityLink: z.string().default(""),
    })
  ),
});

const ProjectsSchema = z.object({
  projects: z.array(
    z.object({
      id: z.coerce.string(),
      title: z.string(),
      difficulty: z.string().default("Beginner"),
      problem: z.string(),
      features: z.array(z.string()).default([]),
      techStack: z.array(z.string()).default([]),
      folderStructure: z.string(),
      interviewPitch: z.string(),
    })
  ),
});

function fallbackCareers(answers = {}) {
  const likesDesign = answers.design === "yes";
  const likesData = answers.data === "yes";
  const likesResearch = answers.buildOrResearch === "research";

  const list = [
    {
      id: "ai-eng",
      title: "AI / Machine Learning Engineer",
      match: likesData || likesResearch ? 95 : 86,
      whatTheyDo:
        "Designs, trains, and deploys intelligent models, LLM workflows, and automation systems used in real products.",
      coreSkills: ["Python", "SQL", "PyTorch", "LLMs", "Data Pipelines"],
      learnFirst: "Python fundamentals, NumPy/Pandas, and basic scikit-learn models.",
      starterProject: "Build a bilingual resume & scholarship matcher using Python and an LLM API.",
      globalOpportunities: "DAAD RISE (Germany), ETH Zurich SSR, ICML Workshops, GSoC AI orgs.",
    },
    {
      id: "fullstack",
      title: "Full-Stack Software Engineer",
      match: likesDesign ? 94 : 90,
      whatTheyDo:
        "Builds complete web and mobile applications from clean user interfaces to scalable backend APIs and databases.",
      coreSkills: ["JavaScript", "React", "Next.js", "Node.js", "SQL"],
      learnFirst: "HTML/CSS, JavaScript ES6, React components, and REST APIs.",
      starterProject: "Create a student deadline tracker & portfolio web app deployed live.",
      globalOpportunities: "Google Summer of Code, Outreachy Remote Internships, Remote SaaS roles.",
    },
    {
      id: "researcher",
      title: "CS / AI Academic Researcher",
      match: likesResearch ? 93 : 82,
      whatTheyDo:
        "Investigates novel algorithms, publishes papers at international conferences, and collaborates with global university labs.",
      coreSkills: ["Python", "Research Writing", "Statistics", "PyTorch", "LaTeX"],
      learnFirst: "Reading papers effectively, replicating a small GitHub benchmark, and writing clear abstracts.",
      starterProject: "Reproduce an open-source NLP paper on Urdu text classification and publish results on GitHub.",
      globalOpportunities: "Mitacs Globalink (Canada), KAIST Summer Research, ACM CHI / IEEE Conferences, Erasmus Mundus.",
    },
  ];

  return { careers: list.sort((a, b) => b.match - a.match) };
}

function fallbackRoadmap(goal, stage, lang = "en") {
  const target = goal || "AI & Software Engineering";
  if (lang === "ur") {
    return {
      title: `Aap Ka Learning Roadmap: ${target}`,
      subtitle: `${stage || "University student"} ke liye 6-month plan`,
      milestones: [
        {
          id: "m1",
          phase: "Month 1",
          title: "Programming Aur Git Ki Bunyad",
          level: "Beginner",
          skills: ["Python", "Git & GitHub", "Problem Solving"],
          resources: [
            { name: "CS50P — Harvard Free Python Course", type: "Free" },
            { name: "GitHub Skills Interactive Labs", type: "Practice" },
          ],
          miniProject: "Apna pehla Python CLI Study Tracker bana kar GitHub par upload karein.",
          opportunityLink: "Beginner hackathons aur university coding societies",
        },
        {
          id: "m2",
          phase: "Month 2",
          title: "SQL, APIs Aur Data Handling",
          level: "Beginner",
          skills: ["SQL", "REST APIs", "JSON"],
          resources: [
            { name: "SQLBolt Interactive Lessons", type: "Free" },
            { name: "FastAPI Official Tutorial", type: "Docs" },
          ],
          miniProject: "Student Opportunity Search API banayein jo SQLite aur JSON se data filter kare.",
          opportunityLink: "Open-source beginner contributions",
        },
        {
          id: "m3",
          phase: "Month 3",
          title: "Core Specialization Aur Frameworks",
          level: "Intermediate",
          skills: ["Pandas", "Machine Learning / React", "Testing"],
          resources: [
            { name: "Kaggle Learn Micro-Courses", type: "Free Certificate" },
            { name: "freeCodeCamp Curriculum", type: "Free" },
          ],
          miniProject: "Campus problem solve karne wali full-stack ya AI web app banayein.",
          opportunityLink: "Summer internships aur Ignite FYP grants",
        },
        {
          id: "m4",
          phase: "Month 4",
          title: "Portfolio-Worthy Flagship Project",
          level: "Intermediate",
          skills: ["System Design", "Deployment", "Documentation"],
          resources: [
            { name: "Awesome README Templates", type: "Guide" },
            { name: "Vercel Free Hosting Docs", type: "Deploy" },
          ],
          miniProject: "Apna best project live deploy karein with demo video aur clear metrics.",
          opportunityLink: "GSoC / Outreachy global remote internships",
        },
        {
          id: "m5",
          phase: "Month 5",
          title: "CV Polish Aur Professor Outreach",
          level: "Career Ready",
          skills: ["ATS Resume", "SOP Writing", "Cold Emails"],
          resources: [{ name: "Talash AI Copilot (CV + SOP)", type: "Built-in" }],
          miniProject: "3 target opportunities ke liye tailored CV aur SOP tayar karein.",
          opportunityLink: "DAAD RISE, Mitacs Globalink, IEEE/ACM Conferences",
        },
        {
          id: "m6",
          phase: "Month 6",
          title: "Mock Interviews Aur Applications",
          level: "Launch",
          skills: ["STAR Method", "Technical Interviews", "Tracking"],
          resources: [{ name: "Talash Live Voice Interview Coach", type: "Built-in" }],
          miniProject: "4 voice mock interviews complete karein aur 5 tracked applications submit karein.",
          opportunityLink: "Fully funded scholarships aur international remote internships",
        },
      ],
    };
  }
  return {
    title: `Personalized Roadmap: ${target}`,
    subtitle: `Tailored 6-month plan for ${stage || "university student"}`,
    milestones: [
      {
        id: "m1",
        phase: "Month 1",
        title: "Core Programming & Git Foundations",
        level: "Beginner",
        skills: ["Python", "Git & GitHub", "Problem Solving"],
        resources: [
          { name: "CS50P — Harvard Free Python Course", type: "Free Course" },
          { name: "GitHub Skills Interactive Labs", type: "Practice" },
        ],
        miniProject: "CLI Study & Expense Tracker pushed to a clean GitHub repo with README.",
        opportunityLink: "Beginner hackathons & university coding societies",
      },
      {
        id: "m2",
        phase: "Month 2",
        title: "Data Handling, APIs & Databases",
        level: "Beginner",
        skills: ["SQL", "REST APIs", "JSON", "Data Cleaning"],
        resources: [
          { name: "SQLBolt Interactive Lessons", type: "Free" },
          { name: "FastAPI Official Tutorial", type: "Docs" },
        ],
        miniProject: "Student Opportunity Search API connecting JSON/SQLite data with filtering.",
        opportunityLink: "Open-source first-good-issue contributions",
      },
      {
        id: "m3",
        phase: "Month 3",
        title: "Core Specialization & Applied Frameworks",
        level: "Intermediate",
        skills: ["Pandas", "Machine Learning / React", "Testing"],
        resources: [
          { name: "Kaggle Learn Micro-Courses", type: "Free Certificate" },
          { name: "freeCodeCamp Full Curriculum", type: "Free" },
        ],
        miniProject: "End-to-end AI or Full-Stack web app solving a real campus problem.",
        opportunityLink: "Local summer internships & Ignite FYP grants",
      },
      {
        id: "m4",
        phase: "Month 4",
        title: "Build Flagship Portfolio Project",
        level: "Intermediate",
        skills: ["System Design", "Deployment", "Documentation"],
        resources: [
          { name: "Awesome README Templates", type: "Guide" },
          { name: "Vercel / Render Free Hosting Docs", type: "Deploy" },
        ],
        miniProject: "Deploy your flagship project live with architecture diagram, demo video & metrics.",
        opportunityLink: "GSoC / Outreachy remote global internships",
      },
      {
        id: "m5",
        phase: "Month 5",
        title: "CV Polish, Cold Outreach & Research Writing",
        level: "Career Ready",
        skills: ["ATS Resume", "SOP Writing", "Professor Outreach"],
        resources: [
          { name: "Talaash AI Copilot (CV + SOP + Emails)", type: "Built-in Tool" },
        ],
        miniProject: "Tailor CV for 3 target opportunities and write a 1-page research abstract.",
        opportunityLink: "DAAD RISE, Mitacs Globalink, IEEE/ACM Student Conferences",
      },
      {
        id: "m6",
        phase: "Month 6",
        title: "Mock Interviews & Global Applications",
        level: "Launch",
        skills: ["STAR Method", "Technical Interviews", "Application Tracking"],
        resources: [
          { name: "Talaash Live Voice Interview Coach", type: "Built-in Tool" },
        ],
        miniProject: "Complete 4 voice mock interviews and submit 5 tracked applications before deadlines.",
        opportunityLink: "Fully funded scholarships & international remote internships",
      },
    ],
  };
}

function fallbackProjects(level, tech, career) {
  const stack = tech || "Python, React, SQL";
  return {
    projects: [
      {
        id: "p1",
        difficulty: level || "Beginner",
        title: "Smart Campus Scholarship & Deadline Notifier",
        problem:
          "Students miss university and international deadlines because announcements are scattered across WhatsApp groups and portals.",
        features: [
          "Searchable opportunity catalog with expiry filtering",
          "Profile keyword matcher with match explanations",
          "Export deadlines to Google/Outlook Calendar (.ics)",
        ],
        techStack: stack.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 5),
        folderStructure: "src/\n  components/\n  lib/matcher.js\n  data/opportunities.json\nREADME.md",
        interviewPitch:
          "I built an automated opportunity tracker that solved deadline chaos for students, using clean modular matching logic and calendar export.",
      },
      {
        id: "p2",
        difficulty: level || "Intermediate",
        title: `AI Study & Paper Summarizer for ${career || "Tech Students"}`,
        problem:
          "Beginners struggle to digest dense academic papers and documentation quickly.",
        features: [
          "Upload PDF notes or paste article text",
          "Extracts key concepts, glossary terms, and 3 quiz questions",
          "Saves study history locally with progress tracking",
        ],
        techStack: ["Python", "Next.js", "LLM API", "SQLite"],
        folderStructure: "app/\n  api/summarize/\n  components/QuizCard.js\nlib/parser.js\nREADME.md",
        interviewPitch:
          "I engineered a PDF-to-quiz learning tool that turns dense papers into active recall exercises, demonstrating full-stack and AI integration skills.",
      },
      {
        id: "p3",
        difficulty: level || "Beginner",
        title: "GitHub Portfolio Health & Skill Gap Dashboard",
        problem:
          "Students apply to internships without knowing which skills or documentation elements their portfolio is missing.",
        features: [
          "Compares user skills against real internship requirements",
          "Generates a 4-week closure plan with free resources",
          "Exports a shareable readiness summary",
        ],
        techStack: ["JavaScript", "Tailwind CSS", "REST APIs"],
        folderStructure: "app/\n  components/GapChart.js\n  lib/analyzer.js\nREADME.md",
        interviewPitch:
          "I designed a skill-gap analyzer that maps student competencies against real job descriptions to make internship prep measurable.",
      },
    ],
  };
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => null);
    const action = body?.action || "roadmap";
    const lang = body?.lang === "ur" ? "ur" : "en";
    const langInstruction =
      lang === "ur"
        ? "LANGUAGE RULE (STRICT): Write ALL titles, subtitles, descriptions, mini-projects, and advice in natural Roman Urdu (Urdu written in Latin English alphabet, e.g. 'Yeh aap ke liye behtareen plan hai'). Keep only technical tool/course names (Python, React, SQL, Coursera) in English. Never use Urdu script."
        : "LANGUAGE RULE (STRICT): Write EVERY single field strictly in clear, natural English ONLY. Do NOT use any Urdu or Roman Urdu words.";

    if (action === "career") {
      const answers = body?.answers || {};
      const stage = body?.stage || "university student";
      const prompt = [
        "You are Talaash AI Career Discovery Advisor.",
        "Based on the student's scenario answers and stage, recommend the TOP 3 realistic career paths.",
        langInstruction,
        'Return ONLY valid JSON: { "careers": [{ "id": "1", "title": string, "match": number (70-99), "whatTheyDo": string, "coreSkills": string[], "learnFirst": string, "starterProject": string, "globalOpportunities": string }] }',
        "",
        `Student Stage: ${stage}`,
        `Scenario Answers: ${JSON.stringify(answers)}`,
      ].join("\n");

      try {
        const raw = await askDNotifierAI(prompt, 15000);
        const parsed = CareerSchema.parse(JSON.parse(stripMarkdownFences(raw)));
        return Response.json({ ok: true, source: "ai", lang, ...parsed }, { status: 200 });
      } catch (err) {
        console.error("[/api/roadmap] career AI failed:", err?.message || err);
        return Response.json(
          { ok: true, source: "fallback", lang, ...fallbackCareers(answers) },
          { status: 200 }
        );
      }
    }

    if (action === "projects") {
      const { level, tech, targetCareer, timeAvailable } = body || {};
      const prompt = [
        "You are Talaash AI Portfolio Project Architect.",
        "Generate 3 portfolio-worthy, resume-ready project ideas tailored to the student's exact level and target career.",
        langInstruction,
        'Return ONLY valid JSON: { "projects": [{ "id": "1", "title": string, "difficulty": string, "problem": string, "features": string[], "techStack": string[], "folderStructure": string, "interviewPitch": string }] }',
        "",
        `Level: ${level || "Beginner"}`,
        `Preferred Tech: ${tech || "Python, JavaScript"}`,
        `Target Career: ${targetCareer || "Software / AI Engineer"}`,
        `Time Available: ${timeAvailable || "2-4 weeks"}`,
      ].join("\n");

      try {
        const raw = await askDNotifierAI(prompt, 15000);
        const parsed = ProjectsSchema.parse(JSON.parse(stripMarkdownFences(raw)));
        return Response.json({ ok: true, source: "ai", lang, ...parsed }, { status: 200 });
      } catch (err) {
        console.error("[/api/roadmap] projects AI failed:", err?.message || err);
        return Response.json(
          { ok: true, source: "fallback", lang, ...fallbackProjects(level, tech, targetCareer) },
          { status: 200 }
        );
      }
    }

    // Default: roadmap
    const { goal, stage, currentSkills } = body || {};
    const prompt = [
      "You are Talaash AI Learning Roadmap Architect.",
      "Build an actionable 6-milestone learning roadmap from the student's current level to becoming internship/scholarship ready.",
      langInstruction,
      'Return ONLY valid JSON: { "title": string, "subtitle": string, "milestones": [{ "id": "m1", "phase": "Month 1", "title": string, "level": string, "skills": string[], "resources": [{ "name": string, "type": "Free" }], "miniProject": string, "opportunityLink": string }] }',
      "Only recommend real, well-known free learning resources (CS50, freeCodeCamp, Kaggle, official docs, MIT OCW).",
      "",
      `Student Stage: ${stage || "First-year student"}`,
      `Current Skills: ${currentSkills || "None / Beginner"}`,
      `Goal: ${goal || "Become an AI Engineer and win an international internship"}`,
    ].join("\n");

    try {
      const raw = await askDNotifierAI(prompt, 16000);
      const parsed = RoadmapSchema.parse(JSON.parse(stripMarkdownFences(raw)));
      return Response.json({ ok: true, source: "ai", lang, roadmap: { ...parsed, lang } }, { status: 200 });
    } catch (err) {
      console.error("[/api/roadmap] roadmap AI failed:", err?.message || err);
      return Response.json(
        { ok: true, source: "fallback", lang, roadmap: { ...fallbackRoadmap(goal, stage, lang), lang } },
        { status: 200 }
      );
    }
  } catch (err) {
    console.error("[/api/roadmap] Error:", err);
    return Response.json({ ok: false, error: "Roadmap studio failed." }, { status: 500 });
  }
}
