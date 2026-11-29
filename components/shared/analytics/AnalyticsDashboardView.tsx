import { BreakdownList, AnalyticsPanel, SourcesPanel } from "@/components/shared/analytics/Breakdown";
import { DeltaHint } from "@/components/shared/analytics/DeltaHint";
import { DeviceSplit } from "@/components/shared/analytics/DeviceSplit";
import { TrafficChart } from "@/components/shared/analytics/TrafficChart";
import { WorldMapPanel } from "@/components/shared/analytics/WorldMapPanel";
import { EmptyState } from "@/components/shared/EmptyState";
import { SlidingTabs } from "@/components/shared/SlidingTabs";
import { Stat, StatStrip } from "@/components/shared/StatStrip";
import { formatAgo, formatCount, formatVisitTime } from "@/lib/analytics/format";
import { RANGES, RANGE_KEYS, type AnalyticsDashboard, type RangeKey } from "@/lib/analytics/types";

const DEFS = {
  visitors: "Different people who visited. Approximate: ad blockers and cleared cookies affect counts.",
  pageviews: "Pages loaded, including repeat views.",
  visits: "A visit ends after 30 minutes of inactivity.",
  time: "Average length of a visit.",
};

/** Range switcher + stats + traffic chart + breakdown panels. Server component; the chart and lists are client islands. */
export function AnalyticsDashboardView({ data, rangeHrefs }: { data: AnalyticsDashboard; rangeHrefs: Record<RangeKey, string> }) {
  const { kpis, range } = data;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SlidingTabs value={range} items={RANGE_KEYS.map((k) => ({ value: k, label: RANGES[k].label, href: rangeHrefs[k] }))} />
        <span className="text-xs text-fg-3">Updated {formatAgo(data.fetchedAt)}</span>
      </div>

      {!data.hasData ? (
        <div className="rounded-lg border border-line bg-surface">
          <EmptyState title="Waiting for the first visitor" description="Visits will show here once people start finding the site." />
        </div>
      ) : (
        <>
          <StatStrip>
            <Stat
              label="Visitors"
              value={formatCount(kpis.visitors.value)}
              hint={<DeltaHint delta={kpis.visitors.delta} range={range} title={DEFS.visitors} />}
            />
            <Stat
              label="Pageviews"
              value={formatCount(kpis.pageviews.value)}
              hint={<DeltaHint delta={kpis.pageviews.delta} range={range} title={DEFS.pageviews} />}
            />
            <Stat
              label="Visits"
              value={formatCount(kpis.sessions.value)}
              hint={<DeltaHint delta={kpis.sessions.delta} range={range} title={DEFS.visits} />}
            />
            <Stat
              label="Avg. visit time"
              value={formatVisitTime(kpis.avgDurationSeconds.value)}
              hint={
                <DeltaHint
                  delta={kpis.avgDurationSeconds.delta}
                  range={range}
                  title={DEFS.time}
                  colour={false}
                  formatAbsolute={formatVisitTime}
                />
              }
            />
          </StatStrip>

          <TrafficChart series={data.series} bucket={data.bucket} />

          <div className="grid gap-4 lg:grid-cols-2">
            <AnalyticsPanel title="Top pages">
              <BreakdownList rows={data.pages} columnLabel="Page" />
            </AnalyticsPanel>
            <SourcesPanel channels={data.channels} referrers={data.referrers} />
            <DeviceSplit rows={data.devices} browsers={data.browsers} />
            <AnalyticsPanel title="Countries">
              <BreakdownList rows={data.countries} columnLabel="Country" />
            </AnalyticsPanel>
            <div className="lg:col-span-2">
              <WorldMapPanel countries={data.countries} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
