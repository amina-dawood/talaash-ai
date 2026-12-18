export const TYPES = [
  "scholarship",
  "internship",
  "conference",
  "research",
  "job",
  "tender",
];

const TYPE_PATTERNS = {
  internship: /\bintern(ship)?s?\b|\btrainee\b|\bgsoc\b|\boutreachy\b/i,
  conference: /conferenc(e|es)|summit|symposium|cfp|call for papers|travel grant/i,
  research: /\bresearch\b|fellowship|supervisor|lab\b/i,
  scholarship: /scholar(ship)?s?|funding|tuition|chevening|fulbright|erasmus|mext|daad/i,
  job: /\bjobs?\b|employment|full[- ]time|position|career|hiring/i,
  tender: /tenders?|procurement|\bbid\b|rfp|vendor|supply/i,
};

const STOPWORDS = new Set([
  "and",
  "the",
  "for",
  "with",
  "that",
  "this",
  "from",
  "into",
  "your",
  "are",
  "was",
  "were",
  "will",
  "have",
  "has",
  "had",
  "not",
  "but",
  "all",
  "any",
  "can",
  "our",
  "out",
  "who",
  "use",
  "per",
]);

/**
 * Detect desired opportunity types from free-text interests / degree.
 */
export function detectTypes(text) {
  if (!text || typeof text !== "string") return [];
  const matched = [];
  for (const type of TYPES) {
    if (TYPE_PATTERNS[type].test(text)) {
      matched.push(type);
    }
  }
  return matched;
}

/**
 * Resolve desired types: explicit profile.types wins; otherwise auto-detect from interests + degree.
 * Empty array means all opportunity types are eligible.
 */
export function resolveTypes(profile = {}) {
  if (Array.isArray(profile?.types)) {
    const valid = Array.from(
      new Set(
        profile.types
          .map((t) => String(t || "").trim().toLowerCase())
          .filter((t) => TYPES.includes(t))
      )
    );
    if (valid.length > 0) return valid;
  }

  const intentText = [profile?.interests, profile?.degree]
    .filter(Boolean)
    .join(" ");
  return detectTypes(intentText);
}

/**
 * Tokenize text into unique normalized keywords (>= 3 chars, excluding stopwords).
 */
function tokenize(str) {
  if (!str || typeof str !== "string") return [];
  const parts = str.toLowerCase().split(/[^a-z0-9]+/);
  const seen = new Set();
  for (const part of parts) {
    if (part.length >= 3 && !STOPWORDS.has(part)) {
      seen.add(part);
    }
  }
  return Array.from(seen);
}

/**
 * Whole calendar days between local today and YYYY-MM-DD deadline.
 */
export function daysLeft(deadline) {
  if (!deadline || typeof deadline !== "string") return -1;
  const parts = deadline.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return -1;
  const [year, month, day] = parts;
  const target = new Date(year, month - 1, day);
  if (Number.isNaN(target.getTime())) return -1;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function isOpen(item) {
  return daysLeft(item?.deadline) >= 0;
}

/**
 * Deterministic eligibility assessment comparing student profile against opportunity requirements.
 */
export function checkEligibility(profile = {}, item = {}) {
  const eligText = `${item.eligibility || ""} ${(item.requirements || []).join(" ")}`.toLowerCase();
  const degreeText = String(profile.degree || "").toLowerCase();
  const hasIelts = Boolean(profile.ielts && String(profile.ielts).trim() && !/^no|none$/i.test(String(profile.ielts).trim()));
  const cgpaNum = parseFloat(String(profile.cgpa || ""));

  const missing = [];
  const checks = [];

  // 1. Academic / level check
  const isUndergradProfile = /\b(bs|bachelor|bsc|be|undergrad|3rd|4th|final)\b/i.test(degreeText);
  const isGradProfile = /\b(ms|msc|mphil|master|phd|mba)\b/i.test(degreeText);
  let academicState = "met";
  let academicNote = "Matches academic level";

  if (item.level === "vendor") {
    academicState = "warn";
    academicNote = "Requires registered company / vendor status";
    missing.push("SECP / FBR vendor registration");
  } else if (item.level === "graduate" && isUndergradProfile && !isGradProfile) {
    academicState = "warn";
    academicNote = "Targets graduates / final-year students";
    missing.push("Bachelor's completion / transcript");
  } else if (!Number.isNaN(cgpaNum) && cgpaNum < 3.0 && /3\.0|3\.2|80%/i.test(eligText)) {
    academicState = "warn";
    academicNote = `CGPA ${cgpaNum.toFixed(2)} may be below competitive threshold`;
    missing.push("Competitive CGPA (3.0+)");
  } else if (!degreeText) {
    academicState = "warn";
    academicNote = "Add your degree to confirm academic fit";
  }
  checks.push({ name: "Academic", state: academicState, note: academicNote });

  // 2. English proficiency / IELTS / GRE
  if (/ielts|toefl|english proficiency/i.test(eligText) && !/no ielts/i.test(eligText)) {
    if (hasIelts) {
      checks.push({ name: "English", state: "met", note: `Provided (${profile.ielts})` });
    } else {
      checks.push({ name: "English", state: "missing", note: "IELTS / TOEFL or proficiency letter needed" });
      missing.push("IELTS / English proficiency");
    }
  } else {
    checks.push({ name: "English", state: "met", note: "No IELTS barrier" });
  }

  if (/\bgre\b/i.test(eligText)) {
    missing.push("GRE score");
  }

  // 3. Location / Remote check
  const isAbroad = item.country && item.country !== "Pakistan" && item.country !== "Remote";
  if (item.mode === "remote") {
    checks.push({ name: "Location", state: "met", note: "Remote — open from Pakistan" });
  } else if (isAbroad) {
    checks.push({ name: "Location", state: "met", note: `International (${item.country})` });
  } else {
    checks.push({ name: "Location", state: "met", note: item.city || "Local" });
  }

  const status =
    missing.length === 0
      ? "eligible"
      : missing.length <= 2
      ? "potentially-eligible"
      : "check-requirements";

  const label =
    status === "eligible"
      ? "Eligible"
      : status === "potentially-eligible"
      ? "Potentially Eligible"
      : "Check Requirements";

  return { status, label, missing: missing.slice(0, 3), checks };
}

function scoreItem(profile = {}, item = {}) {
  const profileText = [
    profile.degree,
    profile.skills,
    profile.interests,
    profile.level,
    profile.cvSummary,
  ]
    .filter(Boolean)
    .join(" ");

  const tagsText = Array.isArray(item.tags) ? item.tags.join(" ") : "";
  const itemText = [
    item.title,
    item.type,
    item.org,
    item.country,
    item.region,
    item.funded,
    item.eligibility,
    item.summary,
    tagsText,
    item.level,
  ]
    .filter(Boolean)
    .join(" ");

  const profileTokens = tokenize(profileText);
  const itemTokenSet = new Set(tokenize(itemText));

  const matched = profileTokens.filter((token) => itemTokenSet.has(token));
  let raw = matched.length;

  const profileCity = String(profile.city || "").trim().toLowerCase();
  const itemCity = String(item.city || "").trim().toLowerCase();
  const itemMode = String(item.mode || "").trim().toLowerCase();

  const exactCityMatch = Boolean(
    profileCity && itemCity && profileCity === itemCity
  );
  const remoteMatch = Boolean(
    profile.remoteOk &&
      (itemMode === "remote" ||
        itemMode === "hybrid" ||
        itemCity === "remote" ||
        (item.country && item.country !== "Pakistan"))
  );

  let cityMatched = false;
  if (exactCityMatch) {
    raw += 3;
    cityMatched = true;
  } else if (remoteMatch) {
    raw += 2;
    cityMatched = true;
  }

  // Zero-Experience / Beginner Mode boost
  if (profile.zeroExp) {
    const level = String(item.level || "").toLowerCase();
    const textLower = itemText.toLowerCase();
    if (
      level === "undergraduate" ||
      level === "fresh-graduate" ||
      /beginner|open-source|student|no ielts|trainee|undergraduate/i.test(textLower)
    ) {
      raw += 4;
    }
    if (level === "experienced" || level === "vendor") {
      raw -= 5;
    }
  }

  return { raw, matched, cityMatched };
}

function scoreAndSortOpenItems(profile = {}, items = []) {
  const list = Array.isArray(items) ? items : [];
  const allowedTypes = resolveTypes(profile);
  const targetCountry = String(profile.country || "").trim().toLowerCase();

  return list
    .filter(isOpen)
    .filter(
      (item) => allowedTypes.length === 0 || allowedTypes.includes(item.type)
    )
    .filter((item) => {
      if (!profile.zeroExp) return true;
      return item.level !== "experienced" && item.level !== "vendor";
    })
    .filter((item) => {
      if (!targetCountry || targetCountry === "all") return true;
      return (
        String(item.country || "").toLowerCase() === targetCountry ||
        String(item.region || "").toLowerCase() === targetCountry
      );
    })
    .map((item) => ({
      item,
      ...scoreItem(profile, item),
    }))
    .sort((a, b) => {
      if (b.raw !== a.raw) return b.raw - a.raw;
      return String(a.item.deadline).localeCompare(String(b.item.deadline));
    });
}

/**
 * Drop past-deadline items, apply hard type filter, score by keyword overlap + location/remote match,
 * and return top N raw items.
 */
export function preFilter(profile, items, n = 10) {
  return scoreAndSortOpenItems(profile, items)
    .slice(0, n)
    .map((entry) => entry.item);
}

/**
 * Return up to 6 matched profile keywords for a given opportunity item.
 */
export function matchedKeywords(profile, item) {
  return scoreItem(profile, item).matched.slice(0, 6);
}

function buildFallbackReason(matched, cityMatched, lang) {
  const isUrdu = lang === "ur";
  if (matched.length > 0) {
    const terms = matched.slice(0, 5).join(", ");
    if (isUrdu) {
      return `Aap ki profile se match: ${terms}${
        cityMatched ? " aur aap ki location/global preference ke mutabiq hai" : ""
      }.`;
    }
    return `Matches your profile on: ${terms}${
      cityMatched ? " and fits your location/global preference" : ""
    }.`;
  }

  if (cityMatched) {
    return isUrdu
      ? "Aap ke sheher ya remote/abroad preference ke mutabiq open mauqa hai."
      : "Open opportunity matching your location preference with an upcoming deadline.";
  }

  return isUrdu
    ? "Aane wali deadline ke sath open mauqa hai."
    : "Open opportunity with an upcoming deadline.";
}

/**
 * Rank open, type-filtered items using deterministic keyword + city scoring.
 */
export function rankFallback(profile, items, lang = "en") {
  const top = scoreAndSortOpenItems(profile, items).slice(0, 10);
  if (top.length === 0) return [];

  const maxRaw = Math.max(...top.map((entry) => entry.raw));

  return top.map(({ item, raw, matched, cityMatched }) => {
    const score =
      maxRaw > 0 ? Math.min(100, Math.round((raw / maxRaw) * 85) + 10) : 10;
    return {
      ...item,
      score,
      why: buildFallbackReason(matched, cityMatched, lang),
    };
  });
}
