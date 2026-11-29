import { describe, expect, it } from "vitest";

import { apiKeyHint, isProjectToken, normalizeCustomHost, regionOfHost, resolveTarget } from "./target";

describe("resolveTarget", () => {
  it("accepts a plain id for each region", () => {
    expect(resolveTarget({ region: "us", posthogProjectId: " 12345 " })).toEqual({ ok: true, host: "https://us.posthog.com", posthogProjectId: "12345" });
    expect(resolveTarget({ region: "eu", posthogProjectId: "12" })).toMatchObject({ host: "https://eu.posthog.com" });
  });

  it("reads region and id from a pasted url, which wins over the selected region", () => {
    expect(resolveTarget({ region: "eu", posthogProjectId: "https://us.posthog.com/project/12345/web?x=1" })).toEqual({
      ok: true,
      host: "https://us.posthog.com",
      posthogProjectId: "12345",
    });
  });

  it("maps ingestion hosts to the app host", () => {
    expect(resolveTarget({ region: "us", posthogProjectId: "https://eu.i.posthog.com/project/5" })).toMatchObject({ host: "https://eu.posthog.com", posthogProjectId: "5" });
    expect(resolveTarget({ region: "custom", customHost: "https://us.i.posthog.com/", posthogProjectId: "5" })).toMatchObject({ host: "https://us.posthog.com" });
  });

  it("handles custom hosts", () => {
    expect(resolveTarget({ region: "custom", customHost: "https://ph.example.com/some/path/", posthogProjectId: "3" })).toEqual({ ok: true, host: "https://ph.example.com", posthogProjectId: "3" });
    expect(resolveTarget({ region: "custom", customHost: "http://ph.example.com", posthogProjectId: "3" })).toMatchObject({ ok: false, field: "customHost" });
    expect(resolveTarget({ region: "custom", customHost: "", posthogProjectId: "3" })).toMatchObject({ ok: false, field: "customHost" });
    expect(resolveTarget({ region: "us", posthogProjectId: "https://ph.example.com/project/9/web" })).toMatchObject({ host: "https://ph.example.com", posthogProjectId: "9" });
  });

  it("rejects junk", () => {
    expect(resolveTarget({ region: "us", posthogProjectId: "abc" })).toMatchObject({ ok: false, field: "posthogProjectId" });
    expect(resolveTarget({ region: "us", posthogProjectId: "" })).toMatchObject({ ok: false });
    expect(resolveTarget({ region: "us", posthogProjectId: "https://us.posthog.com/settings" })).toMatchObject({ ok: false });
    expect(resolveTarget({ region: "us", posthogProjectId: "http://ph.example.com/project/9" })).toMatchObject({ ok: false });
  });
});

describe("helpers", () => {
  it("builds key hints and detects project tokens", () => {
    expect(apiKeyHint("phx_abcdefga1b2")).toBe("phx_…a1b2");
    expect(isProjectToken("phc_abc")).toBe(true);
    expect(isProjectToken("phx_abc")).toBe(false);
  });
  it("derives region and normalizes hosts", () => {
    expect(regionOfHost("https://us.posthog.com")).toBe("us");
    expect(regionOfHost("https://ph.example.com")).toBe("custom");
    expect(normalizeCustomHost("nonsense")).toBeNull();
  });
});
