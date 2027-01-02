import { describe, expect, it } from "vitest";

import { detectEmailProvider } from "./email-provider";

describe("detectEmailProvider", () => {
  it("recognizes common consumer email providers", () => {
    expect(detectEmailProvider("lbcoding.1@gmail.com")).toEqual({
      kind: "provider",
      provider: "gmail",
      label: "Gmail",
    });
    expect(detectEmailProvider("USER@GOOGLEMAIL.COM")).toEqual({
      kind: "provider",
      provider: "gmail",
      label: "Gmail",
    });
    expect(detectEmailProvider("person@hotmail.com")).toEqual({
      kind: "provider",
      provider: "outlook",
      label: "Outlook",
    });
    expect(detectEmailProvider("person@icloud.com")).toEqual({
      kind: "provider",
      provider: "icloud",
      label: "iCloud Mail",
    });
    expect(detectEmailProvider("person@yahoo.com")).toEqual({
      kind: "provider",
      provider: "yahoo",
      label: "Yahoo Mail",
    });
    expect(detectEmailProvider("person@proton.me")).toEqual({
      kind: "provider",
      provider: "proton",
      label: "Proton Mail",
    });
  });

  it("returns a website favicon for custom business domains", () => {
    expect(detectEmailProvider("client-test@lukebaber.com")).toEqual({
      kind: "domain",
      domain: "lukebaber.com",
      label: "lukebaber.com",
      faviconUrl: "https://www.google.com/s2/favicons?sz=64&domain=lukebaber.com",
    });
  });

  it("returns unknown for malformed addresses", () => {
    expect(detectEmailProvider("not-an-email")).toEqual({ kind: "unknown" });
    expect(detectEmailProvider("user@localhost")).toEqual({ kind: "unknown" });
    expect(detectEmailProvider("")).toEqual({ kind: "unknown" });
  });
});
