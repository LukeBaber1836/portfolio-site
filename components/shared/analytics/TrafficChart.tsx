"use client";

import { useState } from "react";
import { Info } from "lucide-react";

import { SlidingTabs } from "@/components/shared/SlidingTabs";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { formatCount, labelIndices, niceMax } from "@/lib/analytics/format";
import type { SeriesPoint } from "@/lib/analytics/types";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

type Metric = "visitors" | "pageviews";

const HEIGHT = 200;
const NAMES: Record<Metric, string> = { visitors: "Visitors", pageviews: "Pageviews" };

function pointTitle(p: SeriesPoint, bucket: "day" | "week") {
  if (p.partial) return bucket === "day" ? "Today so far" : "This week so far";
  return bucket === "day" ? formatDate(p.bucket, "EEE, MMM d") : `Week of ${formatDate(p.bucket, "MMM d")}`;
}

/**
 * One column per bucket. Visitors use the brushed-gold bar; pageviews a neutral tone.
 * Hairline grid, 3 y-ticks, hover/focus tooltip, equivalent sr-only table (see WeeklyHoursChart).
 */
export function TrafficChart({ series, bucket }: { series: SeriesPoint[]; bucket: "day" | "week" }) {
  const [metric, setMetric] = useState<Metric>("visitors");
  const [active, setActive] = useState<number | null>(null);
  const n = series.length;
  const max = niceMax(Math.max(0, ...series.map((p) => p[metric])));
  const ticks = [0, max / 2, max];
  const labelAt = labelIndices(n);
  const maxBar = n <= 10 ? 32 : n <= 31 ? 24 : n <= 60 ? 14 : 10;
  const gap = n > 40 ? 2 : 4;

  return (
    <figure className="rounded-lg border border-line bg-surface p-4">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <h3 className="text-sm font-semibold text-white">{NAMES[metric]}</h3>
          <MetricInfo />
        </div>
        <SlidingTabs
          size="sm"
          value={metric}
          onChange={(v) => setMetric(v as Metric)}
          items={[
            { value: "visitors", label: "Visitors" },
            { value: "pageviews", label: "Pageviews" },
          ]}
        />
      </div>

      <div className="relative flex gap-3">
        <div className="relative w-9 shrink-0 text-right text-[11px] tabular-nums text-fg-3" style={{ height: HEIGHT }} aria-hidden>
          {ticks.map((t) => (
            <span key={t} className="absolute right-0 -translate-y-1/2" style={{ top: HEIGHT - (t / max) * HEIGHT }}>
              {formatCount(t)}
            </span>
          ))}
        </div>

        <div className="relative min-w-0 flex-1" style={{ height: HEIGHT }}>
          {ticks.map((t) => (
            <div key={t} className="absolute inset-x-0 h-px bg-white/[0.05]" style={{ top: HEIGHT - (t / max) * HEIGHT }} />
          ))}

          <div className="absolute inset-0 flex items-end" style={{ gap }}>
            {series.map((p, i) => {
              const value = p[metric];
              const h = value > 0 ? Math.max(2, (value / max) * HEIGHT) : 0;
              const isActive = active === i;
              const align = i < n * 0.2 ? "left-0" : i > n * 0.8 ? "right-0" : "left-1/2 -translate-x-1/2";
              return (
                <div
                  key={p.bucket}
                  tabIndex={0}
                  role="img"
                  aria-label={`${pointTitle(p, bucket)}: ${p.visitors} visitors, ${p.pageviews} pageviews`}
                  onPointerEnter={() => setActive(i)}
                  onPointerLeave={() => setActive(null)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  className="relative flex h-full min-w-0 flex-1 cursor-default flex-col items-center justify-end rounded-sm outline-none hover:bg-white/[0.03] focus-visible:bg-white/[0.04]"
                >
                  {h > 0 && (
                    <div
                      style={{ height: h, maxWidth: maxBar }}
                      className={cn(
                        "w-full rounded-t-[2px] transition-[filter] duration-150",
                        metric === "visitors" ? "gold-bar" : "bg-fg-2/70",
                        p.partial && "opacity-50",
                        isActive && "brightness-125",
                      )}
                    />
                  )}
                  {isActive && (
                    <div
                      className={cn(
                        "pointer-events-none absolute bottom-full z-10 mb-2 w-max min-w-36 rounded-md border border-white/[0.08] bg-popover px-3 py-2 text-xs shadow-[0_8px_24px_rgba(0,0,0,0.4)]",
                        align,
                      )}
                    >
                      <p className="mb-1.5 text-fg-3">{pointTitle(p, bucket)}</p>
                      <p className="flex items-center justify-between gap-4 text-fg-2">
                        Visitors <strong className="tabular-nums text-white">{p.visitors.toLocaleString("en-US")}</strong>
                      </p>
                      <p className="flex items-center justify-between gap-4 text-fg-2">
                        Pageviews <strong className="tabular-nums text-white">{p.pageviews.toLocaleString("en-US")}</strong>
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="relative ml-12 mt-2 h-4 text-[11px] text-fg-3" aria-hidden>
        {labelAt.map((i, k) => (
          <span
            key={series[i].bucket}
            className={cn("absolute -translate-x-1/2 whitespace-nowrap", k % 2 === 1 && "max-sm:hidden")}
            style={{ left: `${((i + 0.5) / n) * 100}%` }}
          >
            {formatDate(series[i].bucket, "MMM d")}
          </span>
        ))}
      </div>

      <table className="sr-only">
        <caption>{bucket === "day" ? "Visitors and pageviews per day" : "Visitors and pageviews per week"}</caption>
        <thead>
          <tr>
            <th>{bucket === "day" ? "Day" : "Week of"}</th>
            <th>Visitors</th>
            <th>Pageviews</th>
          </tr>
        </thead>
        <tbody>
          {series.map((p) => (
            <tr key={p.bucket}>
              <td>{formatDate(p.bucket)}</td>
              <td>{p.visitors}</td>
              <td>{p.pageviews}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

/** "What's the difference?" note for the chart title: visitors vs pageviews. */
function MetricInfo() {
  return (
    <TooltipProvider delayDuration={100}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-label="Visitors vs pageviews"
            className="inline-flex size-5 items-center justify-center rounded-md text-fg-3 transition-colors hover:text-white focus-visible:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
          >
            <Info className="size-3.5" aria-hidden />
          </button>
        </TooltipTrigger>
        <TooltipContent side="bottom" align="start" className="max-w-64 space-y-2.5 px-3 py-2.5">
          <p>
            <strong className="block font-semibold text-white">Visitor</strong>
            <span className="text-fg-2">A person who came to the site. They count once, however many pages they open.</span>
          </p>
          <p>
            <strong className="block font-semibold text-white">Page View</strong>
            <span className="text-fg-2">Each time a page loads. One visitor opening three pages makes three page views.</span>
          </p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
