// Parsing of PageSpeed Insights v5 responses. Pure; no server imports.

export type PsiScores = { performance: number | null; accessibility: number | null; bestPractices: number | null; seo: number | null };
export type PsiLab = { lcpMs: number | null; fcpMs: number | null; cls: number | null; tbtMs: number | null };

type PsiJson = {
  error?: { message?: string; code?: number };
  lighthouseResult?: {
    categories?: Record<string, { score?: number | null } | undefined>;
    audits?: Record<string, { numericValue?: number | null } | undefined>;
  };
};

const score = (v: number | null | undefined) => (typeof v === "number" && Number.isFinite(v) ? Math.round(v * 100) : null);
const metric = (v: number | null | undefined) => (typeof v === "number" && Number.isFinite(v) ? v : null);

export function parsePsiResult(json: unknown): { scores: PsiScores; lab: PsiLab } | null {
  const lh = (json as PsiJson | null)?.lighthouseResult;
  if (!lh) return null;
  const cat = (id: string) => score(lh.categories?.[id]?.score);
  const audit = (id: string) => metric(lh.audits?.[id]?.numericValue);
  return {
    scores: { performance: cat("performance"), accessibility: cat("accessibility"), bestPractices: cat("best-practices"), seo: cat("seo") },
    lab: {
      lcpMs: audit("largest-contentful-paint"),
      fcpMs: audit("first-contentful-paint"),
      cls: audit("cumulative-layout-shift"),
      tbtMs: audit("total-blocking-time"),
    },
  };
}

/** Short, human-readable message from a PSI error body (e.g. quota exceeded). */
export function parsePsiError(json: unknown, status: number): string {
  const message = (json as PsiJson | null)?.error?.message;
  if (!message) return `HTTP ${status}`;
  if (/quota/i.test(message)) return "Quota exceeded";
  const firstLine = message.split(/[\n.]/)[0]?.trim() ?? message;
  return firstLine.length > 160 ? `${firstLine.slice(0, 157)}...` : firstLine;
}

const ENABLE_HINT = "Enable the PageSpeed Insights API on that Google Cloud project.";

/**
 * Classifies the response of a deliberately bad-URL PSI request made with a candidate key.
 * Google rejects an invalid key with 400 before it looks at the URL; anything else
 * (URL error, 5xx, 429) means the key itself got through.
 */
export function classifyPsiKeyCheck(status: number, json: unknown): "ok" | { error: string } {
  const err = (json as { error?: { status?: string; message?: string; details?: { reason?: string }[] } } | null)?.error;
  const message = err?.message ?? "";
  const reasons = (err?.details ?? []).map((d) => d?.reason);
  if (reasons.includes("API_KEY_INVALID") || /api key not valid/i.test(message)) {
    return { error: "Google rejected this key. Check that you copied all of it." };
  }
  if (reasons.includes("SERVICE_DISABLED") || /has not been used|is disabled/i.test(message)) {
    return { error: `That key's project has the API turned off. ${ENABLE_HINT}` };
  }
  if (err?.status === "PERMISSION_DENIED" || status === 403) {
    return { error: `Google denied this key. ${ENABLE_HINT} If the key is restricted, allow the PageSpeed Insights API.` };
  }
  return "ok";
}
