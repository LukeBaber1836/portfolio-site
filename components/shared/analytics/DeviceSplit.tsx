import { AnalyticsPanel, BreakdownList } from "@/components/shared/analytics/Breakdown";
import type { BreakdownRow } from "@/lib/analytics/types";

// Neutral lightness ramp: the traffic chart already holds this region's gold.
const TONES = ["bg-white/70", "bg-white/40", "bg-white/20", "bg-white/10"];

/** Device split bar + legend with shares, then the top browsers. */
export function DeviceSplit({ rows, browsers }: { rows: BreakdownRow[]; browsers: BreakdownRow[] }) {
  const total = rows.reduce((s, r) => s + r.visitors, 0);
  const parts = rows
    .filter((r) => r.visitors > 0)
    .map((r, i) => ({ ...r, pct: (r.visitors / total) * 100, tone: TONES[Math.min(i, TONES.length - 1)] }));

  return (
    <AnalyticsPanel title="Devices">
      {parts.length === 0 ? (
        <p className="py-6 text-[13px] text-fg-3">No data for this period.</p>
      ) : (
        <div className="space-y-4 pt-2">
          <div
            className="flex h-2 gap-0.5 overflow-hidden rounded-full"
            role="img"
            aria-label={parts.map((p) => `${p.label} ${Math.round(p.pct)}%`).join(", ")}
          >
            {parts.map((p) => (
              <span key={p.key} className={`h-full rounded-[2px] ${p.tone}`} style={{ width: `${p.pct}%` }} title={`${p.label}: ${Math.round(p.pct)}%`} />
            ))}
          </div>
          <ul className="space-y-1">
            {parts.map((p) => (
              <li key={p.key} className="flex h-7 items-center justify-between gap-3 text-[13px]">
                <span className="flex min-w-0 items-center gap-2 text-white">
                  <span aria-hidden className={`size-2 shrink-0 rounded-[2px] ${p.tone}`} />
                  <span className="truncate">{p.label}</span>
                </span>
                <span className="tabular-nums text-fg-2">{p.pct < 1 ? "<1" : Math.round(p.pct)}%</span>
              </li>
            ))}
          </ul>
          {browsers.length > 0 && (
            <div className="border-t border-line pt-3">
              <BreakdownList rows={browsers} columnLabel="Browser" />
            </div>
          )}
        </div>
      )}
    </AnalyticsPanel>
  );
}
