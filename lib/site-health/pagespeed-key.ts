import "server-only";

import { openPageSpeedKey } from "@/lib/analytics/secret";
import { env } from "@/lib/env";
import { getSealedPageSpeedKey, getSettings } from "@/lib/services/settings";
import { classifyPsiKeyCheck } from "@/lib/site-health/psi";

export type PageSpeedKeyStatus =
  | { source: "settings"; hint: string; updatedAt: Date }
  | { source: "env" }
  | { source: "none" }
  | { source: "unreadable" };

/** Key saved in Settings (decrypted) if readable, else the env var, else null. Server-only; never send to the client. */
export async function getPageSpeedKey(): Promise<{ key: string; source: "settings" | "env" } | null> {
  const sealed = await getSealedPageSpeedKey();
  if (sealed) {
    try {
      return { key: openPageSpeedKey(sealed), source: "settings" };
    } catch (err) {
      console.error("[pagespeed] stored key could not be decrypted; falling back to env", err);
    }
  }
  return env.PAGESPEED_API_KEY ? { key: env.PAGESPEED_API_KEY, source: "env" } : null;
}

/** What the settings page may know about the key: never the key itself. */
export async function getPageSpeedKeyStatus(): Promise<PageSpeedKeyStatus> {
  const [s, sealed] = await Promise.all([getSettings(), getSealedPageSpeedKey()]);
  if (sealed) {
    try {
      openPageSpeedKey(sealed);
      return { source: "settings", hint: s.pagespeedKeyHint ?? "", updatedAt: s.pagespeedKeyUpdatedAt ?? s.updatedAt };
    } catch {
      return env.PAGESPEED_API_KEY ? { source: "env" } : { source: "unreadable" };
    }
  }
  return env.PAGESPEED_API_KEY ? { source: "env" } : { source: "none" };
}

/** Asks Google whether it accepts the key (a bad-URL request fails fast on a bad key). Network trouble does not block saving. */
export async function verifyPageSpeedKey(key: string): Promise<"ok" | { error: string }> {
  try {
    const res = await fetch(`https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${new URLSearchParams({ url: "notaurl", key })}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    const json: unknown = await res.json().catch(() => null);
    return classifyPsiKeyCheck(res.status, json);
  } catch {
    return "ok";
  }
}
