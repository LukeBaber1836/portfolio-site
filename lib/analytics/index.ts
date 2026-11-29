import "server-only";

import { eq } from "drizzle-orm";
import { unstable_cache } from "next/cache";

import { requireAdmin } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { projects, siteAnalytics, type SiteAnalyticsRow } from "@/lib/db/schema";
import { adminErrorMessage, isPersistentError, PostHogError, runHogQL, type PostHogConnection } from "@/lib/analytics/posthog";
import { breakdownsQuery, overviewQuery, rangeDays, seriesQuery, vitalsQuery } from "@/lib/analytics/queries";
import { openSecret } from "@/lib/analytics/secret";
import { regionOfHost } from "@/lib/analytics/target";
import { transformBreakdowns, transformOverview, transformSeries, transformVitals } from "@/lib/analytics/transform";
import {
  RANGES,
  type AnalyticsConnectionSummary,
  type AnalyticsDashboard,
  type AnalyticsResult,
  type RangeKey,
  type WebVitals,
} from "@/lib/analytics/types";

const KEY_UNREADABLE = "Stored API key can't be read — re-enter it.";

export const analyticsTag = (projectId: string) => `analytics:${projectId}`;

type Loaded = { row: SiteAnalyticsRow; productionUrl: string | null };

async function loadConnection(projectId: string): Promise<Loaded | null> {
  const [hit] = await db
    .select({ row: siteAnalytics, productionUrl: projects.productionUrl })
    .from(siteAnalytics)
    .innerJoin(projects, eq(projects.id, siteAnalytics.projectId))
    .where(eq(siteAnalytics.projectId, projectId));
  return hit ?? null;
}

/**
 * Persists the connection's last_error without bumping updated_at (which is part of the cache key).
 * Only writes when the value actually changes.
 */
async function recordConnectionError(row: SiteAnalyticsRow, message: string | null) {
  if ((row.lastError ?? null) === message) return;
  try {
    await db
      .update(siteAnalytics)
      .set({ lastError: message, updatedAt: row.updatedAt })
      .where(eq(siteAnalytics.projectId, row.projectId));
  } catch (err) {
    console.error("[analytics] failed to record connection state", err);
  }
}

function decryptKey(row: SiteAnalyticsRow): string {
  try {
    return openSecret(row.apiKeyCiphertext);
  } catch {
    throw new PostHogError("auth", null, KEY_UNREADABLE, KEY_UNREADABLE);
  }
}

function toConnection(row: SiteAnalyticsRow): PostHogConnection {
  return { host: row.host, posthogProjectId: row.posthogProjectId, apiKey: decryptKey(row) };
}

async function fetchDashboard(loaded: Loaded, range: RangeKey): Promise<AnalyticsDashboard> {
  const conn = toConnection(loaded.row);
  const days = rangeDays(range);
  const overview = overviewQuery(range);
  const series = seriesQuery(range);
  const breakdowns = breakdownsQuery(range);

  // Exactly three queries at once: PostHog allows 3 concurrent per project.
  const [overviewRes, seriesRes, breakdownsRes] = await Promise.all([
    runHogQL(conn, overview.query, overview),
    runHogQL(conn, series.query, series),
    runHogQL(conn, breakdowns.query, breakdowns),
  ]);

  const { kpis, hasData, today } = transformOverview(overviewRes, days);
  return {
    range,
    bucket: RANGES[range].bucket,
    fetchedAt: new Date().toISOString(),
    hasData,
    kpis,
    series: transformSeries(seriesRes, range, today),
    ...transformBreakdowns(breakdownsRes, loaded.productionUrl),
  };
}

function errorMessage(err: unknown): string {
  return err instanceof PostHogError && err.detail === KEY_UNREADABLE ? KEY_UNREADABLE : adminErrorMessage(err);
}

/** Bump when the cached dashboard/vitals shape changes so old entries are never served. */
const CACHE_VERSION = "2";

/**
 * Failures aren't stored in the data cache, so without this every page view during an outage,
 * rate limit, or revoked key would re-run all the PostHog queries. Per instance, briefly.
 */
const FAILURE_TTL_MS = 60_000;
const recentFailures = new Map<string, { until: number; message: string }>();

function recentFailure(key: string) {
  const hit = recentFailures.get(key);
  if (hit && hit.until > Date.now()) return hit;
  if (hit) recentFailures.delete(key);
  return null;
}

/** Lets an admin refresh retry immediately instead of waiting out a remembered failure. */
export function forgetAnalyticsFailures(projectId: string) {
  for (const key of recentFailures.keys()) if (key.split("|").includes(projectId)) recentFailures.delete(key);
}

/** Inputs that change what the dashboard shows; any change is a cache miss. */
function cacheKey(loaded: Loaded) {
  return [CACHE_VERSION, loaded.row.projectId, loaded.row.updatedAt.toISOString(), loaded.productionUrl ?? ""];
}

/**
 * Dashboard for one connected site, cached ~15 min per (project, range) under tag `analytics:<projectId>`.
 * Does NOT check who is asking: the caller (portal page / admin page) must authorize first.
 * Never throws for PostHog problems; failures are returned (and only remembered for a minute).
 */

export async function getSiteAnalytics(projectId: string, range: RangeKey): Promise<AnalyticsResult> {
  const loaded = await loadConnection(projectId);
  if (!loaded) return { status: "not_connected" };

  // The API key is deliberately not part of the cache key; updatedAt changes whenever it does.
  const key = ["site-analytics", range, ...cacheKey(loaded)];
  const failed = recentFailure(key.join("|"));
  if (failed) return { status: "error", message: failed.message };

  try {
    const data = await unstable_cache(() => fetchDashboard(loaded, range), key, {
      revalidate: 900,
      tags: [analyticsTag(projectId)],
    })();
    // Reaching here after a miss means a fresh fetch worked; clear a stale error (no-op when already clear).
    if (loaded.row.lastError) await recordConnectionError(loaded.row, null);
    return { status: "ok", data };
  } catch (err) {
    const message = errorMessage(err);
    recentFailures.set(key.join("|"), { until: Date.now() + FAILURE_TTL_MS, message });
    if (isPersistentError(err)) await recordConnectionError(loaded.row, message);
    else if (!(err instanceof PostHogError)) console.error("[analytics] dashboard failed", err);
    return { status: "error", message };
  }
}

/** Real-visitor Core Web Vitals (p75, last 28 days), cached 1h. null when not connected or on any error. */
export async function getWebVitals(projectId: string): Promise<WebVitals | null> {
  const loaded = await loadConnection(projectId);
  if (!loaded) return null;
  const key = ["site-vitals", ...cacheKey(loaded)];
  if (recentFailure(key.join("|"))) return null;
  try {
    return await unstable_cache(
      async () => {
        const q = vitalsQuery();
        return transformVitals(await runHogQL(toConnection(loaded.row), q.query, q), new Date().toISOString());
      },
      key,
      { revalidate: 3600, tags: [analyticsTag(projectId)] },
    )();
  } catch (err) {
    recentFailures.set(key.join("|"), { until: Date.now() + FAILURE_TTL_MS, message: errorMessage(err) });
    if (!(err instanceof PostHogError)) console.error("[analytics] web vitals failed", err);
    return null;
  }
}

/** Admin-only connection summary (no secret). null when the project has no connection. */
export async function getConnectionSummary(projectId: string): Promise<AnalyticsConnectionSummary | null> {
  await requireAdmin();
  const [row] = await db.select().from(siteAnalytics).where(eq(siteAnalytics.projectId, projectId));
  if (!row) return null;
  return {
    projectId: row.projectId,
    host: row.host,
    region: regionOfHost(row.host),
    posthogProjectId: row.posthogProjectId,
    apiKeyHint: row.apiKeyHint,
    clientVisible: row.clientVisible,
    lastVerifiedAt: row.lastVerifiedAt?.toISOString() ?? null,
    lastError: row.lastError,
  };
}
