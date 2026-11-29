import { describe, expect, it } from "vitest";

import { parsePsiError, parsePsiResult } from "./psi";

const sample = {
  lighthouseResult: {
    categories: {
      performance: { score: 0.876 },
      accessibility: { score: 1 },
      "best-practices": { score: 0.92 },
      seo: { score: null },
    },
    audits: {
      "largest-contentful-paint": { numericValue: 2310.4 },
      "first-contentful-paint": { numericValue: 1200 },
      "cumulative-layout-shift": { numericValue: 0.012 },
      "total-blocking-time": { numericValue: 45 },
    },
  },
};

describe("parsePsiResult", () => {
  it("scales scores to 0-100 and reads lab metrics", () => {
    expect(parsePsiResult(sample)).toEqual({
      scores: { performance: 88, accessibility: 100, bestPractices: 92, seo: null },
      lab: { lcpMs: 2310.4, fcpMs: 1200, cls: 0.012, tbtMs: 45 },
    });
  });

  it("returns null without a lighthouse result", () => {
    expect(parsePsiResult({ error: { message: "x" } })).toBeNull();
    expect(parsePsiResult(null)).toBeNull();
  });
});

describe("parsePsiError", () => {
  it("shortens quota and generic errors", () => {
    expect(parsePsiError({ error: { message: "Quota exceeded for quota metric 'Queries' and limit..." } }, 429)).toBe("Quota exceeded");
    expect(parsePsiError({ error: { message: "Lighthouse returned error: FAILED_DOCUMENT_REQUEST. Lighthouse was unable to reliably load" } }, 500)).toBe(
      "Lighthouse returned error: FAILED_DOCUMENT_REQUEST",
    );
    expect(parsePsiError(null, 502)).toBe("HTTP 502");
  });
});
