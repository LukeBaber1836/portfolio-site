import { AnalyticsDashboardView } from "@/components/shared/analytics/AnalyticsDashboardView";
import { AnalyticsUnavailable } from "@/components/shared/analytics/AnalyticsUnavailable";
import { SiteHealthPanel } from "@/components/shared/analytics/SiteHealthPanel";
import { Skeleton } from "@/components/ui/skeleton";
import { getSiteAnalytics, getWebVitals } from "@/lib/analytics";
import type { AnalyticsResult, RangeKey } from "@/lib/analytics/types";
import { getLatestHealthCheck } from "@/lib/site-health";

// Async sections for <Suspense>: a cold PostHog fetch takes several seconds (each query is 2–6s and
// PostHog runs at most 3 at once per project), so pages stream these in instead of blocking on them.
// Callers must have authorized access to `projectId` already.

export async function DashboardSection({
  projectId,
  range,
  rangeHrefs,
  admin = false,
}: {
  projectId: string;
  range: RangeKey;
  rangeHrefs: Record<RangeKey, string>;
  admin?: boolean;
}) {
  const result = await getSiteAnalytics(projectId, range).catch(
    (e): AnalyticsResult => ({ status: "error", message: e instanceof Error ? e.message : "Failed to load analytics" }),
  );
  if (result.status !== "ok") return <AnalyticsUnavailable admin={admin} result={result} />;
  return <AnalyticsDashboardView data={result.data} rangeHrefs={rangeHrefs} />;
}

export async function SiteHealthSection({ projectId, admin = false, action }: { projectId: string; admin?: boolean; action?: React.ReactNode }) {
  const [vitals, check] = await Promise.all([getWebVitals(projectId).catch(() => null), getLatestHealthCheck(projectId).catch(() => null)]);
  return <SiteHealthPanel admin={admin} check={check} vitals={vitals} action={action} />;
}

export function SiteHealthSkeleton() {
  return <Skeleton className="h-[320px] rounded-lg" aria-hidden />;
}
