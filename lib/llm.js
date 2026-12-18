import { z } from "zod";
import { resolveTypes } from "@/lib/fallback";
import { DEFAULT_USER_ID, getClient } from "@/lib/dnotifierClient";

const RankedListSchema = z.array(
  z.object({
    id: z.coerce.string(),
    score: z.number().min(0).max(100),
    why: z.string().min(1),
  })
);

const TIMEOUT_MS = 14000;

export function stripMarkdownFences(text) {
  return String(text || "")
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

export function extractResponseText(response) {
  if (typeof response === "string") return response;
  if (!response || typeof response !== "object") return null;

  if (response.data?.type === "error") {
    throw new Error(
      `DNotifier AI error: ${response.data?.message || JSON.stringify(response.data)}`
    );
  }

  const candidates = [
    response.text,
    response.response,
    response.output,
    response.content,
    response.message,
    typeof response.data === "string" ? response.data : null,
    response.data?.text,
    response.data?.response,
    response.data?.output,
    response.data?.content,
    response.data?.message,
    response.data?.reply,
    response.data?.answer,
    response._responseData?.text,
    response._responseData?.response,
    response._responseData,
  ];

  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim()) {
      return candidate;
    }
  }
  return null;
}

/**
 * Shared DNotifier AI call helper with timeout and 1 retry.
 */
export async function askDNotifierAI(prompt, timeoutMs = TIMEOUT_MS) {
  if (!process.env.DNOTIFIER_APP_ID || !process.env.DNOTIFIER_SECRET) {
    throw new Error("DNOTIFIER_APP_ID or DNOTIFIER_SECRET is not configured");
  }

  let lastError;
  for (let attempt = 0; attempt < 2; attempt++) {
    let timerId;
    const timeoutPromise = new Promise((_, reject) => {
      timerId = setTimeout(() => {
        reject(new Error(`DNotifier AI request timed out after ${timeoutMs}ms`));
      }, timeoutMs);
    });

    try {
      const response = await Promise.race([
        (async () => {
          const client = await getClient();
          const opts = {
            senderId: DEFAULT_USER_ID,
            input: { text: prompt },
            model: process.env.DNOTIFIER_MODEL || "gpt-4o-mini",
            saveHistory: false,
          };
          if (process.env.DNOTIFIER_PROVIDER) {
            opts.provider = process.env.DNOTIFIER_PROVIDER;
          }
          return client.sendAI(opts);
        })(),
        timeoutPromise,
      ]);

      if (response == null) {
        throw new Error("DNotifier sendAI returned null or empty response");
      }

      const rawText = extractResponseText(response);
      if (!rawText) {
        throw new Error(
          `DNotifier returned unexpected AI payload: ${JSON.stringify(response).slice(0, 200)}`
        );
      }
      return rawText;
    } catch (err) {
      lastError = err;
    } finally {
      clearTimeout(timerId);
    }
  }

  throw lastError;
}

function buildPrompt(profile, items, lang) {
  const languageLabel =
    lang === "ur"
      ? "natural Roman Urdu (Urdu written in Latin English alphabet ONLY, e.g. 'Yeh internship aap ke skills ke mutabiq hai'). Never write English sentences when Roman Urdu is requested."
      : "clear English ONLY (do NOT use any Urdu or Roman Urdu words)";

  const desiredTypes = resolveTypes(profile);
  const desiredTypesLabel =
    desiredTypes.length > 0 ? desiredTypes.join(", ") : "any";

  const compactItems = items.map((item) => ({
    id: String(item.id),
    title: item.title,
    type: item.type,
    org: item.org,
    city: item.city,
    country: item.country,
    funded: item.funded,
    mode: item.mode,
    level: item.level,
    deadline: item.deadline,
    eligibility: item.eligibility,
    summary: item.summary,
  }));

  return [
    "You are TALAASH AI, a global opportunity matchmaker for students (scholarships, internships, international conferences, research fellowships, jobs, tenders).",
    `Desired opportunity types: ${desiredTypesLabel}`,
    "Return JSON only: an array of {id, score 0-100, why}.",
    `why = 1-2 sentences explaining fit for THIS user, written in ${languageLabel}.`,
    "Rules:",
    "- Score strictly. An item of a type the user did not ask for must score <= 30.",
    "- Penalize items whose eligibility the user clearly does not meet.",
    "- Mention concrete skills, city/country, funding, or eligibility fit in why.",
    "- Only use ids provided in the items list below.",
    "",
    "User Profile:",
    JSON.stringify(profile || {}),
    "",
    "Opportunities:",
    JSON.stringify(compactItems),
  ].join("\n");
}

/**
 * Rank pre-filtered opportunities using DNotifier AI with Zod validation,
 * timeout, and 1 retry. Throws on any failure.
 */
export async function rankItems(profile, items, lang = "en") {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("No items provided to rank");
  }

  const itemsById = new Map(items.map((item) => [String(item.id), item]));
  const prompt = buildPrompt(profile, items, lang);

  const rawText = await askDNotifierAI(prompt, TIMEOUT_MS);
  const cleaned = stripMarkdownFences(rawText);
  const parsedJson = JSON.parse(cleaned);
  const validated = RankedListSchema.parse(parsedJson);

  const seenIds = new Set();
  const merged = [];
  for (const entry of validated) {
    if (seenIds.has(entry.id)) continue;
    const original = itemsById.get(entry.id);
    if (!original) continue;
    seenIds.add(entry.id);
    merged.push({
      ...original,
      score: Math.round(entry.score),
      why: entry.why.trim(),
    });
  }

  if (merged.length === 0) {
    throw new Error("DNotifier returned no valid item IDs from the provided list");
  }

  merged.sort((a, b) => b.score - a.score);
  return merged;
}
