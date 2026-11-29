import {
  RANGES,
  type AnalyticsDashboard,
  type BreakdownRow,
  type Delta,
  type Kpi,
  type RangeKey,
  type SeriesPoint,
  type Vital,
  type VitalRating,
  type WebVitals,
} from "@/lib/analytics/types";

// Pure row -> contract transforms for PostHog HogQL results. No server imports.

export type HogResult = { columns: string[]; rows: unknown[][] };

const MIN_BASE = 20;
const DAY_MS = 86_400_000;

// ---------- cell access ----------

function cellOf(res: HogResult, row: unknown[], name: string): unknown {
  const i = res.columns.indexOf(name);
  return i === -1 ? undefined : row[i];
}

function num(value: unknown): number {
  const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  return Number.isFinite(n) ? n : 0;
}

function numOrNull(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

// ---------- yyyy-MM-dd math (UTC, no local-timezone pitfalls) ----------

function ymdToMs(ymd: string): number {
  const [y, m, d] = ymd.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

function msToYmd(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function addDays(ymd: string, days: number): string {
  return msToYmd(ymdToMs(ymd) + days * DAY_MS);
}

/** Monday of the week containing `ymd`. */
export function mondayOf(ymd: string): string {
  const dow = new Date(ymdToMs(ymd)).getUTCDay(); // 0 = Sunday
  return addDays(ymd, -((dow + 6) % 7));
}

const isYmd = (s: string) => /^\d{4}-\d{2}-\d{2}/.test(s);

function parseTimestamp(value: unknown): number | null {
  if (typeof value !== "string" || !value) return null;
  const hasZone = /(Z|[+-]\d{2}:?\d{2})$/.test(value);
  const iso = value.includes("T") ? value : value.replace(" ", "T");
  const ms = Date.parse(hasZone || !iso.includes("T") ? iso : `${iso}Z`);
  // PostHog returns the epoch for min() over nothing.
  return Number.isFinite(ms) && ms > Date.UTC(2000, 0, 1) ? ms : null;
}

// ---------- deltas ----------

function countDelta(cur: number, prev: number): Delta {
  if (cur === 0 && prev === 0) return null;
  if (prev < MIN_BASE) return { kind: "absolute", value: cur - prev };
  return { kind: "percent", value: (cur - prev) / prev };
}

function kpi(value: number, previous: number, comparable: boolean, delta: Delta): Kpi {
  return { value, previous: comparable ? previous : null, delta: comparable ? delta : null };
}

export type OverviewResult = {
  kpis: AnalyticsDashboard["kpis"];
  hasData: boolean;
  /** Project-local "today" as yyyy-MM-dd (from PostHog), or null when unknown. */
  today: string | null;
};

export function transformOverview(res: HogResult, days: number): OverviewResult {
  const row = res.rows[0] ?? [];
  const get = (name: string) => cellOf(res, row, name);

  const visitors = num(get("visitors"));
  const prevVisitors = num(get("prev_visitors"));
  const pageviews = num(get("pageviews"));
  const prevPageviews = num(get("prev_pageviews"));
  const sessions = num(get("sessions"));
  const prevSessions = num(get("prev_sessions"));
  const avgDuration = num(get("avg_duration"));
  const prevAvgDuration = num(get("prev_avg_duration"));
  const bounce = num(get("bounce_rate"));
  const prevBounce = num(get("prev_bounce_rate"));

  const todayRaw = get("today");
  const today = typeof todayRaw === "string" && isYmd(todayRaw) ? todayRaw.slice(0, 10) : null;
  const firstSeen = parseTimestamp(get("first_seen"));

  const hasData = pageviews > 0 || prevPageviews > 0 || firstSeen !== null;

  // The previous period only counts when the site already existed at (the start of) it.
  let complete = false;
  if (today && firstSeen !== null) {
    const prevStart = ymdToMs(addDays(today, -(2 * days - 1)));
    complete = firstSeen < prevStart + (days / 4) * DAY_MS;
  }

  const durationOk = complete && prevSessions >= MIN_BASE && sessions >= 1;
  return {
    hasData,
    today,
    kpis: {
      visitors: kpi(visitors, prevVisitors, complete, countDelta(visitors, prevVisitors)),
      pageviews: kpi(pageviews, prevPageviews, complete, countDelta(pageviews, prevPageviews)),
      sessions: kpi(sessions, prevSessions, complete, countDelta(sessions, prevSessions)),
      avgDurationSeconds: kpi(
        avgDuration,
        prevAvgDuration,
        complete,
        durationOk && prevAvgDuration > 0 ? { kind: "percent", value: (avgDuration - prevAvgDuration) / prevAvgDuration } : null,
      ),
      bounceRate: kpi(bounce, prevBounce, complete, durationOk ? { kind: "absolute", value: bounce - prevBounce } : null),
    },
  };
}

// ---------- series ----------

export function transformSeries(res: HogResult, range: RangeKey, today: string | null): SeriesPoint[] {
  const { days, bucket } = RANGES[range];
  const end = today ?? new Date().toISOString().slice(0, 10);

  const byBucket = new Map<string, { visitors: number; pageviews: number }>();
  for (const row of res.rows) {
    const raw = cellOf(res, row, "bucket");
    if (typeof raw !== "string" || !isYmd(raw)) continue;
    byBucket.set(raw.slice(0, 10), { visitors: num(cellOf(res, row, "visitors")), pageviews: num(cellOf(res, row, "pageviews")) });
  }

  const weekly = bucket === "week";
  const first = weekly ? mondayOf(addDays(end, -(days - 1))) : addDays(end, -(days - 1));
  const last = weekly ? mondayOf(end) : end;
  const step = weekly ? 7 : 1;

  const points: SeriesPoint[] = [];
  for (let d = first; d <= last; d = addDays(d, step)) {
    const hit = byBucket.get(d);
    points.push({ bucket: d, visitors: hit?.visitors ?? 0, pageviews: hit?.pageviews ?? 0, partial: d === last });
  }
  return points;
}

// ---------- breakdowns ----------

type RawRow = { key: string; visitors: number; views: number };

function rowsOfKind(res: HogResult, kind: string): RawRow[] {
  const out: RawRow[] = [];
  for (const row of res.rows) {
    if (cellOf(res, row, "kind") !== kind) continue;
    const key = cellOf(res, row, "key");
    out.push({
      key: typeof key === "string" ? key.trim() : "",
      visitors: num(cellOf(res, row, "visitors")),
      views: num(cellOf(res, row, "views")),
    });
  }
  return out;
}

const isBlank = (key: string) => key === "" || key === "null" || key === "NULL";

function finish(rows: { key: string; label: string; visitors: number; views: number }[], limit?: number): BreakdownRow[] {
  const sorted = [...rows].sort((a, b) => b.visitors - a.visitors || b.views - a.views);
  const top = limit ? sorted.slice(0, limit) : sorted;
  const max = Math.max(0, ...top.map((r) => r.visitors));
  return top.map((r) => ({ ...r, fill: max > 0 ? r.visitors / max : 0 }));
}

/** Merge rows with the same label, summing counts (an upper bound for visitors, which is fine for display). */
function mergeByLabel(rows: { key: string; label: string; visitors: number; views: number }[]) {
  const merged = new Map<string, { key: string; label: string; visitors: number; views: number; best: number }>();
  for (const r of rows) {
    const hit = merged.get(r.label);
    if (!hit) merged.set(r.label, { ...r, best: r.visitors });
    else {
      hit.visitors += r.visitors;
      hit.views += r.views;
      if (r.visitors > hit.best) {
        hit.best = r.visitors;
        hit.key = r.key;
      }
    }
  }
  return [...merged.values()].map(({ best: _best, ...r }) => r);
}

export function hostOf(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`);
    return u.hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
}

let regionNames: Intl.DisplayNames | undefined;
export function countryLabel(code: string): string {
  try {
    regionNames ??= new Intl.DisplayNames(["en"], { type: "region" });
    return regionNames.of(code.toUpperCase()) ?? code;
  } catch {
    return code;
  }
}

export type Breakdowns = Pick<AnalyticsDashboard, "pages" | "channels" | "referrers" | "devices" | "browsers" | "countries">;

export function transformBreakdowns(res: HogResult, siteUrl: string | null): Breakdowns {
  const ownHost = hostOf(siteUrl);

  const pages = rowsOfKind(res, "page")
    .filter((r) => !isBlank(r.key))
    .map((r) => ({ ...r, label: r.key === "/" ? "Home" : r.key }));

  const channels = rowsOfKind(res, "channel")
    .filter((r) => !isBlank(r.key))
    .map((r) => ({ ...r, label: r.key }));

  const referrers = mergeByLabel(
    rowsOfKind(res, "referrer")
      .filter((r) => !isBlank(r.key) && r.key !== "$direct")
      .map((r) => ({ ...r, label: r.key.toLowerCase().replace(/^www\./, "") }))
      .filter((r) => r.label !== ownHost),
  );

  const labelOrUnknown = (r: RawRow) => (isBlank(r.key) ? { ...r, key: "", label: "Unknown" } : { ...r, label: r.key });
  const devices = rowsOfKind(res, "device").map(labelOrUnknown);
  const browsers = rowsOfKind(res, "browser").map(labelOrUnknown);
  const countries = rowsOfKind(res, "country").map((r) =>
    isBlank(r.key) ? { ...r, key: "", label: "Unknown" } : { ...r, label: countryLabel(r.key) },
  );

  return {
    pages: finish(pages),
    channels: finish(channels),
    referrers: finish(referrers, 10),
    devices: finish(devices),
    browsers: finish(browsers),
    countries: finish(countries),
  };
}

// ---------- web vitals ----------

export const MIN_VITAL_SAMPLES = 20;

// web.dev thresholds at p75: [good upper bound, poor lower bound].
const THRESHOLDS = {
  lcp: [2500, 4000],
  inp: [200, 500],
  cls: [0.1, 0.25],
  fcp: [1800, 3000],
} as const;

export function rateVital(metric: keyof typeof THRESHOLDS, p75: number): VitalRating {
  const [good, poor] = THRESHOLDS[metric];
  if (p75 <= good) return "good";
  return p75 > poor ? "poor" : "needs-improvement";
}

export function transformVitals(res: HogResult, fetchedAt: string): WebVitals {
  const row = res.rows[0] ?? [];
  const one = (metric: keyof typeof THRESHOLDS): Vital | null => {
    const p75 = numOrNull(cellOf(res, row, `${metric}_p75`));
    const samples = num(cellOf(res, row, `${metric}_n`));
    if (p75 === null || samples < MIN_VITAL_SAMPLES) return null;
    return { p75, samples, rating: rateVital(metric, p75) };
  };
  return { fetchedAt, lcp: one("lcp"), inp: one("inp"), cls: one("cls"), fcp: one("fcp") };
}
