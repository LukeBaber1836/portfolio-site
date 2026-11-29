import { describe, expect, it } from "vitest";

import { createSecretBox } from "./secret-box";

const box = createSecretBox("a".repeat(40));

describe("secret box", () => {
  it("round-trips and uses a fresh iv each time", () => {
    const a = box.seal("phx_secret");
    expect(a.startsWith("v1:")).toBe(true);
    expect(a).not.toContain("phx_secret");
    expect(box.open(a)).toBe("phx_secret");
    expect(box.seal("phx_secret")).not.toBe(a);
  });

  it("detects tampering", () => {
    const [v, iv, tag, body] = box.seal("phx_secret").split(":");
    const flipped = (body[0] === "A" ? "B" : "A") + body.slice(1);
    expect(() => box.open([v, iv, tag, flipped].join(":"))).toThrow();
    expect(() => box.open("garbage")).toThrow();
  });

  it("fails with a different secret", () => {
    const sealed = box.seal("phx_secret");
    expect(() => createSecretBox("b".repeat(40)).open(sealed)).toThrow();
  });

  it("keeps the default info as the PostHog one", () => {
    const sealed = box.seal("phx_secret");
    expect(createSecretBox("a".repeat(40), "posthog-api-key/v1").open(sealed)).toBe("phx_secret");
  });

  it("cannot open a value sealed under a different info", () => {
    const psi = createSecretBox("a".repeat(40), "pagespeed-api-key/v1");
    expect(() => box.open(psi.seal("AIza_key"))).toThrow();
    expect(() => psi.open(box.seal("phx_secret"))).toThrow();
    expect(psi.open(psi.seal("AIza_key"))).toBe("AIza_key");
  });
});
