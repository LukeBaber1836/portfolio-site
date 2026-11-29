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
