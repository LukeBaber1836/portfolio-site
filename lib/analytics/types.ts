// Shared contract between the analytics data layer (lib/analytics, lib/site-health) and the
// dashboard UI (components/shared/analytics). Client-safe: no server imports here.

/** Date range presets. "30d" is the default everywhere. */
export const RANGES = {
  "7d": { days: 7, bucket: "day", label: "7 days", long: "Last 7 days" },
  "30d": { days: 30, bucket: "day", label: "30 days", long: "Last 30 days" },
  "90d": { days: 90, bucket: "day", label: "90 days", long: "Last 90 days" },
  "12m": { days: 364, bucket: "week", label: "12 months", long: "Last 12 months" },
} as const;

export type RangeKey = keyof typeof RANGES;
export const RANGE_KEYS = Object.keys(RANGES) as RangeKey[];
export const DEFAULT_RANGE: RangeKey = "30d";

export function parseRange(value: string | string[] | undefined): RangeKey {
  const v = Array.isArray(value) ? value[0] : value;
  return v && v in RANGES ? (v as RangeKey) : DEFAULT_RANGE;
}

/**
 * Change vs the previous period of the same length.
 * - `percent` when the previous value is a meaningful base (≥ 20 for counts).
 * - `absolute` when the base is small (2 → 6 is "+4", not "+200%").
 * - `null` when there's no usable previous period (site is newer than two periods, or both are zero).
 * `value` is a fraction for percent (0.12 = +12%) and raw units for absolute.
 */
export type Delta = { kind: "percent" | "absolute"; value: number } | null;

export type Kpi = { value: number; previous: number | null; delta: Delta };

export type SeriesPoint = {
  /** Bucket start as `yyyy-MM-dd` in the PostHog project's timezone. */
  bucket: string;
  visitors: number;
  pageviews: number;
  /** The bucket that contains "now" — still filling up, drawn lighter. */
  partial: boolean;
};

export type BreakdownRow = {
  /** Raw value from PostHog (path, channel, domain, ISO country code, device type). */
  key: string;
  /** Display label ("/" → "Home page", "US" → "United States", "$direct" → "Direct"). */
  label: string;
  visitors: number;
  views: number;
  /** visitors / max(visitors) in this list, 0–1, for the inline bar width. */
  fill: number;
};

export type AnalyticsDashboard = {
  range: RangeKey;
  bucket: "day" | "week";
  /** ISO timestamp of when PostHog was queried (cache age shown as "Updated 5m ago"). */
  fetchedAt: string;
  /** False until the site has sent at least one pageview. Drives the "waiting for first visitor" state. */
  hasData: boolean;
  kpis: {
    visitors: Kpi;
    pageviews: Kpi;
    /** "Visits" in the UI. */
    sessions: Kpi;
    avgDurationSeconds: Kpi;
    /** 0–1. Shown only in secondary places, never as a headline tile. */
    bounceRate: Kpi;
  };
  /** Gap-filled: one point per day (or week for 12m), oldest first, last point may be partial. */
  series: SeriesPoint[];
  pages: BreakdownRow[];
  channels: BreakdownRow[];
  referrers: BreakdownRow[];
  devices: BreakdownRow[];
  browsers: BreakdownRow[];
  countries: BreakdownRow[];
};

export type VitalRating = "good" | "needs-improvement" | "poor";

export type Vital = {
  /** p75 over the window. ms for LCP/INP/FCP, unitless for CLS. */
  p75: number;
  samples: number;
  rating: VitalRating;
};

/** Real-visitor Core Web Vitals from PostHog `$web_vitals`, last 28 days. null = not enough samples. */
export type WebVitals = {
  fetchedAt: string;
  lcp: Vital | null;
  inp: Vital | null;
  cls: Vital | null;
  fcp: Vital | null;
};

/** Latest stored health check for a site (PageSpeed Insights mobile + direct checks). */
export type SiteHealthCheck = {
  url: string;
  checkedAt: string;
  /** HTTP status of GET <url>; null when the request failed outright. */
  httpStatus: number | null;
  responseMs: number | null;
  /** TLS certificate expiry (ISO); null when unknown. */
  tlsExpiresAt: string | null;
  /** Lighthouse category scores 0–100 (mobile); null when PSI failed or skipped. */
  scores: { performance: number | null; accessibility: number | null; bestPractices: number | null; seo: number | null };
  /** Lighthouse lab metrics (mobile). */
  lab: { lcpMs: number | null; fcpMs: number | null; cls: number | null; tbtMs: number | null } | null;
  /** Human-readable failure (PSI quota, timeout, DNS…) — shown to the admin only. */
  error: string | null;
};

/** What a page gets back from the loaders. Never throws for PostHog problems. */
export type AnalyticsResult =
  | { status: "ok"; data: AnalyticsDashboard }
  | { status: "not_connected" }
  | { status: "error"; message: string };

/** Admin-facing connection summary. Never includes the key itself. */
export type AnalyticsConnectionSummary = {
  projectId: string;
  host: string;
  /** "us" | "eu" when host is a PostHog cloud host, else "custom". */
  region: "us" | "eu" | "custom";
  posthogProjectId: string;
  /** e.g. "phx_…a1b2" */
  apiKeyHint: string;
  clientVisible: boolean;
  lastVerifiedAt: string | null;
  lastError: string | null;
};

/** A connected site as listed for a client (portal) or on the admin client page. */
export type AnalyticsSite = {
  projectId: string;
  projectName: string;
  /** Production URL of the project, if set. */
  url: string | null;
  clientVisible: boolean;
};
