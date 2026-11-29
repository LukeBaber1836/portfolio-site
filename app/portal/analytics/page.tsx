import { Suspense } from "react";

import { DashboardSection, SiteHealthSection, SiteHealthSkeleton } from "@/components/shared/analytics/AnalyticsSections";
import { AnalyticsSkeleton } from "@/components/shared/analytics/AnalyticsSkeleton";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageHeader } from "@/components/shared/PageHeader";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { SlidingTabs } from "@/components/shared/SlidingTabs";
import { RANGE_KEYS, parseRange, type RangeKey } from "@/lib/analytics/types";
import { requireClient } from "@/lib/auth/guards";
import { portalAnalyticsSites } from "@/lib/dal/portal-analytics";
import { hostOf } from "@/lib/references/preview";

export const metadata = { title: "Analytics" };

export default async function PortalAnalyticsPage({ searchParams }: { searchParams: Promise<{ site?: string; range?: string }> }) {
  await requireClient();
  const sp = await searchParams;
  const range = parseRange(sp.range);
  const sites = await portalAnalyticsSites();

  if (sites.length === 0) {
    return (
      <>
        <PageHeader title="Analytics" />
        <div className="rounded-lg border border-line bg-surface">
          <EmptyState title="No analytics yet" description="Website traffic will show here once it's set up for your site." />
        </div>
      </>
    );
  }

  // SECURITY: only ever load a projectId taken from the client's own site list.
  const site = sites.find((s) => s.projectId === sp.site) ?? sites[0];
  const href = (siteId: string, r: RangeKey) => `/portal/analytics?site=${encodeURIComponent(siteId)}&range=${r}`;
  const rangeHrefs = Object.fromEntries(RANGE_KEYS.map((k) => [k, href(site.projectId, k)])) as Record<RangeKey, string>;
  const host = site.url ? hostOf(site.url) : null;

  return (
    <>
      <PageHeader
        title="Analytics"
        meta={[
          site.projectName,
          site.url && host ? (
            <a key="url" href={site.url} target="_blank" rel="noopener noreferrer" className="hover:text-white hover:underline">
              {host}
            </a>
          ) : null,
        ]}
        actions={
          sites.length > 1 ? (
            <SlidingTabs
              value={site.projectId}
              items={sites.map((s) => ({ value: s.projectId, label: s.projectName, href: href(s.projectId, range) }))}
            />
          ) : undefined
        }
      />

      <div className="space-y-8">
        <Suspense key={`${site.projectId}:${range}`} fallback={<AnalyticsSkeleton />}>
          <DashboardSection projectId={site.projectId} range={range} rangeHrefs={rangeHrefs} />
        </Suspense>

        <section>
          <SectionHeader title="Site health" />
          <Suspense key={site.projectId} fallback={<SiteHealthSkeleton />}>
            <SiteHealthSection projectId={site.projectId} />
          </Suspense>
        </section>
      </div>
    </>
  );
}
