"use server";

import { revalidatePath, updateTag } from "next/cache";
import { after } from "next/server";
import { z } from "zod";

import { fail, fromZodError, ok, optionalText, runAction, UserError, type ActionResult } from "@/lib/actions";
import { analyticsTag, forgetAnalyticsFailures } from "@/lib/analytics";
import { PostHogError, verifyConnection, verifyErrorToForm } from "@/lib/analytics/posthog";
import { openSecret, sealSecret } from "@/lib/analytics/secret";
import { apiKeyHint, isProjectToken, resolveTarget } from "@/lib/analytics/target";
import {
  deleteAnalyticsConnection,
  getAnalyticsConnectionRow,
  getAnalyticsProject,
  saveAnalyticsConnection,
  setAnalyticsClientVisible,
} from "@/lib/dal/admin/analytics";
import { requireAdmin } from "@/lib/auth/guards";
import { runSiteHealthCheck } from "@/lib/site-health";

export type AnalyticsConnectionInput = {
  region: "us" | "eu" | "custom";
  /** Required when region = "custom": https base URL of a self-hosted PostHog. */
  customHost?: string;
  /** Numeric PostHog project ID — or a pasted PostHog URL like https://us.posthog.com/project/12345/... (region + ID are read from it). */
  posthogProjectId: string;
  /** Personal API key (phx_…). Optional when editing an existing connection: blank keeps the stored key. */
  apiKey?: string;
};

const connectionSchema = z.object({
  region: z.enum(["us", "eu", "custom"]),
  customHost: optionalText,
  posthogProjectId: z.string().trim().min(1, "Enter the PostHog project ID"),
  apiKey: optionalText,
});

const projectIdSchema = z.string().uuid();

async function requireProject(projectId: string) {
  if (!projectIdSchema.safeParse(projectId).success) throw new UserError("Project not found.");
  const project = await getAnalyticsProject(projectId);
  if (!project) throw new UserError("Project not found.");
  return project;
}

/** Everywhere analytics data for a project shows up (admin pages and the client portal). */
function revalidateAnalyticsViews(project: { id: string; clientId: string }) {
  revalidatePath(`/admin/projects/${project.id}`);
  revalidatePath(`/admin/projects/${project.id}/analytics`);
  revalidatePath(`/admin/clients/${project.clientId}`);
  revalidatePath("/portal", "layout");
}

/** Verifies the credentials against PostHog (fails with field errors if not), then saves them and kicks off a site health check. */
export async function saveAnalyticsConnectionAction(projectId: string, input: AnalyticsConnectionInput): Promise<ActionResult<undefined>> {
  return runAction(async () => {
    await requireAdmin();
    const parsed = connectionSchema.safeParse(input);
    if (!parsed.success) return fromZodError(parsed.error);
    const project = await requireProject(projectId);
    const existing = await getAnalyticsConnectionRow(projectId);

    const target = resolveTarget({ region: parsed.data.region, customHost: parsed.data.customHost, posthogProjectId: parsed.data.posthogProjectId });
    if (!target.ok) return fail("Please fix the highlighted fields.", { [target.field]: target.message });

    let apiKey = parsed.data.apiKey;
    if (apiKey) {
      if (isProjectToken(apiKey)) {
        return fail("Please fix the highlighted fields.", {
          apiKey: "That's a project token — it can only send data. Create a personal API key with the Query read scope.",
        });
      }
    } else if (existing) {
      // The stored key only ever goes back to the host it was entered for.
      if (existing.host !== target.host) {
        return fail("Please fix the highlighted fields.", { apiKey: "Re-enter the API key when changing the region or host." });
      }
      try {
        apiKey = openSecret(existing.apiKeyCiphertext);
      } catch {
        return fail("Please fix the highlighted fields.", { apiKey: "Stored API key can't be read — re-enter it." });
      }
    } else {
      return fail("Please fix the highlighted fields.", { apiKey: "Enter a personal API key" });
    }

    try {
      await verifyConnection({ host: target.host, posthogProjectId: target.posthogProjectId, apiKey });
    } catch (err) {
      if (!(err instanceof PostHogError)) throw err;
      const mapped = verifyErrorToForm(err, target.host);
      return mapped.field ? fail("Please fix the highlighted fields.", { [mapped.field]: mapped.message }) : fail(mapped.message);
    }

    // Re-use the stored ciphertext when the key didn't change.
    const keyChanged = Boolean(parsed.data.apiKey);
    await saveAnalyticsConnection(
      projectId,
      {
        host: target.host,
        posthogProjectId: target.posthogProjectId,
        apiKeyCiphertext: keyChanged || !existing ? sealSecret(apiKey) : existing.apiKeyCiphertext,
        apiKeyHint: keyChanged || !existing ? apiKeyHint(apiKey) : existing.apiKeyHint,
      },
      existing ? "updated" : "connected",
    );

    forgetAnalyticsFailures(projectId);
    updateTag(analyticsTag(projectId));
    revalidateAnalyticsViews(project);

    if (project.productionUrl) {
      after(() => runSiteHealthCheck(projectId).catch((err) => console.error("[analytics] initial health check failed", err)));
    }
    return ok(undefined, existing ? "Connection updated" : "Analytics connected");
  });
}

export async function setAnalyticsVisibilityAction(projectId: string, visible: boolean): Promise<ActionResult<undefined>> {
  return runAction(async () => {
    const project = await requireProject(projectId);
    await setAnalyticsClientVisible(projectId, visible);
    revalidateAnalyticsViews(project);
    return ok(undefined, visible ? "Analytics visible to client" : "Analytics hidden from client");
  });
}

export async function disconnectAnalyticsAction(projectId: string): Promise<ActionResult<undefined>> {
  return runAction(async () => {
    const project = await requireProject(projectId);
    await deleteAnalyticsConnection(projectId);
    updateTag(analyticsTag(projectId));
    revalidateAnalyticsViews(project);
    return ok(undefined, "Analytics disconnected");
  });
}

/** Drops cached dashboard data so the next view re-queries PostHog. */
export async function refreshAnalyticsAction(projectId: string): Promise<ActionResult<undefined>> {
  return runAction(async () => {
    const project = await requireProject(projectId);
    forgetAnalyticsFailures(projectId);
    updateTag(analyticsTag(projectId));
    revalidateAnalyticsViews(project);
    return ok(undefined, "Refreshing from PostHog");
  });
}

/** Runs a site health check now (PageSpeed can take ~30s). */
export async function runHealthCheckAction(projectId: string): Promise<ActionResult<undefined>> {
  return runAction(async () => {
    const project = await requireProject(projectId);
    await runSiteHealthCheck(projectId);
    revalidateAnalyticsViews(project);
    return ok(undefined, "Health check complete");
  });
}
