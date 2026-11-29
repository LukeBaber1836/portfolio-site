import { describe, expect, it } from "vitest";

import { breakdownsQuery, overviewQuery, seriesQuery, vitalsQuery } from "./queries";
import { addDays, mondayOf, transformBreakdowns, transformOverview, transformSeries, transformVitals, type HogResult } from "./transform";

const OVERVIEW_COLS = [
  "visitors", "prev_visitors", "pageviews", "prev_pageviews", "sessions", "prev_sessions",
  "avg_duration", "prev_avg_duration", "bounce_rate", "prev_bounce_rate", "first_seen", "today",
];

function overview(values: Record<string, unknown>): HogResult {
  const base: Record<string, unknown> = {
    visitors: 39, prev_visitors: 27, pageviews: 50, prev_pageviews: 74, sessions: 40, prev_sessions: 49,
    avg_duration: 41.45, prev_avg_duration: 118.9, bounce_rate: 0.675, prev_bounce_rate: 0.551,
    first_seen: "2026-11-01T00:09:11.545000Z", today: "2026-11-29T00:00:00Z",
  };
  const merged = { ...base, ...values };
  return { columns: OVERVIEW_COLS, rows: [OVERVIEW_COLS.map((c) => merged[c])] };
}

describe("transformOverview", () => {
  it("computes percent / absolute / duration / bounce deltas when the previous period is complete", () => {
    // N = 7: previous period starts 2026-11-16; first_seen is well before that.
    const { kpis, hasData, today } = transformOverview(overview({ first_seen: "2026-11-10T00:00:00Z" }), 7);
    expect(hasData).toBe(true);
    expect(today).toBe("2026-11-29");
    expect(kpis.visitors.delta).toEqual({ kind: "percent", value: (39 - 27) / 27 });
    expect(kpis.visitors.previous).toBe(27);
    expect(kpis.sessions.delta).toEqual({ kind: "percent", value: (40 - 49) / 49 });
    expect(kpis.avgDurationSeconds.delta).toEqual({ kind: "percent", value: (41.45 - 118.9) / 118.9 });
    expect(kpis.bounceRate.delta).toEqual({ kind: "absolute", value: 0.675 - 0.551 });
  });

  it("uses absolute deltas for small bases", () => {
    const { kpis } = transformOverview(overview({ prev_visitors: 2, visitors: 6, prev_sessions: 5 }), 7);
    expect(kpis.visitors.delta).toEqual({ kind: "absolute", value: 4 });
    expect(kpis.avgDurationSeconds.delta).toBeNull();
    expect(kpis.bounceRate.delta).toBeNull();
  });

  it("returns null deltas for a site newer than the previous period's first quarter", () => {
    // prevStart = 2026-11-16, + 7/4 days = 2026-11-17T18:00
    const { kpis, hasData } = transformOverview(overview({ first_seen: "2026-11-20T10:00:00Z" }), 7);
    expect(hasData).toBe(true);
    expect(kpis.visitors.delta).toBeNull();
    expect(kpis.visitors.previous).toBeNull();
    expect(kpis.bounceRate.delta).toBeNull();
  });

  it("returns null when both counts are zero", () => {
    const { kpis } = transformOverview(overview({ visitors: 0, prev_visitors: 0, first_seen: "2026-10-01T00:00:00Z" }), 7);
    expect(kpis.visitors.delta).toBeNull();
  });

  it("handles an empty window (null / NaN / epoch)", () => {
    const res = overview({
      visitors: 0, prev_visitors: 0, pageviews: 0, prev_pageviews: 0, sessions: 0, prev_sessions: 0,
      avg_duration: "nan", prev_avg_duration: null, bounce_rate: null, prev_bounce_rate: "NaN", first_seen: "1970-01-01T00:00:00Z",
    });
    const { kpis, hasData } = transformOverview(res, 30);
    expect(hasData).toBe(false);
    expect(kpis.avgDurationSeconds.value).toBe(0);
    expect(kpis.visitors.delta).toBeNull();
    expect(transformOverview({ columns: OVERVIEW_COLS, rows: [] }, 30).hasData).toBe(false);
  });

  it("tolerates numbers arriving as strings", () => {
    const { kpis } = transformOverview(overview({ visitors: "39", prev_visitors: "27", first_seen: "2026-11-10T00:00:00Z" }), 7);
    expect(kpis.visitors.value).toBe(39);
  });
});

describe("date helpers", () => {
  it("adds days and finds Mondays", () => {
    expect(addDays("2026-11-29", -6)).toBe("2026-11-23");
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(mondayOf("2026-11-29")).toBe("2026-11-23"); // Sunday
    expect(mondayOf("2026-11-23")).toBe("2026-11-23");
  });
});

describe("transformSeries", () => {
  it("gap-fills days and marks today partial", () => {
    const res: HogResult = {
      columns: ["bucket", "visitors", "pageviews"],
      rows: [["2026-11-23T00:00:00Z", 3, 5], ["2026-11-27T00:00:00Z", "2", "4"]],
    };
    const s = transformSeries(res, "7d", "2026-11-29");
    expect(s.map((p) => p.bucket)).toEqual(["2026-11-23", "2026-11-24", "2026-11-25", "2026-11-26", "2026-11-27", "2026-11-28", "2026-11-29"]);
    expect(s[0]).toMatchObject({ visitors: 3, pageviews: 5, partial: false });
    expect(s[1]).toMatchObject({ visitors: 0, pageviews: 0 });
    expect(s[4]).toMatchObject({ visitors: 2, pageviews: 4 });
    expect(s.filter((p) => p.partial).map((p) => p.bucket)).toEqual(["2026-11-29"]);
  });

  it("uses the local date of tz-offset bucket strings", () => {
    const res: HogResult = { columns: ["bucket", "visitors", "pageviews"], rows: [["2026-11-28T00:00:00-06:00", 1, 1]] };
    const s = transformSeries(res, "7d", "2026-11-29");
    expect(s.find((p) => p.bucket === "2026-11-28")?.visitors).toBe(1);
  });

  it("builds Monday weeks for 12m", () => {
    const res: HogResult = { columns: ["bucket", "visitors", "pageviews"], rows: [["2026-11-23", 9, 12]] };
    const s = transformSeries(res, "12m", "2026-11-29");
    expect(s.at(-1)).toEqual({ bucket: "2026-11-23", visitors: 9, pageviews: 12, partial: true });
    expect(s[0].bucket).toBe(mondayOf(addDays("2026-11-29", -363)));
    expect(s).toHaveLength(52);
    expect(s.every((p, i) => i === 0 || p.bucket === addDays(s[i - 1].bucket, 7))).toBe(true);
  });
});

describe("transformBreakdowns", () => {
  const cols = ["kind", "key", "visitors", "views"];
  const res: HogResult = {
    columns: cols,
    rows: [
      ["page", "/contact", 26, 29],
      ["page", "/", 82, 151],
      ["page", "", 1, 1],
      ["channel", "Direct", 50, 80],
      ["referrer", "$direct", 60, 90],
      ["referrer", "www.google.com", 20, 30],
      ["referrer", "google.com", 5, 6],
      ["referrer", "www.example.com", 40, 50],
      ["referrer", "facebook.com", 8, 9],
      ["referrer", null, 3, 3],
      ["device", "Desktop", 70, 100],
      ["device", null, 2, 2],
      ["browser", "Chrome", 50, 70],
      ["browser", "", 1, 1],
      ["country", "US", 60, 90],
      ["country", "ZZZZ", 1, 1],
    ],
  };

  it("labels and sorts pages", () => {
    const { pages } = transformBreakdowns(res, "https://www.example.com");
    expect(pages.map((p) => [p.key, p.label])).toEqual([["/", "Home"], ["/contact", "/contact"]]);
    expect(pages[0].fill).toBe(1);
    expect(pages[1].fill).toBeCloseTo(26 / 82);
  });

  it("cleans referrers: drops $direct, own domain, merges www", () => {
    const { referrers } = transformBreakdowns(res, "https://example.com/");
    expect(referrers.map((r) => [r.label, r.visitors, r.views])).toEqual([
      ["google.com", 25, 36],
      ["facebook.com", 8, 9],
    ]);
  });

  it("labels countries and devices, with Unknown fallbacks", () => {
    const { countries, devices } = transformBreakdowns(res, null);
    expect(countries[0].label).toBe("United States");
    expect(countries[1].label).toBe("ZZZZ");
    expect(devices.map((d) => d.label)).toEqual(["Desktop", "Unknown"]);
    expect(transformBreakdowns(res, null).browsers.map((b) => b.label)).toEqual(["Chrome", "Unknown"]);
  });
});

describe("transformVitals", () => {
  const cols = ["lcp_p75", "inp_p75", "cls_p75", "fcp_p75", "lcp_n", "inp_n", "cls_n", "fcp_n"];

  it("rates metrics and nulls the ones with too few samples", () => {
    const v = transformVitals({ columns: cols, rows: [[4228.0, 84.0, 0.0184, 1440.0, 65, 35, 31, 10]] }, "now");
    expect(v.lcp).toEqual({ p75: 4228, samples: 65, rating: "poor" });
    expect(v.inp?.rating).toBe("good");
    expect(v.cls?.rating).toBe("good");
    expect(v.fcp).toBeNull();
  });

  it("handles boundaries and non-finite values", () => {
    const v = transformVitals({ columns: cols, rows: [[2500, 500, 0.25, "nan", 20, 20, 20, 20]] }, "now");
    expect(v.lcp?.rating).toBe("good");
    expect(v.inp?.rating).toBe("needs-improvement");
    expect(v.cls?.rating).toBe("needs-improvement");
    expect(v.fcp).toBeNull();
    expect(transformVitals({ columns: cols, rows: [] }, "now").lcp).toBeNull();
  });
});

describe("query builders", () => {
  it("cover each window with date_from and use filters", () => {
    expect(overviewQuery("7d").dateFrom).toBe("-15d");
    expect(overviewQuery("7d").query).toContain("INTERVAL 6 DAY");
    expect(overviewQuery("7d").query).toContain("INTERVAL 13 DAY");
    expect(seriesQuery("12m").query).toContain("toStartOfWeek(toStartOfDay(now()) - INTERVAL 363 DAY, 1)");
    for (const q of [overviewQuery("30d"), seriesQuery("30d"), breakdownsQuery("30d"), vitalsQuery()]) {
      expect(q.query).toContain("{filters}");
    }
    expect(breakdownsQuery("30d").query.match(/UNION ALL/g)).toHaveLength(5);
  });
});
