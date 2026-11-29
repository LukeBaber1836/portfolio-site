import { AnalyticsSummaryStrip } from "@/components/shared/analytics/AnalyticsSummaryStrip";
import { AnalyticsUnavailable } from "@/components/shared/analytics/AnalyticsUnavailable";
import { getSiteAnalytics } from "@/lib/analytics";
import type { AnalyticsResult } from "@/lib/analytics/types";

/** Async 30-day summary for one project. Put inside Suspense; PostHog latency stays off the critical path. */
export async function AnalyticsSummaryLoader({ projectId }: { projectId: string }) {
  const result = await getSiteAnalytics(projectId, "30d").catch(
    (e): AnalyticsResult => ({ status: "error", message: e instanceof Error ? e.message : "Failed to load analytics" }),
  );
  if (result.status !== "ok") return <AnalyticsUnavailable admin result={result} />;
  return <AnalyticsSummaryStrip data={result.data} href={`/admin/projects/${projectId}/analytics`} />;
}
