import { z } from "zod";
import { askDNotifierAI, stripMarkdownFences } from "@/lib/llm";

export const runtime = "nodejs";

const AiTrustSchema = z.object({
  summary: z.string(),
  advice: z.string().default(""),
});

function runHeuristics(urlStr, textStr) {
  const checks = [];
  let riskPoints = 0;

  let parsedUrl = null;
  if (urlStr) {
    try {
      parsedUrl = new URL(urlStr.startsWith("http") ? urlStr : `https://${urlStr}`);
    } catch {
      checks.push({
        label: "URL format",
        status: "fail",
        detail: "The pasted link is not a valid web URL.",
      });
      riskPoints += 3;
    }
  }

  if (parsedUrl) {
    const host = parsedUrl.hostname.toLowerCase();
    if (parsedUrl.protocol === "https:") {
      checks.push({
        label: "HTTPS security",
        status: "pass",
        detail: `Uses encrypted HTTPS (${host}).`,
      });
    } else {
      checks.push({
        label: "HTTPS security",
        status: "warn",
        detail: "Link does not use HTTPS.",
      });
      riskPoints += 2;
    }

    const officialTld = /\.(edu|gov|ac\.[a-z]{2}|gov\.[a-z]{2}|edu\.[a-z]{2}|org|de|ch|ca|uk)$/.test(host);
    const shortener = /(bit\.ly|tinyurl\.com|t\.co|rb\.gy|wa\.me|forms\.gle|blogspot|wordpress\.com)/.test(host);

    if (shortener) {
      checks.push({
        label: "Domain authority",
        status: "warn",
        detail: `Hosted on generic/shortener domain (${host}) — confirm against the official organization website.`,
      });
      riskPoints += 2;
    } else if (officialTld) {
      checks.push({
        label: "Domain authority",
        status: "pass",
        detail: `Institutional/official domain pattern detected (${host}).`,
      });
    } else {
      checks.push({
        label: "Domain authority",
        status: "warn",
        detail: `Commercial domain (${host}) — verify on the organization's official careers/scholarships page.`,
      });
      riskPoints += 1;
    }
  }

  const combined = `${urlStr || ""} ${textStr || ""}`.toLowerCase();
  const feeRedFlag = /(registration fee|processing fee|send money|easypaisa|jazzcash|western union|pay .* to apply|bank transfer)/i.test(combined);
  const chatOnlyRedFlag = /(whatsapp only|dm on telegram|inbox for details|gmail\.com|yahoo\.com)/i.test(combined);
  const urgencyRedFlag = /(guaranteed visa|100% guaranteed|no documents needed|urgent slot today)/i.test(combined);

  if (feeRedFlag) {
    checks.push({
      label: "Payment / fee check",
      status: "fail",
      detail: "Mentions upfront fees or personal payment transfer — major scam indicator for scholarships/internships.",
    });
    riskPoints += 4;
  } else {
    checks.push({
      label: "Payment / fee check",
      status: "pass",
      detail: "No suspicious upfront payment or wallet-transfer language found.",
    });
  }

  if (chatOnlyRedFlag) {
    checks.push({
      label: "Contact channel",
      status: "warn",
      detail: "Uses informal email/WhatsApp/Telegram channel instead of an institutional portal.",
    });
    riskPoints += 2;
  }

  if (urgencyRedFlag) {
    checks.push({
      label: "Claim realism",
      status: "fail",
      detail: "Contains unrealistic 'guaranteed visa / no documents' claims.",
    });
    riskPoints += 3;
  }

  const confidence =
    riskPoints >= 4 ? "Low" : riskPoints >= 2 ? "Medium" : "High";

  return { confidence, checks, riskPoints };
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => null);
    const url = typeof body?.url === "string" ? body.url.trim() : "";
    const text = typeof body?.text === "string" ? body.text.trim() : "";

    if (!url && text.length < 15) {
      return Response.json(
        { ok: false, error: "Paste an opportunity URL or description to check." },
        { status: 400 }
      );
    }

    const heuristic = runHeuristics(url, text);

    const prompt = [
      "You are TALAASH AI's Opportunity Authenticity & Scam Advisor.",
      "Review the heuristic checks and the pasted opportunity URL/text. Never claim 100% verification; give a concise, practical trust assessment.",
      'Return ONLY valid JSON: { "summary": "1-2 sentence assessment", "advice": "1 concrete next step to verify officially" }',
      "",
      `Heuristic confidence: ${heuristic.confidence}`,
      `Checks: ${JSON.stringify(heuristic.checks)}`,
      `URL: ${url || "(none)"}`,
      `Description: ${text.slice(0, 2000) || "(none)"}`,
    ].join("\n");

    let summary =
      heuristic.confidence === "High"
        ? "No obvious scam indicators detected in the link or text. Still confirm eligibility and deadlines directly on the official portal."
        : heuristic.confidence === "Medium"
        ? "Some caution flags were found. Verify this listing on the official university or company website before sharing personal documents."
        : "Multiple scam red flags detected. Do not pay fees or send sensitive documents without independent official confirmation.";
    let advice = "Cross-check the program name on the official institution website.";
    let source = "fallback";

    try {
      const raw = await askDNotifierAI(prompt, 12000);
      const parsed = AiTrustSchema.parse(JSON.parse(stripMarkdownFences(raw)));
      summary = parsed.summary;
      advice = parsed.advice || advice;
      source = "ai";
    } catch (err) {
      console.error("[/api/verify] AI failed, using heuristic summary:", err?.message || err);
    }

    return Response.json(
      {
        ok: true,
        source,
        report: {
          confidence: heuristic.confidence,
          checks: heuristic.checks,
          summary,
          advice,
          disclaimer:
            "Illustrative automated check — always verify directly on the official organization's website.",
        },
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("[/api/verify] Error:", err);
    return Response.json({ ok: false, error: "Failed to run trust check." }, { status: 500 });
  }
}
