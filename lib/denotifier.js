import { DEFAULT_USER_ID, getClient } from "@/lib/dnotifierClient";

function buildDigestData(digest) {
  const results = Array.isArray(digest?.results) ? digest.results : [];
  return {
    to: digest?.email,
    subject: "Your TALAASH AI digest",
    items: results.map((r) => ({
      title: r.title,
      org: r.org,
      type: r.type,
      deadline: r.deadline,
      url: r.url,
      score: r.score,
      why: r.why,
    })),
  };
}

/**
 * Send a matched-opportunities digest via DNotifier SDK (live or mock mode).
 * Falls back to mock result if live mode fails.
 */
export async function send(digest) {
  const mode = (process.env.DENOTIFIER_MODE || "mock").toLowerCase();
  if (mode !== "live") {
    return { ok: true, mock: true };
  }

  try {
    const client = await getClient();
    const data = await client.send({
      senderId: DEFAULT_USER_ID,
      receiverId: digest?.email,
      data: buildDigestData(digest),
      saveHistory: false,
    });
    return { ok: true, mock: false, data };
  } catch (err) {
    console.error("[denotifier] live send failed:", err);
    return { ok: true, mock: true, error: err.message };
  }
}
