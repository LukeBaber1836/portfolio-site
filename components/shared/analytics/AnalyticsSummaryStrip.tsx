import { DeltaHint } from "@/components/shared/analytics/DeltaHint";
import { Stat, StatStrip } from "@/components/shared/StatStrip";
import { formatCount } from "@/lib/analytics/format";
import type { AnalyticsDashboard } from "@/lib/analytics/types";

/** Compact stat strip for overview pages. Every stat links to `href` when given. */
export function AnalyticsSummaryStrip({ data, href }: { data: AnalyticsDashboard; href?: string }) {
  const { kpis, range } = data;
  const top = data.pages[0];
  const waiting = data.hasData ? undefined : "Waiting for the first visitor";
  return (
    <StatStrip>
      <Stat
        label="Visitors"
        value={formatCount(kpis.visitors.value)}
        hint={waiting ?? <DeltaHint delta={kpis.visitors.delta} range={range} />}
        href={href}
      />
      <Stat
        label="Pageviews"
        value={formatCount(kpis.pageviews.value)}
        hint={waiting ? undefined : <DeltaHint delta={kpis.pageviews.delta} range={range} />}
        href={href}
      />
      <Stat
        label="Visits"
        value={formatCount(kpis.sessions.value)}
        hint={waiting ? undefined : <DeltaHint delta={kpis.sessions.delta} range={range} />}
        href={href}
      />
      <Stat
        label="Top page"
        value={top?.label ?? "—"}
        hint={top ? `${formatCount(top.visitors)} ${top.visitors === 1 ? "visitor" : "visitors"}` : undefined}
        href={href}
      />
    </StatStrip>
  );
}
