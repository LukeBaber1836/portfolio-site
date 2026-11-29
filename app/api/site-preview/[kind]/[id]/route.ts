import { eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { projectReferences, projects } from "@/lib/db/schema";
import { featuredSiteOf, normalizeUrl } from "@/lib/references/preview";

// Site screenshots for project heroes and reference cards. Microlink's hosted screenshot links
// expire after a while, so instead of storing them we look the site up by id (never a raw URL,
// so this isn't an open proxy) and serve a fresh screenshot, cached by Next and the CDN.
// Callers fall back to a favicon tile when this returns an error.

export const maxDuration = 60;

const UUID = /^[0-9a-f-]{36}$/;
const DAY = 86_400;

async function targetUrl(kind: string, id: string) {
  if (kind === "project") {
    const [p] = await db
      .select({ productionUrl: projects.productionUrl, devUrl: projects.devUrl, featuredSite: projects.featuredSite })
      .from(projects)
      .where(eq(projects.id, id));
    return p ? (featuredSiteOf(p)?.url ?? null) : null;
  }
  if (kind === "reference") {
    const [r] = await db.select({ kind: projectReferences.kind, url: projectReferences.url }).from(projectReferences).where(eq(projectReferences.id, id));
    return r?.kind === "link" ? r.url : null;
  }
  return null;
}

export async function GET(_request: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params;
  if (!UUID.test(id)) return new Response("Not found", { status: 404 });
  const raw = await targetUrl(kind, id);
  const url = raw ? normalizeUrl(raw) : null;
  if (!url) return new Response("Not found", { status: 404 });

  // Microlink first; thum.io when Microlink's free tier is rate limited (it limits by IP, and Vercel's
  // outbound IPs are shared). Each source is cached for days, so a site is rarely re-screenshotted.
  const sources = [
    `https://api.microlink.io/?${new URLSearchParams({
      url,
      screenshot: "true",
      meta: "false",
      embed: "screenshot.url",
      "screenshot.type": "jpeg",
      "viewport.width": "1280",
      "viewport.height": "800",
      "viewport.deviceScaleFactor": "1",
    })}`,
    `https://image.thum.io/get/width/1280/crop/800/noanimate/${url}`,
  ];

  for (const source of sources) {
    try {
      const res = await fetch(source, { signal: AbortSignal.timeout(25_000), next: { revalidate: 3 * DAY, tags: [`site-preview:${id}`] } });
      const type = res.headers.get("content-type") ?? "";
      if (!res.ok || !type.startsWith("image/")) continue;
      return new Response(await res.arrayBuffer(), {
        headers: { "Content-Type": type, "Cache-Control": `public, max-age=${DAY}, s-maxage=${DAY}, stale-while-revalidate=${7 * DAY}` },
      });
    } catch {
      // Timed out or unreachable: try the next source.
    }
  }
  return new Response("Preview unavailable", { status: 502, headers: { "Cache-Control": "no-store" } });
}
