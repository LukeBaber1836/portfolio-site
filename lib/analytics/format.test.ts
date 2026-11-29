import { describe, expect, it } from "vitest";

import {
  formatAgo,
  formatCount,
  formatDelta,
  formatVisitTime,
  formatVital,
  healthVerdict,
  labelIndices,
  niceMax,
  ratingLabel,
  scoreBand,
} from "./format";
import type { SiteHealthCheck, WebVitals } from "./types";

describe("formatCount", () => {
  it("formats small and large counts", () => {
    expect(formatCount(0)).toBe("0");
    expect(formatCount(1234)).toBe("1,234");
    expect(formatCount(9999)).toBe("9,999");
    expect(formatCount(12_300)).toBe("12.3k");
    expect(formatCount(10_000)).toBe("10k");
    expect(formatCount(1_250_000)).toBe("1.3M");
  });
});

describe("formatVisitTime", () => {
  it("formats durations", () => {
    expect(formatVisitTime(0)).toBe("0s");
    expect(formatVisitTime(42)).toBe("42s");
    expect(formatVisitTime(108)).toBe("1m 48s");
    expect(formatVisitTime(59.6)).toBe("1m 0s");
    expect(formatVisitTime(3900)).toBe("1h 5m");
  });
});

describe("formatDelta", () => {
  it("formats percent, absolute, flat and missing deltas", () => {
    expect(formatDelta({ kind: "percent", value: 0.12 }, "30d")).toBe("+12% vs previous 30 days");
    expect(formatDelta({ kind: "percent", value: -0.034 }, "7d")).toBe("−3% vs previous 7 days");
    expect(formatDelta({ kind: "absolute", value: 4 }, "30d")).toBe("+4 vs previous 30 days");
    expect(formatDelta({ kind: "absolute", value: 0 }, "12m")).toBe("No change vs previous 12 months");
    expect(formatDelta(null, "30d")).toBe("No earlier data");
  });
});

describe("vitals", () => {
  it("formats values", () => {
    expect(formatVital("lcp", 2400)).toBe("2.4 s");
    expect(formatVital("lcp", 2000)).toBe("2 s");
    expect(formatVital("inp", 84)).toBe("84 ms");
    expect(formatVital("cls", 0.024)).toBe("0.02");
  });
  it("labels ratings and score bands", () => {
    expect(ratingLabel("needs-improvement")).toBe("Could be better");
    expect(scoreBand(90)).toBe("good");
    expect(scoreBand(89)).toBe("needs-improvement");
    expect(scoreBand(49)).toBe("poor");
  });
});

const check = (over: Partial<SiteHealthCheck> = {}): SiteHealthCheck => ({
  url: "https://x.test",
  checkedAt: "2026-01-01T00:00:00Z",
  httpStatus: 200,
  responseMs: 300,
  tlsExpiresAt: null,
  scores: { performance: 95, accessibility: null, bestPractices: null, seo: null },
  lab: null,
  error: null,
  ...over,
});
const vitals = (lcp: "good" | "poor"): WebVitals => ({
  fetchedAt: "2026-01-01T00:00:00Z",
  lcp: { p75: 1, samples: 1, rating: lcp },
  inp: null,
  cls: { p75: 0, samples: 1, rating: "good" },
  fcp: null,
});

describe("healthVerdict", () => {
  it("prefers unreachable, then worst vital, then lighthouse", () => {
    expect(healthVerdict(check({ httpStatus: null }), vitals("good"))).toBe("unreachable");
    expect(healthVerdict(check({ httpStatus: 503 }), null)).toBe("unreachable");
    expect(healthVerdict(check(), vitals("poor"))).toBe("poor");
    expect(healthVerdict(check({ scores: { performance: 60, accessibility: null, bestPractices: null, seo: null } }), null)).toBe("needs-improvement");
    expect(healthVerdict(null, null)).toBe("unknown");
  });
});

describe("chart helpers", () => {
  it("picks even nice maxima", () => {
    expect(niceMax(0)).toBe(2);
    expect(niceMax(1)).toBe(2);
    expect(niceMax(3)).toBe(4);
    expect(niceMax(5)).toBe(6);
    expect(niceMax(37)).toBe(40);
    expect(niceMax(100)).toBe(100);
    expect(niceMax(101)).toBe(120);
  });
  it("limits x labels", () => {
    expect(labelIndices(0)).toEqual([]);
    expect(labelIndices(1)).toEqual([0]);
    expect(labelIndices(7)).toHaveLength(7);
    for (const n of [30, 52, 90]) expect(labelIndices(n).length).toBeLessThanOrEqual(8);
  });
});

describe("formatAgo", () => {
  const now = Date.parse("2026-01-01T12:00:00Z");
  it("abbreviates", () => {
    expect(formatAgo("2026-01-01T11:59:50Z", now)).toBe("just now");
    expect(formatAgo("2026-01-01T11:55:00Z", now)).toBe("5m ago");
    expect(formatAgo("2026-01-01T09:00:00Z", now)).toBe("3h ago");
    expect(formatAgo("2025-12-30T12:00:00Z", now)).toBe("2d ago");
  });
});
