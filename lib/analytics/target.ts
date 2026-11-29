// Parsing of what the admin types into the PostHog connection form. Pure; no server imports.

export const POSTHOG_HOSTS = { us: "https://us.posthog.com", eu: "https://eu.posthog.com" } as const;

export type TargetInput = {
  region: "us" | "eu" | "custom";
  customHost?: string;
  posthogProjectId: string;
};

export type TargetResult =
  | { ok: true; host: string; posthogProjectId: string }
  | { ok: false; field: "customHost" | "posthogProjectId"; message: string };

/** Maps ingestion/legacy hosts onto the app host the query API lives on. Null for non-PostHog-cloud hosts. */
function cloudRegion(hostname: string): "us" | "eu" | null {
  const h = hostname.toLowerCase();
  if (h === "us.posthog.com" || h === "us.i.posthog.com" || h === "app.posthog.com" || h === "us-assets.i.posthog.com") return "us";
  if (h === "eu.posthog.com" || h === "eu.i.posthog.com" || h === "eu-assets.i.posthog.com") return "eu";
  return null;
}

function parseUrl(value: string): URL | null {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

/** Region for a stored host. */
export function regionOfHost(host: string): "us" | "eu" | "custom" {
  if (host === POSTHOG_HOSTS.us) return "us";
  if (host === POSTHOG_HOSTS.eu) return "eu";
  return "custom";
}

/** Normalizes a custom host to `https://host[:port]`, or null when unusable. */
export function normalizeCustomHost(value: string): string | null {
  const raw = value.trim();
  if (!raw) return null;
  const url = parseUrl(raw);
  if (!url || url.protocol !== "https:" || !url.hostname) return null;
  const region = cloudRegion(url.hostname);
  return region ? POSTHOG_HOSTS[region] : url.origin;
}

export function resolveTarget(input: TargetInput): TargetResult {
  const raw = input.posthogProjectId.trim();
  const url = /^https?:\/\//i.test(raw) ? parseUrl(raw) : null;

  if (url) {
    const match = /\/project\/(\d+)(?:\/|$)/.exec(url.pathname);
    if (!match) return { ok: false, field: "posthogProjectId", message: "That URL doesn't contain a project ID (expected /project/<number>)." };
    const region = cloudRegion(url.hostname);
    if (region) return { ok: true, host: POSTHOG_HOSTS[region], posthogProjectId: match[1] };
    if (url.protocol !== "https:") return { ok: false, field: "posthogProjectId", message: "Self-hosted PostHog must use https://." };
    return { ok: true, host: url.origin, posthogProjectId: match[1] };
  }

  if (!/^\d+$/.test(raw)) {
    return { ok: false, field: "posthogProjectId", message: "Enter the numeric project ID, or paste a PostHog URL." };
  }

  if (input.region === "custom") {
    const host = normalizeCustomHost(input.customHost ?? "");
    if (!host) return { ok: false, field: "customHost", message: "Enter the https:// address of your PostHog instance." };
    return { ok: true, host, posthogProjectId: raw };
  }
  return { ok: true, host: POSTHOG_HOSTS[input.region], posthogProjectId: raw };
}

/** Project tokens (phc_) can only send events; reading needs a personal key. */
export function isProjectToken(key: string) {
  return key.trim().startsWith("phc_");
}

/** "phx_abcdef1234" -> "phx_…1234". */
export function apiKeyHint(key: string) {
  const k = key.trim();
  const i = k.indexOf("_");
  const prefix = i > 0 ? k.slice(0, i + 1) : "";
  return `${prefix}…${k.slice(-4)}`;
}
