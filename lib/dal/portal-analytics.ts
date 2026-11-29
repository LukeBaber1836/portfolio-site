import "server-only";

import { and, asc, eq } from "drizzle-orm";

import { requireClient } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { projects, siteAnalytics } from "@/lib/db/schema";
import type { AnalyticsSite } from "@/lib/analytics/types";

/** Sites the signed-in client may see analytics for (connection.clientVisible && project.clientVisible), ordered by project name. */
export async function portalAnalyticsSites(): Promise<AnalyticsSite[]> {
  const { client } = await requireClient();
  return db
    .select({
      projectId: projects.id,
      projectName: projects.name,
      url: projects.productionUrl,
      clientVisible: siteAnalytics.clientVisible,
    })
    .from(siteAnalytics)
    .innerJoin(projects, eq(projects.id, siteAnalytics.projectId))
    .where(and(eq(projects.clientId, client.id), eq(projects.clientVisible, true), eq(siteAnalytics.clientVisible, true)))
    .orderBy(asc(projects.name));
}
