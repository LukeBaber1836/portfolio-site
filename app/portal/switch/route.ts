import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { requireClient, requireUser } from "@/lib/auth/guards";
import {
  PORTAL_CLIENT_COOKIE,
  UUID_RE,
  portalClientCookieOptions,
  safePortalNext,
} from "@/lib/auth/portal-client";

/**
 * Switches the signed-in user's active client cookie and redirects to a portal page.
 * Used for email deep-links (e.g. a Cowgirl Beef project or invoice opened while
 * Landmark Aesthetics is active) so the user lands directly in the right business.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const next = safePortalNext(url.searchParams.get("next"));
  const requestedClientId = url.searchParams.get("client");

  // Preserve the full switch URL across login if the user arrives signed out.
  await requireUser(`${url.pathname}${url.search}`);
  const { clients } = await requireClient();

  if (requestedClientId && UUID_RE.test(requestedClientId)) {
    const match = clients.find((c) => c.id === requestedClientId);
    if (match) {
      (await cookies()).set(PORTAL_CLIENT_COOKIE, match.id, portalClientCookieOptions());
    }
  }

  return NextResponse.redirect(new URL(next, url.origin));
}
