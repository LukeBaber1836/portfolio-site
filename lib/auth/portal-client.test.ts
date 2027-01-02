import { describe, expect, it } from "vitest";

import {
  clientDisplayName,
  pickActiveMembership,
  pickClientFavicons,
  safePortalNext,
  switchDestination,
} from "./portal-client";

describe("pickActiveMembership", () => {
  const memberships = [
    { client: { id: "c-landmark", name: "Rachel Baber", company: "Landmark Aesthetics" } },
    { client: { id: "c-cowgirl", name: "Rachel Baber", company: "Cowgirl Beef" } },
  ];

  it("returns null when there are no memberships", () => {
    expect(pickActiveMembership([], "c-landmark")).toBeNull();
  });

  it("falls back to the first membership when no preference is set", () => {
    expect(pickActiveMembership(memberships, undefined)?.client.id).toBe("c-landmark");
    expect(pickActiveMembership(memberships, null)?.client.id).toBe("c-landmark");
  });

  it("selects the matching membership when the preference is valid", () => {
    expect(pickActiveMembership(memberships, "c-cowgirl")?.client.id).toBe("c-cowgirl");
  });

  it("ignores unknown or tampered client ids and falls back safely", () => {
    expect(pickActiveMembership(memberships, "c-other-business")?.client.id).toBe("c-landmark");
  });
});

describe("safePortalNext", () => {
  it("accepts internal /portal routes with paths and query strings", () => {
    expect(safePortalNext("/portal")).toBe("/portal");
    expect(safePortalNext("/portal/projects/123")).toBe("/portal/projects/123");
    expect(safePortalNext("/portal/hours?month=2026-12")).toBe("/portal/hours?month=2026-12");
    expect(safePortalNext("/portal?tab=1")).toBe("/portal?tab=1");
  });

  it("rejects external, protocol-relative, and non-portal paths", () => {
    expect(safePortalNext("https://evil.example/portal")).toBe("/portal");
    expect(safePortalNext("//evil.example/portal")).toBe("/portal");
    expect(safePortalNext("/admin/clients")).toBe("/portal");
    expect(safePortalNext("/portal-evil")).toBe("/portal");
    expect(safePortalNext("/portal\\evil")).toBe("/portal");
    expect(safePortalNext(null)).toBe("/portal");
  });
});

describe("switchDestination", () => {
  it("steps back to list pages from client-specific detail pages", () => {
    expect(switchDestination("/portal/projects/abc-123")).toBe("/portal/projects");
    expect(switchDestination("/portal/invoices/inv-456")).toBe("/portal/invoices");
    expect(switchDestination("/portal/analytics")).toBe("/portal/analytics");
  });

  it("stays on top-level portal sections", () => {
    expect(switchDestination("/portal")).toBe("/portal");
    expect(switchDestination("/portal/projects")).toBe("/portal/projects");
    expect(switchDestination("/portal/invoices")).toBe("/portal/invoices");
    expect(switchDestination("/portal/files")).toBe("/portal/files");
    expect(switchDestination("/portal/hours")).toBe("/portal/hours");
    expect(switchDestination("/portal/requests")).toBe("/portal/requests");
    expect(switchDestination("/portal/settings")).toBe("/portal/settings");
  });
});

describe("clientDisplayName", () => {
  it("prefers non-empty company name over contact name", () => {
    expect(clientDisplayName({ name: "Rachel Baber", company: "Cowgirl Beef" })).toBe("Cowgirl Beef");
    expect(clientDisplayName({ name: "Rachel Baber", company: "   " })).toBe("Rachel Baber");
    expect(clientDisplayName({ name: "Rachel Baber", company: null })).toBe("Rachel Baber");
  });
});

describe("pickClientFavicons", () => {
  it("picks the first valid site favicon per client and skips projects without URLs", () => {
    const result = pickClientFavicons([
      { clientId: "c1", productionUrl: null, devUrl: null, featuredSite: "production" },
      { clientId: "c1", productionUrl: "https://www.landmark.com", devUrl: "https://dev.landmark.com", featuredSite: "production" },
      { clientId: "c1", productionUrl: "https://older.landmark.com", devUrl: null, featuredSite: "production" },
      { clientId: "c2", productionUrl: null, devUrl: "https://preview.cowgirlbeef.com", featuredSite: "dev" },
      { clientId: "c3", productionUrl: null, devUrl: null, featuredSite: "production" },
    ]);

    expect(result).toEqual({
      c1: "https://www.google.com/s2/favicons?sz=64&domain=www.landmark.com",
      c2: "https://www.google.com/s2/favicons?sz=64&domain=preview.cowgirlbeef.com",
    });
  });
});
