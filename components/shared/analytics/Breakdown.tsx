"use client";

import { useState } from "react";

import { SlidingTabs } from "@/components/shared/SlidingTabs";
import { formatCount } from "@/lib/analytics/format";
import type { BreakdownRow } from "@/lib/analytics/types";

const VISIBLE = 6;

/** Flat panel shell shared by the breakdown lists: hairline border, quiet title row, no nested cards. */
export function AnalyticsPanel({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-line bg-surface">
      <div className="flex min-h-12 items-center justify-between gap-3 px-4 pt-2">
        <h3 className="text-sm font-semibold text-white">{title}</h3>
        {action}
      </div>
      <div className="px-4 pb-3 pt-1">{children}</div>
    </section>
  );
}

/** Rows with an inline magnitude bar behind each; top 6 with a "Show all" toggle. */
export function BreakdownList({ rows, columnLabel }: { rows: BreakdownRow[]; columnLabel: string }) {
  const [all, setAll] = useState(false);
  if (rows.length === 0) return <p className="py-6 text-[13px] text-fg-3">No data for this period.</p>;
  const shown = all ? rows : rows.slice(0, VISIBLE);
  return (
    <div>
      <div className="flex items-center justify-between px-2 pb-1 text-xs text-fg-3">
        <span>{columnLabel}</span>
        <span>Visitors</span>
      </div>
      <ul>
        {shown.map((r) => (
          <li key={r.key} className="relative flex h-8 items-center justify-between gap-3 px-2 text-[13px]">
            <span
              aria-hidden
              className="absolute inset-y-0.5 left-0 rounded-sm bg-white/[0.04]"
              style={{ width: `${Math.max(0, Math.min(1, r.fill)) * 100}%` }}
            />
            <span className="relative min-w-0 flex-1 truncate text-white" title={r.label}>
              {r.label}
            </span>
            <span className="relative tabular-nums text-fg-2">{formatCount(r.visitors)}</span>
          </li>
        ))}
      </ul>
      {rows.length > VISIBLE && (
        <button
          type="button"
          onClick={() => setAll((v) => !v)}
          className="mt-1 rounded-md px-2 py-1 text-xs text-fg-3 transition-colors hover:text-white"
        >
          {all ? "Show less" : `Show all ${rows.length}`}
        </button>
      )}
    </div>
  );
}

/** "Sources" panel: channels vs referrers. */
export function SourcesPanel({ channels, referrers }: { channels: BreakdownRow[]; referrers: BreakdownRow[] }) {
  const [tab, setTab] = useState<"channels" | "referrers">("channels");
  return (
    <AnalyticsPanel
      title="Sources"
      action={
        <SlidingTabs
          size="sm"
          value={tab}
          onChange={(v) => setTab(v as "channels" | "referrers")}
          items={[
            { value: "channels", label: "Channels" },
            { value: "referrers", label: "Referrers" },
          ]}
        />
      }
    >
      {/* key resets the show-all state when switching tabs */}
      <BreakdownList key={tab} rows={tab === "channels" ? channels : referrers} columnLabel={tab === "channels" ? "Channel" : "Referrer"} />
    </AnalyticsPanel>
  );
}
