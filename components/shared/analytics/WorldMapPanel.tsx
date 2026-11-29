import { AnalyticsPanel } from "@/components/shared/analytics/Breakdown";
import { WorldMap, type MapValue } from "@/components/shared/analytics/WorldMap";
import type { BreakdownRow } from "@/lib/analytics/types";
import { WORLD_SIZE, getWorldShapes } from "@/lib/analytics/world-map";

/** Full-width "Where visitors are" panel: country shapes projected on the server, coloured by visitors. */
export function WorldMapPanel({ countries }: { countries: BreakdownRow[] }) {
  const values: Record<string, MapValue> = {};
  for (const c of countries) if (c.key) values[c.key] = { label: c.label, visitors: c.visitors };
  const located = countries.filter((c) => c.key && c.visitors > 0).length;

  return (
    <AnalyticsPanel
      title="Where visitors are"
      action={<span className="text-xs text-fg-3">{located === 1 ? "1 country" : `${located} countries`}</span>}
    >
      <div className="pt-2">
        <WorldMap shapes={getWorldShapes()} values={values} width={WORLD_SIZE.width} height={WORLD_SIZE.height} />
      </div>
    </AnalyticsPanel>
  );
}
