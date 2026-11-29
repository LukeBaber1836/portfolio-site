import { deltaParts } from "@/lib/analytics/format";
import type { Delta, RangeKey } from "@/lib/analytics/types";

/**
 * Stat hint: "+12% vs previous 30 days" with the change itself subtly coloured.
 * `title` carries the plain-language definition of the metric.
 */
export function DeltaHint({
  delta,
  range,
  title,
  colour = true,
  formatAbsolute,
}: {
  delta: Delta;
  range: RangeKey;
  title?: string;
  colour?: boolean;
  formatAbsolute?: (n: number) => string;
}) {
  const p = deltaParts(delta, range, formatAbsolute);
  const tone = !colour ? "" : p.direction === "up" ? "text-success" : p.direction === "down" ? "text-danger" : "";
  return (
    <span title={title}>
      {p.change && <span className={tone}>{p.change}</span>}
      {/* Narrow phones show just the change; the comparison period returns from sm up. */}
      <span className={p.change ? "max-sm:sr-only" : undefined}>{p.rest}</span>
    </span>
  );
}
