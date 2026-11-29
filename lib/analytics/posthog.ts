import "server-only";

import type { HogResult } from "@/lib/analytics/transform";

// Thin client for PostHog's query API (HogQL). Reading needs a personal API key with `query:read`.

export type PostHogConnection = { host: string; posthogProjectId: string; apiKey: string };

export type PostHogErrorKind = "auth" | "scope" | "not_found" | "rate_limited" | "network" | "server";

export class PostHogError extends Error {
  constructor(
    readonly kind: PostHogErrorKind,
    readonly status: number | null,
    message: string,
    /** Server-provided detail (e.g. the missing scope), when there is one. */
    readonly detail?: string,
    readonly retryAfter?: number,
  ) {
    super(message);
    this.name = "PostHogError";
  }
}

// PostHog allows 3 concurrent queries per project; queue anything beyond that in this instance.
const MAX_CONCURRENT = 3;
const lanes = new Map<string, { active: number; waiting: (() => void)[] }>();

async function withLane<T>(key: string, fn: () => Promise<T>): Promise<T> {
  let lane = lanes.get(key);
  if (!lane) lanes.set(key, (lane = { active: 0, waiting: [] }));
  // A waiter is handed the finishing caller's slot directly, so `active` never exceeds the limit.
  if (lane.active >= MAX_CONCURRENT) await new Promise<void>((resolve) => lane.waiting.push(resolve));
  else lane.active++;
  try {
    return await fn();
  } finally {
    const next = lane.waiting.shift();
    if (next) next();
    else lane.active--;
  }
}

async function readDetail(res: Response): Promise<string | undefined> {
  try {
    const body = (await res.json()) as { detail?: unknown; error?: unknown };
    const detail = body.detail ?? body.error;
    return typeof detail === "string" ? detail : undefined;
  } catch {
    return undefined;
  }
}

export async function runHogQL(
  conn: PostHogConnection,
  query: string,
  opts: { dateFrom: string; name: string },
): Promise<HogResult> {
  const url = `${conn.host}/api/projects/${encodeURIComponent(conn.posthogProjectId)}/query/`;
  const body = JSON.stringify({
    query: { kind: "HogQLQuery", query, filters: { filterTestAccounts: true, dateRange: { date_from: opts.dateFrom } } },
    name: opts.name,
  });

  return withLane(`${conn.host}/${conn.posthogProjectId}`, async () => {
    let res: Response;
    try {
      res = await fetch(url, {
        method: "POST",
        headers: { Authorization: `Bearer ${conn.apiKey}`, "Content-Type": "application/json" },
        body,
        cache: "no-store",
        signal: AbortSignal.timeout(25_000),
      });
    } catch (err) {
      throw new PostHogError("network", null, `Couldn't reach PostHog at ${conn.host}.`, err instanceof Error ? err.message : undefined);
    }

    if (!res.ok) {
      const detail = await readDetail(res);
      const s = res.status;
      // PostHog answers an unknown/invalid key (including a phc_ project token) with 403, not 401 —
      // tell that apart from a valid key that lacks the scope by the detail text.
      const invalidKey = /invalid|authentication credentials/i.test(detail ?? "");
      if (s === 401 || (s === 403 && invalidKey)) throw new PostHogError("auth", s, "PostHog rejected the API key.", detail);
      if (s === 403) throw new PostHogError("scope", s, "The API key is missing a required scope.", detail);
      if (s === 404) throw new PostHogError("not_found", s, "PostHog project not found for this key.", detail);
      if (s === 429) throw new PostHogError("rate_limited", s, "PostHog rate limit reached.", detail, Number(res.headers.get("retry-after")) || undefined);
      throw new PostHogError("server", s, `PostHog returned ${s}.`, detail);
    }

    const json = (await res.json()) as { results?: unknown; columns?: unknown };
    const rows = Array.isArray(json.results) ? (json.results as unknown[][]) : [];
    const columns = Array.isArray(json.columns) ? (json.columns as unknown[]).map(String) : [];
    return { columns, rows };
  });
}

/** One cheap query that exercises host, project id, key and scope. Throws PostHogError. */
export async function verifyConnection(conn: PostHogConnection): Promise<void> {
  await runHogQL(conn, "SELECT 1 AS ok", { dateFrom: "-1d", name: "client-portal-verify" });
}

/** Maps a verify failure onto the connection form: a field error or a form-level error. */
export function verifyErrorToForm(err: PostHogError, host: string): { field?: "apiKey" | "posthogProjectId"; message: string } {
  switch (err.kind) {
    case "auth":
      return { field: "apiKey", message: "PostHog rejected this key." };
    case "scope": {
      const scope = err.detail?.match(/'([a-z_:]+)'/)?.[1];
      return { field: "apiKey", message: scope ? `This key is missing the "${scope}" scope (Query: Read).` : "This key is missing the Query: Read scope." };
    }
    case "not_found":
      return { field: "posthogProjectId", message: "No PostHog project with this ID for this key (check the region too)." };
    case "rate_limited":
      return { message: "PostHog is rate limiting requests. Try again in a minute." };
    case "network":
      return { message: `Couldn't reach PostHog at ${host}.` };
    default:
      return { message: `PostHog returned an error${err.status ? ` (${err.status})` : ""}.${err.detail ? ` ${err.detail}` : ""}` };
  }
}

/** Admin-readable explanation for the dashboard error state / `last_error`. */
export function adminErrorMessage(err: unknown): string {
  if (err instanceof PostHogError) {
    switch (err.kind) {
      case "auth":
        return "PostHog rejected the API key. Edit the connection to update it.";
      case "scope":
        return "The API key is missing the Query: Read scope (403). Create a new key and edit the connection.";
      case "not_found":
        return "PostHog can't find this project for the stored key (404). Check the project ID and region.";
      case "rate_limited":
        return "PostHog is rate limiting requests (429). It will retry on the next refresh.";
      case "network":
        return `Couldn't reach PostHog at the configured host. ${err.detail ?? ""}`.trim();
      default:
        return `PostHog returned an error${err.status ? ` (${err.status})` : ""}.${err.detail ? ` ${err.detail}` : ""}`;
    }
  }
  return "Couldn't load analytics. Try again in a moment.";
}

/** Only credential problems are worth persisting; transient failures shouldn't mark the connection broken. */
export function isPersistentError(err: unknown): boolean {
  return err instanceof PostHogError && (err.kind === "auth" || err.kind === "scope" || err.kind === "not_found");
}
