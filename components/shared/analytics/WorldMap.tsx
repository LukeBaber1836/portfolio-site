"use client";

import { useRef, useState } from "react";

import { formatCount } from "@/lib/analytics/format";

export type MapShape = { id: string; code: string | null; name: string; d: string };
export type MapValue = { label: string; visitors: number };

// Single-hue gold ramp in five steps (log scale, so one big country doesn't wash out the rest).
const STEP_ALPHA = [0.2, 0.36, 0.54, 0.76, 1];
const gold = (alpha: number) => `rgba(243, 208, 118, ${alpha})`;
const EMPTY = "rgba(255, 255, 255, 0.06)";

function stepOf(visitors: number, max: number) {
  if (visitors <= 0 || max <= 0) return -1;
  if (max === 1) return STEP_ALPHA.length - 1;
  const t = Math.log1p(visitors) / Math.log1p(max);
  return Math.min(STEP_ALPHA.length - 1, Math.max(0, Math.ceil(t * STEP_ALPHA.length) - 1));
}

type Hover = { name: string; visitors: number; x: number; y: number };

/** Choropleth of visitors by country. Shapes are projected on the server; this only colours them and shows a tooltip. */
export function WorldMap({
  shapes,
  values,
  width,
  height,
}: {
  shapes: MapShape[];
  values: Record<string, MapValue>;
  width: number;
  height: number;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<Hover | null>(null);
  const max = Math.max(0, ...Object.values(values).map((v) => v.visitors));
  const total = Object.values(values).reduce((s, v) => s + v.visitors, 0);
  const top = Object.values(values)
    .sort((a, b) => b.visitors - a.visitors)
    .slice(0, 3)
    .map((v) => `${v.label} ${v.visitors}`)
    .join(", ");

  const place = (el: SVGPathElement, name: string, visitors: number, clientX?: number, clientY?: number) => {
    const box = boxRef.current?.getBoundingClientRect();
    if (!box) return;
    const r = el.getBoundingClientRect();
    const x = (clientX ?? r.left + r.width / 2) - box.left;
    const y = (clientY ?? r.top + r.height / 2) - box.top;
    setHover({ name, visitors, x, y });
  };

  return (
    <div ref={boxRef} className="relative" onPointerLeave={() => setHover(null)}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label={max > 0 ? `World map of visitors by country. Most visitors: ${top}.` : "World map: no location data for this period."}
      >
        {shapes.map((s) => {
          const v = s.code ? values[s.code] : undefined;
          const visitors = v?.visitors ?? 0;
          const step = stepOf(visitors, max);
          const name = v?.label ?? s.name;
          const interactive = visitors > 0;
          return (
            <path
              key={s.id}
              d={s.d}
              fill={step >= 0 ? gold(STEP_ALPHA[step]) : EMPTY}
              stroke="#18181b"
              strokeWidth={0.5}
              tabIndex={interactive ? 0 : -1}
              aria-label={interactive ? `${name}: ${visitors} visitors` : undefined}
              className="outline-none transition-[filter] duration-150 hover:brightness-125 focus-visible:brightness-125"
              onPointerMove={(e) => place(e.currentTarget, name, visitors, e.clientX, e.clientY)}
              onFocus={(e) => place(e.currentTarget, name, visitors)}
              onBlur={() => setHover(null)}
            />
          );
        })}
      </svg>

      {hover && (
        <div
          className="pointer-events-none absolute z-10 w-max -translate-x-1/2 -translate-y-[calc(100%+12px)] rounded-md border border-white/[0.08] bg-popover px-3 py-2 text-xs shadow-[0_8px_24px_rgba(0,0,0,0.4)]"
          style={{ left: hover.x, top: hover.y }}
        >
          <p className="text-white">{hover.name}</p>
          <p className="mt-0.5 text-fg-2">
            {hover.visitors > 0 ? (
              <>
                <strong className="font-medium tabular-nums text-white">{formatCount(hover.visitors)}</strong>{" "}
                {hover.visitors === 1 ? "visitor" : "visitors"}
                {total > 0 && <span className="text-fg-3"> · {Math.round((hover.visitors / total) * 100)}%</span>}
              </>
            ) : (
              "No visitors"
            )}
          </p>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-[11px] text-fg-3" aria-hidden>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-[2px]" style={{ background: EMPTY }} />
          No visitors
        </span>
        <span className="inline-flex items-center gap-1.5">
          Fewer
          {STEP_ALPHA.map((a) => (
            <span key={a} className="size-2.5 rounded-[2px]" style={{ background: gold(a) }} />
          ))}
          More
        </span>
      </div>
    </div>
  );
}
