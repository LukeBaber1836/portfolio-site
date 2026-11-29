// Pure display helpers for the analytics UI. Client-safe: no server imports.
import { RANGES, type Delta, type RangeKey, type SiteHealthCheck, type VitalRating, type WebVitals } from "./types";

const MINUS = "−";

function trimZero(s: string) {
  return s.replace(/\.0$/, "");
}

/** 1,234 below 10k; 12.3k / 10k / 1.2M above. */
export function formatCount(n: number): string {
  if (!Number.isFinite(n)) return "0";
  const v = Math.round(n);
  if (Math.abs(v) < 10_000) return v.toLocaleString("en-US");
  if (Math.abs(v) < 1_000_000) return `${trimZero((v / 1000).toFixed(1))}k`;
  return `${trimZero((v / 1_000_000).toFixed(1))}M`;
}

/** "1m 48s", "42s", "0s", "1h 5m". */
export function formatVisitTime(seconds: number): string {
  const total = Math.max(0, Math.round(Number.isFinite(seconds) ? seconds : 0));
  if (total < 60) return `${total}s`;
  if (total < 3600) return `${Math.floor(total / 60)}m ${total % 60}s`;
  return `${Math.floor(total / 3600)}h ${Math.floor((total % 3600) / 60)}m`;
}

export type DeltaDirection = "up" | "down" | "flat" | null;

/** Pieces of the delta sentence so the change itself can be coloured. */
export function deltaParts(
  delta: Delta,
  rangeKey: RangeKey,
  formatAbsolute: (n: number) => string = (n) => formatCount(n),
): { change: string | null; rest: string; direction: DeltaDirection } {
  const previous = `previous ${RANGES[rangeKey].label}`;
  if (!delta) return { change: null, rest: "No earlier data", direction: null };
  const raw = delta.kind === "percent" ? Math.round(delta.value * 100) : Math.round(delta.value);
  if (raw === 0) return { change: null, rest: `No change vs ${previous}`, direction: "flat" };
  const sign = raw > 0 ? "+" : MINUS;
  const body = delta.kind === "percent" ? `${Math.abs(raw)}%` : formatAbsolute(Math.abs(raw));
  return { change: `${sign}${body}`, rest: ` vs ${previous}`, direction: raw > 0 ? "up" : "down" };
}

/** "+12% vs previous 30 days", "+4 vs previous 30 days", "No earlier data". */
export function formatDelta(delta: Delta, rangeKey: RangeKey): string {
  const p = deltaParts(delta, rangeKey);
  return `${p.change ?? ""}${p.rest}`;
}

export type VitalMetric = "lcp" | "inp" | "cls" | "fcp";

/** "2.4 s" for >= 1000 ms, else "840 ms"; CLS has two decimals and no unit. */
export function formatVital(metric: VitalMetric, p75: number): string {
  if (metric === "cls") return p75.toFixed(2);
  if (p75 >= 1000) return `${trimZero((p75 / 1000).toFixed(1))} s`;
  return `${Math.round(p75)} ms`;
}

export function ratingLabel(rating: VitalRating): string {
  return rating === "good" ? "Good" : rating === "needs-improvement" ? "Could be better" : "Needs work";
}

/** Lighthouse bands: 90+ good, 50-89 needs improvement, below 50 poor. */
export function scoreBand(score: number): VitalRating {
  return score >= 90 ? "good" : score >= 50 ? "needs-improvement" : "poor";
}

const RATING_ORDER: Record<VitalRating, number> = { good: 0, "needs-improvement": 1, poor: 2 };

export type HealthVerdict = "good" | "needs-improvement" | "poor" | "unreachable" | "unknown";

/** Worst of the real-visitor vitals, else the Lighthouse performance band; unreachable overrides. */
export function healthVerdict(check: SiteHealthCheck | null, vitals: WebVitals | null): HealthVerdict {
  if (check && (check.httpStatus === null || check.httpStatus >= 500)) return "unreachable";
  const ratings = [vitals?.lcp, vitals?.inp, vitals?.cls].filter((v): v is NonNullable<typeof v> => !!v).map((v) => v.rating);
  if (ratings.length) return ratings.reduce((worst, r) => (RATING_ORDER[r] > RATING_ORDER[worst] ? r : worst));
  const perf = check?.scores.performance;
  if (perf !== null && perf !== undefined) return scoreBand(perf);
  return "unknown";
}

/** Short relative time: "just now", "5m ago", "3h ago", "2d ago". */
export function formatAgo(iso: string, now: number = Date.now()): string {
  const seconds = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (!Number.isFinite(seconds) || seconds < 60) return "just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86_400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86_400)}d ago`;
}

/** Smallest "nice" even maximum >= max, so the 3 ticks (0, half, max) are whole numbers. */
export function niceMax(max: number): number {
  if (!(max > 2)) return 2;
  const mag = 10 ** Math.floor(Math.log10(max));
  for (const m of [1, 1.2, 1.6, 2, 2.4, 3, 4, 5, 6, 8, 10]) {
    const v = Math.round(m * mag);
    if (v >= max && v % 2 === 0) return v;
  }
  return Math.ceil(max / 2) * 2;
}

/** Indices to label on the x axis: at most `max`, evenly spaced from the first point. */
export function labelIndices(count: number, max = 8): number[] {
  if (count <= 0) return [];
  const step = Math.ceil(count / max);
  const out: number[] = [];
  for (let i = 0; i < count; i += step) out.push(i);
  return out;
}
