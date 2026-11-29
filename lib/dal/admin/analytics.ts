import "server-only";

import { asc, eq, sql } from "drizzle-orm";

import { requireAdmin } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { projects, siteAnalytics, type SiteAnalyticsRow } from "@/lib/db/schema";
import { audit } from "@/lib/services/audit";
import type { AnalyticsSite } from "@/lib/analytics/types";

/** Every connected site for a client (including ones hidden from the client). Admin only. */
export async function listClientAnalyticsSites(clientId: string): Promise<AnalyticsSite[]> {
  await requireAdmin();
  const rows = await db
    .select({
      projectId: projects.id,
      projectName: projects.name,
      url: projects.productionUrl,
      clientVisible: siteAnalytics.clientVisible,
    })
    .from(siteAnalytics)
    .innerJoin(projects, eq(projects.id, siteAnalytics.projectId))
    .where(eq(projects.clientId, clientId))
    .orderBy(asc(projects.name));
  return rows;
}

/** Minimal project facts the analytics actions need (cache paths, health check eligibility). */
export async function getAnalyticsProject(projectId: string) {
  await requireAdmin();
  const [project] = await db
    .select({ id: projects.id, clientId: projects.clientId, name: projects.name, productionUrl: projects.productionUrl })
    .from(projects)
    .where(eq(projects.id, projectId));
  return project ?? null;
}

/** The stored connection including the sealed key. Server-internal; never return this to the client. */
export async function getAnalyticsConnectionRow(projectId: string): Promise<SiteAnalyticsRow | null> {
  await requireAdmin();
  const [row] = await db.select().from(siteAnalytics).where(eq(siteAnalytics.projectId, projectId));
  return row ?? null;
}

export async function saveAnalyticsConnection(
  projectId: string,
  values: { host: string; posthogProjectId: string; apiKeyCiphertext: string; apiKeyHint: string },
  mode: "connected" | "updated",
) {
  const admin = await requireAdmin();
  const now = new Date();
  await db
    .insert(siteAnalytics)
    .values({ projectId, ...values, lastVerifiedAt: now, lastError: null })
    .onConflictDoUpdate({
      target: siteAnalytics.projectId,
      set: { ...values, lastVerifiedAt: now, lastError: null, updatedAt: now },
    });
  await audit({
    actorUserId: admin.user.id,
    action: `analytics.${mode}`,
    entityType: "project",
    entityId: projectId,
    metadata: { host: values.host, posthogProjectId: values.posthogProjectId },
  });
}

export async function setAnalyticsClientVisible(projectId: string, visible: boolean) {
  await requireAdmin();
  // Keep updated_at as-is: it's part of the dashboard cache key and visibility doesn't change the data.
  await db
    .update(siteAnalytics)
    .set({ clientVisible: visible, updatedAt: sql`${siteAnalytics.updatedAt}` })
    .where(eq(siteAnalytics.projectId, projectId));
}

/** Removes the connection (and its key). Health check history is kept. */
export async function deleteAnalyticsConnection(projectId: string) {
  const admin = await requireAdmin();
  await db.delete(siteAnalytics).where(eq(siteAnalytics.projectId, projectId));
  await audit({ actorUserId: admin.user.id, action: "analytics.disconnected", entityType: "project", entityId: projectId });
}
