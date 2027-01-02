import { faviconForUrl, featuredSiteOf } from "@/lib/references/preview";

export const PORTAL_CLIENT_COOKIE = "portal_client_id";

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function portalClientCookieOptions(secure = process.env.NODE_ENV === "production") {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure,
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  };
}

/** Picks the user's preferred active client membership, falling back to the first. */
export function pickActiveMembership<T extends { client: { id: string } }>(
  memberships: readonly T[],
  preferredClientId: string | null | undefined,
): T | null {
  if (memberships.length === 0) return null;
  if (preferredClientId) {
    const match = memberships.find((m) => m.client.id === preferredClientId);
    if (match) return match;
  }
  return memberships[0] ?? null;
}

/** Only allow same-origin paths inside /portal so switch redirects can never become open redirects. */
export function safePortalNext(next: string | null | undefined, fallback = "/portal"): string {
  if (!next) return fallback;
  if (next === "/portal" || next.startsWith("/portal/") || next.startsWith("/portal?")) {
    if (!next.startsWith("//") && !next.includes("\\")) return next;
  }
  return fallback;
}

/**
 * When a user switches businesses from a detail page belonging to the previous
 * business (e.g. /portal/projects/<id>), step back to its section root so the
 * deep-link redirect doesn't bounce them right back to the old business.
 */
export function switchDestination(pathname: string): string {
  if (/^\/portal\/projects\/[^/]+/.test(pathname)) return "/portal/projects";
  if (/^\/portal\/invoices\/[^/]+/.test(pathname)) return "/portal/invoices";
  if (pathname.startsWith("/portal/analytics")) return "/portal/analytics";
  return pathname.startsWith("/portal") ? pathname : "/portal";
}

export function clientDisplayName(client: { company?: string | null; name: string }): string {
  return client.company?.trim() || client.name;
}

export type ClientSiteCandidate = {
  clientId: string;
  productionUrl: string | null;
  devUrl: string | null;
  featuredSite: "production" | "dev";
};

/**
 * Resolves the first valid website favicon per client from priority-ordered project rows.
 * Projects without a valid URL are skipped so a secondary project with a site can still supply one.
 */
export function pickClientFavicons(rows: readonly ClientSiteCandidate[]): Record<string, string> {
  const favicons: Record<string, string> = {};
  for (const row of rows) {
    if (favicons[row.clientId]) continue;
    const site = featuredSiteOf(row);
    const favicon = site ? faviconForUrl(site.url) : null;
    if (favicon) favicons[row.clientId] = favicon;
  }
  return favicons;
}
