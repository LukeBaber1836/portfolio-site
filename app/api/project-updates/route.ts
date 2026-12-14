import { revalidatePath } from "next/cache";
import { z } from "zod";

import { bearerToken, verifyGithubOidcToken } from "@/lib/github-oidc/verify";
import { postAutomatedProjectUpdate } from "@/lib/services/automated-updates";

// A client site's GitHub workflow (.github/workflows/client-update.yml, push to main) posts a
// project update here when a change goes live. Auth is the run's GitHub Actions OIDC token;
// see lib/github-oidc/verify.ts for every check. Responses never include project data.

// Same rules as postUpdateAction.
const bodySchema = z.object({ body: z.string().trim().min(5, "Write a few words").max(5000) });

const MAX_REQUEST_BYTES = 64 * 1024;

function error(status: number, message: string) {
  return Response.json({ error: message }, { status });
}

export async function POST(request: Request) {
  const auth = await verifyGithubOidcToken(bearerToken(request.headers.get("authorization")));
  if (!auth.ok) return error(auth.status, auth.error);

  const raw = await request.text();
  if (raw.length > MAX_REQUEST_BYTES) return error(422, "Request body is too large.");
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return error(422, 'Send JSON like {"body": "..."}.');
  }
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return error(422, `"body" must be a string of 5 to 5000 characters (after trimming).`);
  }

  const { claims } = auth;
  let result;
  try {
    result = await postAutomatedProjectUpdate({
      domain: auth.domain,
      body: parsed.data.body,
      source: {
        repository: auth.repository,
        sha: typeof claims.sha === "string" ? claims.sha : undefined,
        runId: typeof claims.run_id === "string" ? claims.run_id : undefined,
      },
    });
  } catch (err) {
    console.error("[project-updates] failed to post", err);
    return error(500, "Could not post the update. Try again later.");
  }

  switch (result.status) {
    case "no_project":
      return error(
        404,
        `No project has a production URL on ${auth.domain}. Set the project's production URL to https://${auth.domain} in the admin.`,
      );
    case "ambiguous_project":
      return error(
        409,
        `More than one project has a production URL on ${auth.domain}. Leave it on exactly one project.`,
      );
    case "no_admin":
      console.error("[project-updates] no user account matches ADMIN_EMAIL");
      return error(500, "Server is not configured to post updates.");
    case "duplicate":
      return Response.json({ status: "duplicate" }, { status: 200 });
    case "posted":
      revalidatePath(`/admin/projects/${result.projectId}`);
      revalidatePath(`/portal/projects/${result.projectId}`);
      revalidatePath("/portal", "layout");
      return Response.json({ status: "posted", id: result.id }, { status: 201 });
  }
}
