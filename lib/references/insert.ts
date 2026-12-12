import "server-only";

import { eq, sql } from "drizzle-orm";

import { UserError } from "@/lib/actions";
import { db } from "@/lib/db";
import { projectReferences, type ReferenceSource } from "@/lib/db/schema";
import { hostOf, normalizeUrl, resolveLinkPreview } from "@/lib/references/preview";

export type ReferenceInput = {
  url?: string;
  title?: string;
  note?: string;
};

/**
 * Insert a link (with resolved preview) or a plain text note on a project.
 * No auth here: callers check that the project is theirs first.
 * Preview resolution never fails the insert; a null screenshot just means
 * the card falls back to favicon + domain.
 */
export async function insertReference(
  projectId: string,
  input: ReferenceInput,
  by: { userId: string; addedBy: ReferenceSource },
) {
  const url = input.url?.trim() ? normalizeUrl(input.url) : null;
  if (input.url?.trim() && !url) throw new UserError("That link doesn't look valid.");
  const note = input.note?.trim() || null;
  if (!url && !note) throw new UserError("Add a link or a note.");
  const title = input.title?.trim() || null;

  const preview = url ? await resolveLinkPreview(url) : null;
  const [{ max } = { max: -1 }] = await db
    .select({ max: sql<number>`coalesce(max(${projectReferences.sortOrder}), -1)::int` })
    .from(projectReferences)
    .where(eq(projectReferences.projectId, projectId));
  const [reference] = await db
    .insert(projectReferences)
    .values({
      projectId,
      kind: url ? "link" : "note",
      url,
      title: title ?? preview?.title ?? (url ? (hostOf(url) ?? url) : "Note"),
      note,
      screenshotUrl: preview?.screenshotUrl,
      faviconUrl: preview?.faviconUrl,
      sortOrder: max + 1,
      createdBy: by.userId,
      addedBy: by.addedBy,
      // A client adding something means they like it; they can still flip the vote.
      status: by.addedBy === "client" ? "approved" : "pending",
    })
    .returning();
  return reference!;
}
