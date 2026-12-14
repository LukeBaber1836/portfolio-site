import "server-only";

import { and, eq, isNotNull, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { authUsers } from "@/lib/db/auth-schema";
import { projects, projectUpdates } from "@/lib/db/schema";
import { env } from "@/lib/env";
import { siteHostname } from "@/lib/github-oidc/verify";
import { audit } from "@/lib/services/audit";

// Posts project updates on behalf of the admin from trusted automation (a client site's GitHub
// workflow, verified by OIDC in app/api/project-updates). Deliberately NOT in a "use server"
// file and not reusing postProjectUpdate, so that function keeps its requireAdmin guard.
// Never emails anyone: emailedAt stays null.

export type AutomatedUpdateResult =
  | { status: "posted"; id: string; projectId: string }
  | { status: "duplicate"; projectId: string }
  | { status: "no_project" }
  | { status: "ambiguous_project" }
  | { status: "no_admin" };

/** Projects whose production URL hostname (ignoring "www.") equals the domain. */
async function projectIdsForDomain(domain: string) {
  const rows = await db
    .select({ id: projects.id, productionUrl: projects.productionUrl })
    .from(projects)
    .where(isNotNull(projects.productionUrl));
  const target = domain.toLowerCase().replace(/^www\./, "");
  return rows.filter((r) => siteHostname(r.productionUrl) === target).map((r) => r.id);
}

async function adminUserId() {
  const [admin] = await db
    .select({ id: authUsers.id })
    .from(authUsers)
    .where(sql`lower(${authUsers.email}) = lower(${env.ADMIN_EMAIL})`)
    .limit(1);
  return admin?.id ?? null;
}

export async function postAutomatedProjectUpdate(input: {
  domain: string;
  body: string;
  source: { repository: string; sha?: string; runId?: string };
}): Promise<AutomatedUpdateResult> {
  const projectIds = await projectIdsForDomain(input.domain);
  if (projectIds.length === 0) return { status: "no_project" };
  if (projectIds.length > 1) return { status: "ambiguous_project" };
  const projectId = projectIds[0]!;

  const authorUserId = await adminUserId();
  if (!authorUserId) return { status: "no_admin" };

  const result = await db.transaction(async (tx) => {
    // Serialise posts per project so a retried workflow run can't insert the same body twice.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${"project-update:" + projectId}))`);
    const [existing] = await tx
      .select({ id: projectUpdates.id })
      .from(projectUpdates)
      .where(and(eq(projectUpdates.projectId, projectId), eq(projectUpdates.body, input.body)))
      .limit(1);
    if (existing) return { status: "duplicate" as const, projectId };

    const [update] = await tx
      .insert(projectUpdates)
      .values({ projectId, authorUserId, body: input.body })
      .returning({ id: projectUpdates.id });
    return { status: "posted" as const, id: update!.id, projectId };
  });

  if (result.status === "posted") {
    await audit({
      actorUserId: authorUserId,
      action: "project_update.posted_by_github",
      entityType: "project",
      entityId: projectId,
      metadata: {
        updateId: result.id,
        repository: input.source.repository,
        sha: input.source.sha,
        runId: input.source.runId,
      },
    });
  }
  return result;
}
