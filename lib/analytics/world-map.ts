import "server-only";

import { geoEqualEarth, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import world from "world-atlas/countries-110m.json";

import { NUMERIC_TO_ALPHA2 } from "@/lib/analytics/geo-codes";

export const WORLD_SIZE = { width: 960, height: 440 } as const;

export type WorldShape = { id: string; code: string | null; name: string; d: string };

let shapes: WorldShape[] | null = null;

/** Country outlines as SVG paths (Equal Earth, Antarctica dropped). Computed once per server process. */
export function getWorldShapes(): WorldShape[] {
  if (shapes) return shapes;
  const topo = world as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>;
  const collection = feature(topo, topo.objects.countries);
  const features = collection.features.filter((f) => f.id !== "010");
  const projection = geoEqualEarth().fitSize([WORLD_SIZE.width, WORLD_SIZE.height], { type: "FeatureCollection", features });
  const path = geoPath(projection).digits(1);
  shapes = features
    .map((f) => {
      const id = String(f.id ?? f.properties?.name ?? "");
      return { id, code: NUMERIC_TO_ALPHA2[id] ?? null, name: f.properties?.name ?? "", d: path(f) ?? "" };
    })
    .filter((s) => s.d);
  return shapes;
}
