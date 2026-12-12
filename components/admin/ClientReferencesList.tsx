import Link from "next/link";
import { Link2, StickyNote } from "lucide-react";

import type { ProjectReference } from "@/lib/db/schema";
import { formatDate } from "@/lib/format";
import { hostOf } from "@/lib/references/preview";

/** Read-only list of references a client added in their portal, newest first. */
export function ClientReferencesList({ rows }: { rows: { reference: ProjectReference; projectName: string }[] }) {
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
      {rows.map(({ reference: r, projectName }) => (
        <li key={r.id} className="flex items-center gap-3 px-3 py-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-surface-2">
            {r.kind === "link" && r.faviconUrl ? (
              <img src={r.faviconUrl} alt="" loading="lazy" className="size-4 rounded-sm" />
            ) : r.kind === "link" ? (
              <Link2 className="size-4 text-fg-3" aria-hidden />
            ) : (
              <StickyNote className="size-4 text-fg-3" aria-hidden />
            )}
          </span>
          <div className="min-w-0 flex-1">
            {r.url ? (
              <a href={r.url} target="_blank" rel="noopener noreferrer" className="block truncate text-[13px] text-white hover:underline">
                {r.title}
              </a>
            ) : (
              <p className="truncate text-[13px] text-white">{r.title}</p>
            )}
            <p className="truncate text-xs text-fg-3">
              {r.url ? `${hostOf(r.url)} · ` : r.note ? `${r.note} · ` : ""}
              <Link href={`/admin/projects/${r.projectId}`} className="hover:text-white hover:underline">
                {projectName}
              </Link>
            </p>
          </div>
          <span className="shrink-0 text-xs tabular-nums text-fg-3">{formatDate(r.createdAt, "MMM d")}</span>
        </li>
      ))}
    </ul>
  );
}
