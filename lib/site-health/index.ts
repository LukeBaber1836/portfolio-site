import "server-only";

import { connect } from "node:tls";
import { and, desc, eq, isNotNull, lt, ne } from "drizzle-orm";

import { UserError } from "@/lib/actions";
import { db } from "@/lib/db";
import { projects, siteAnalytics, siteHealthChecks, type SiteHealthCheckRow } from "@/lib/db/schema";
import { getPageSpeedKey } from "@/lib/site-health/pagespeed-key";
import { parsePsiError, parsePsiResult, type PsiLab, type PsiScores } from "@/lib/site-health/psi";
import type { SiteHealthCheck } from "@/lib/analytics/types";

// Auth is the caller's job: admin actions call requireAdmin() first, and the cron route checks CRON_SECRET.

const RETENTION_DAYS = 90;

function toContract(row: SiteHealthCheckRow): SiteHealthCheck {
  return {
    url: row.url,
    checkedAt: row.checkedAt.toISOString(),
    httpStatus: row.httpStatus,
    responseMs: row.responseMs,
    tlsExpiresAt: row.tlsExpiresAt?.toISOString() ?? null,
    scores: {
      performance: row.performanceScore,
      accessibility: row.accessibilityScore,
      bestPractices: row.bestPracticesScore,
      seo: row.seoScore,
    },
    lab: row.labMetrics ?? null,
    error: row.error,
  };
}

/** Most recent stored check for the project, or null if none has run. */
export async function getLatestHealthCheck(projectId: string): Promise<SiteHealthCheck | null> {
  const [row] = await db
    .select()
    .from(siteHealthChecks)
    .where(eq(siteHealthChecks.projectId, projectId))
    .orderBy(desc(siteHealthChecks.checkedAt))
    .limit(1);
  return row ? toContract(row) : null;
}

function describeError(err: unknown): string {
  if (err instanceof Error) {
    if (err.name === "TimeoutError" || err.name === "AbortError") return "timed out";
    const cause = (err as { cause?: { code?: string; message?: string } }).cause;
    return cause?.code ?? cause?.message ?? err.message;
  }
  return "failed";
}

async function pageSpeed(url: string): Promise<{ scores: PsiScores; lab: PsiLab }> {
  const params = new URLSearchParams({ url, strategy: "MOBILE" });
  for (const c of ["PERFORMANCE", "ACCESSIBILITY", "BEST_PRACTICES", "SEO"]) params.append("category", c);
  const apiKey = await getPageSpeedKey();
  if (apiKey) params.set("key", apiKey.key);

  const res = await fetch(`https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${params}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(90_000),
  });
  const json: unknown = await res.json().catch(() => null);
  if (!res.ok) throw new Error(parsePsiError(json, res.status));
  const parsed = parsePsiResult(json);
  if (!parsed) throw new Error("No Lighthouse result returned");
  return parsed;
}

/** One retry before calling the site unreachable: a single blip would otherwise show "Unreachable" for a day. */
async function uptime(url: string): Promise<{ status: number; ms: number }> {
  try {
    return await uptimeOnce(url);
  } catch {
    await new Promise((r) => setTimeout(r, 2_000));
    return uptimeOnce(url);
  }
}

async function uptimeOnce(url: string): Promise<{ status: number; ms: number }> {
  const started = Date.now();
  const res = await fetch(url, {
    redirect: "follow",
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
    headers: { "user-agent": "Mozilla/5.0 (compatible; SiteHealthCheck/1.0)" },
  });
  const ms = Date.now() - started;
  await res.body?.cancel().catch(() => {});
  return { status: res.status, ms };
}

function tlsExpiry(host: string): Promise<Date> {
  return new Promise((resolve, reject) => {
    const socket = connect({ host, port: 443, servername: host });
    const done = (fn: () => void) => {
      socket.destroy();
      fn();
    };
    socket.setTimeout(10_000, () => done(() => reject(new Error("timed out"))));
    socket.once("error", (err) => done(() => reject(err)));
    socket.once("secureConnect", () => {
      const validTo = socket.getPeerCertificate().valid_to;
      const date = validTo ? new Date(validTo) : null;
      done(() => (date && !Number.isNaN(date.getTime()) ? resolve(date) : reject(new Error("no certificate"))));
    });
  });
}

function normalizeUrl(value: string): URL | null {
  try {
    return new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
  } catch {
    return null;
  }
}

/** Runs PageSpeed Insights (mobile) + uptime + TLS checks against the project's production URL and stores the result. 10-60s. */
export async function runSiteHealthCheck(projectId: string): Promise<SiteHealthCheck> {
  const [project] = await db.select({ productionUrl: projects.productionUrl }).from(projects).where(eq(projects.id, projectId));
  if (!project) throw new UserError("Project not found.");
  const target = project.productionUrl?.trim() ? normalizeUrl(project.productionUrl.trim()) : null;
  if (!target) throw new UserError("Add a production URL to this project first.");
  const url = target.toString();

  const [psi, up, tls] = await Promise.allSettled([
    pageSpeed(url),
    uptime(url),
    target.protocol === "https:" ? tlsExpiry(target.hostname) : Promise.resolve(null),
  ]);

  // PageSpeed fails often without an API key (shared quota). Keep showing the last good scores
  // for the same URL rather than blanking the panel until the next successful run.
  const psiOk = psi.status === "fulfilled" ? psi.value : await lastScores(projectId, url);

  const errors: string[] = [];
  if (psi.status === "rejected") errors.push(`PageSpeed: ${describeError(psi.reason)}${psiOk ? " (showing previous scores)" : ""}`);
  if (up.status === "rejected") errors.push(`Site request: ${describeError(up.reason)}`);
  if (tls.status === "rejected") errors.push(`TLS: ${describeError(tls.reason)}`);

  const [row] = await db
    .insert(siteHealthChecks)
    .values({
      projectId,
      url,
      httpStatus: up.status === "fulfilled" ? up.value.status : null,
      responseMs: up.status === "fulfilled" ? up.value.ms : null,
      tlsExpiresAt: tls.status === "fulfilled" ? tls.value : null,
      performanceScore: psiOk?.scores.performance ?? null,
      accessibilityScore: psiOk?.scores.accessibility ?? null,
      bestPracticesScore: psiOk?.scores.bestPractices ?? null,
      seoScore: psiOk?.scores.seo ?? null,
      labMetrics: psiOk?.lab ?? null,
      error: errors.length ? errors.join("; ") : null,
    })
    .returning();
  return toContract(row);
}

async function lastScores(projectId: string, url: string): Promise<{ scores: PsiScores; lab: PsiLab } | null> {
  const [prev] = await db
    .select()
    .from(siteHealthChecks)
    .where(and(eq(siteHealthChecks.projectId, projectId), eq(siteHealthChecks.url, url), isNotNull(siteHealthChecks.performanceScore)))
    .orderBy(desc(siteHealthChecks.checkedAt))
    .limit(1);
  if (!prev?.labMetrics) return null;
  return {
    scores: { performance: prev.performanceScore, accessibility: prev.accessibilityScore, bestPractices: prev.bestPracticesScore, seo: prev.seoScore },
    lab: prev.labMetrics,
  };
}

/** Cron: checks every connected site that has a production URL (skipping cancelled projects). */
export async function runAllSiteHealthChecks(): Promise<{ checked: number; failed: number; skipped: number }> {
  // Prune first so it still happens if the run hits the function time limit.
  try {
    await db.delete(siteHealthChecks).where(lt(siteHealthChecks.checkedAt, new Date(Date.now() - RETENTION_DAYS * 86_400_000)));
  } catch (err) {
    console.error("[site-health] prune failed", err);
  }

  const sites = await db
    .select({ projectId: siteAnalytics.projectId })
    .from(siteAnalytics)
    .innerJoin(projects, eq(projects.id, siteAnalytics.projectId))
    .where(and(isNotNull(projects.productionUrl), ne(projects.status, "cancelled")));

  let checked = 0;
  let failed = 0;
  const queue = [...sites];
  // Stop starting new checks with ~90s (one PageSpeed timeout) left of the route's 300s budget.
  const deadline = Date.now() + 200_000;
  const worker = async () => {
    for (let site = queue.shift(); site && Date.now() < deadline; site = queue.shift()) {
      try {
        await runSiteHealthCheck(site.projectId);
        checked++;
      } catch (err) {
        failed++;
        console.error("[site-health] check failed", site.projectId, err);
      }
    }
  };
  await Promise.all([worker(), worker()]);
  return { checked, failed, skipped: queue.length };
}
