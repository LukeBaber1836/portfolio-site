import { RANGES, type RangeKey } from "@/lib/analytics/types";

// HogQL builders. Every query uses `{filters}` so PostHog applies the project's test-account filters,
// and is sent with a `dateRange.date_from` that covers its whole window.

export type BuiltQuery = { query: string; dateFrom: string; name: string };

const DAY = "toStartOfDay(now())";

export function rangeDays(range: RangeKey) {
  return RANGES[range].days;
}

/** Current + previous period in one scan (3 levels: events -> sessions -> aggregates). */
export function overviewQuery(range: RangeKey): BuiltQuery {
  const n = rangeDays(range);
  return {
    name: "client-portal-overview",
    dateFrom: `-${2 * n + 1}d`,
    query: `SELECT
  uniqIf(pid, cur) AS visitors, uniqIf(pid, NOT cur) AS prev_visitors,
  sumIf(views, cur) AS pageviews, sumIf(views, NOT cur) AS prev_pageviews,
  countIf(cur) AS sessions, countIf(NOT cur) AS prev_sessions,
  avgIf(dur, cur) AS avg_duration, avgIf(dur, NOT cur) AS prev_avg_duration,
  avgIf(bounce, cur) AS bounce_rate, avgIf(bounce, NOT cur) AS prev_bounce_rate,
  min(started) AS first_seen,
  ${DAY} AS today
FROM (
  SELECT s_pid AS pid, s_views AS views, s_dur AS dur, s_bounce AS bounce, s_start AS started,
    s_start >= ${DAY} - INTERVAL ${n - 1} DAY AS cur
  FROM (
    SELECT any(person_id) AS s_pid, $session_id AS sid, count() AS s_views,
      any(session.$session_duration) AS s_dur, any(session.$is_bounce) AS s_bounce, min(timestamp) AS s_start
    FROM events
    WHERE event = '$pageview' AND timestamp >= ${DAY} - INTERVAL ${2 * n - 1} DAY AND {filters}
    GROUP BY sid
  )
)`,
  };
}

/** Daily (or Monday-week for 12m) visitors + pageviews. Missing buckets are filled in by the transform. */
export function seriesQuery(range: RangeKey): BuiltQuery {
  const { days, bucket } = RANGES[range];
  const weekly = bucket === "week";
  const bucketExpr = weekly ? "toStartOfWeek(timestamp, 1)" : "toStartOfDay(timestamp)";
  const from = weekly ? `toStartOfWeek(${DAY} - INTERVAL ${days - 1} DAY, 1)` : `${DAY} - INTERVAL ${days - 1} DAY`;
  return {
    name: "client-portal-series",
    dateFrom: `-${days + 7}d`,
    query: `SELECT ${bucketExpr} AS bucket, uniq(person_id) AS visitors, count() AS pageviews
FROM events
WHERE event = '$pageview' AND timestamp >= ${from} AND {filters}
GROUP BY bucket
ORDER BY bucket`,
  };
}

function breakdownPart(kind: string, expr: string, limit: number, days: number) {
  return `SELECT '${kind}' AS kind, toString(${expr}) AS key, uniq(person_id) AS visitors, count() AS views
  FROM events
  WHERE event = '$pageview' AND timestamp >= ${DAY} - INTERVAL ${days - 1} DAY AND {filters}
  GROUP BY key ORDER BY visitors DESC, views DESC LIMIT ${limit}`;
}

/** Top pages / channels / referrers / devices / browsers / countries for the current period. */
export function breakdownsQuery(range: RangeKey): BuiltQuery {
  const n = rangeDays(range);
  const parts = [
    breakdownPart("page", "properties.$pathname", 10, n),
    breakdownPart("channel", "session.$channel_type", 10, n),
    breakdownPart("referrer", "session.$entry_referring_domain", 12, n),
    breakdownPart("device", "properties.$device_type", 5, n),
    breakdownPart("browser", "properties.$browser", 6, n),
    // Every country (not just the top 10): the world map colours all of them.
    breakdownPart("country", "properties.$geoip_country_code", 250, n),
  ];
  return {
    name: "client-portal-breakdowns",
    dateFrom: `-${n + 1}d`,
    query: `SELECT kind, key, visitors, views FROM (\n  ${parts.join("\n  UNION ALL\n  ")}\n)`,
  };
}

export const VITALS_DAYS = 28;

/** p75 of each Core Web Vital over the last 28 days. */
export function vitalsQuery(): BuiltQuery {
  const metric = (m: string) => {
    const prop = `properties.$web_vitals_${m}_value`;
    return `quantileIf(0.75)(toFloat(${prop}), isNotNull(${prop})) AS ${m.toLowerCase()}_p75`;
  };
  const count = (m: string) => `countIf(isNotNull(properties.$web_vitals_${m}_value)) AS ${m.toLowerCase()}_n`;
  const metrics = ["LCP", "INP", "CLS", "FCP"];
  return {
    name: "client-portal-vitals",
    dateFrom: `-${VITALS_DAYS + 1}d`,
    query: `SELECT
  ${metrics.map(metric).join(",\n  ")},
  ${metrics.map(count).join(", ")}
FROM events
WHERE event = '$web_vitals' AND timestamp >= ${DAY} - INTERVAL ${VITALS_DAYS - 1} DAY AND {filters}`,
  };
}
