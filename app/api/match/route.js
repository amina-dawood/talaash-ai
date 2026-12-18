import items from "@/data/items.json";
import {
  checkEligibility,
  daysLeft,
  isOpen,
  matchedKeywords,
  preFilter,
  rankFallback,
  resolveTypes,
} from "@/lib/fallback";
import { rankItems } from "@/lib/llm";

export const runtime = "nodejs";

function normalizeProfile(rawProfile) {
  const src = rawProfile && typeof rawProfile === "object" ? rawProfile : {};
  return {
    degree: typeof src.degree === "string" ? src.degree : "",
    city: typeof src.city === "string" ? src.city : "",
    country: typeof src.country === "string" ? src.country : "",
    cgpa: typeof src.cgpa === "string" ? src.cgpa : "",
    ielts: typeof src.ielts === "string" ? src.ielts : "",
    skills: typeof src.skills === "string" ? src.skills : "",
    interests: typeof src.interests === "string" ? src.interests : "",
    cvSummary: typeof src.cvSummary === "string" ? src.cvSummary : "",
    types: Array.isArray(src.types) ? src.types : [],
    remoteOk: Boolean(src.remoteOk),
    zeroExp: Boolean(src.zeroExp),
    stage: typeof src.stage === "string" ? src.stage : "",
    level: typeof src.level === "string" ? src.level : "",
  };
}

export async function POST(request) {
  try {
    let profile = normalizeProfile({});
    let lang = "en";

    try {
      const body = await request.json();
      if (body && typeof body === "object") {
        if (body.profile && typeof body.profile === "object") {
          profile = normalizeProfile(body.profile);
        }
        if (body.lang === "ur" || body.lang === "en") {
          lang = body.lang;
        }
      }
    } catch {
      // Malformed or empty JSON body defaults to empty profile and English.
    }

    const totalOpen = items.filter(isOpen).length;
    const appliedTypes = resolveTypes(profile);
    const top = preFilter(profile, items, 10);

    if (top.length === 0) {
      return Response.json(
        {
          results: [],
          source: "fallback",
          meta: { appliedTypes, totalOpen, considered: 0 },
        },
        { status: 200 }
      );
    }

    let ranked;
    let source;

    try {
      ranked = await rankItems(profile, top, lang);
      source = "ai";
    } catch (err) {
      console.error(
        "[/api/match] AI ranking failed, using fallback:",
        err?.message || err
      );
      ranked = rankFallback(profile, items, lang);
      source = "fallback";
    }

    const results = ranked.map((item) => ({
      ...item,
      matched: matchedKeywords(profile, item),
      daysLeft: daysLeft(item.deadline),
      eligibilityReport: checkEligibility(profile, item),
    }));

    return Response.json(
      {
        results,
        source,
        meta: { appliedTypes, totalOpen, considered: top.length },
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("[/api/match] Unexpected error:", err);
    return Response.json(
      {
        results: [],
        source: "fallback",
        meta: { appliedTypes: [], totalOpen: 0, considered: 0 },
      },
      { status: 200 }
    );
  }
}
