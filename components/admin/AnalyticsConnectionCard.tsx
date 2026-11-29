"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { disconnectAnalyticsAction, setAnalyticsVisibilityAction } from "@/app/admin/_actions/analytics";
import { AnalyticsConnectionDialog } from "@/components/admin/AnalyticsConnectionDialog";
import { ActionButton } from "@/components/shared/ActionButton";
import { Property, PropertyList } from "@/components/shared/PropertyList";
import { Switch } from "@/components/ui/switch";
import { formatAgo } from "@/lib/analytics/format";
import type { AnalyticsConnectionSummary } from "@/lib/analytics/types";
import { useRouter } from "next/navigation";

const REGION_LABEL = { us: "US", eu: "EU", custom: "Self-hosted" } as const;

/** Right-rail connection settings for a project's PostHog analytics. */
export function AnalyticsConnectionCard({
  projectId,
  summary,
  hasProductionUrl,
}: {
  projectId: string;
  summary: AnalyticsConnectionSummary | null;
  hasProductionUrl: boolean;
}) {
  const router = useRouter();
  const [visible, setVisible] = useState(summary?.clientVisible ?? false);
  const [, startTransition] = useTransition();

  if (!summary) {
    return (
      <div className="space-y-3">
        <p className="text-[13px] text-fg-3">Not connected</p>
        <AnalyticsConnectionDialog projectId={projectId} summary={null} />
        {!hasProductionUrl && <p className="text-xs text-fg-3">Add a production domain to enable site health checks.</p>}
      </div>
    );
  }

  async function toggle(next: boolean) {
    setVisible(next);
    const res = await setAnalyticsVisibilityAction(projectId, next);
    if (!res.ok) {
      setVisible(!next);
      toast.error(res.error);
      return;
    }
    if (res.message) toast.success(res.message);
    startTransition(() => router.refresh());
  }

  return (
    <div className="space-y-3">
      <PropertyList>
        <Property label="Project">
          <span className="block truncate" title={summary.host}>
            {summary.posthogProjectId} · {REGION_LABEL[summary.region]}
          </span>
        </Property>
        <Property label="Key">
          <span className="font-mono text-xs text-fg-2">{summary.apiKeyHint}</span>
        </Property>
        <Property label="Verified">
          <span className="text-fg-2" suppressHydrationWarning>
            {summary.lastVerifiedAt ? formatAgo(summary.lastVerifiedAt) : "Never"}
          </span>
        </Property>
        <Property label="Client sees it">
          <Switch checked={visible} onCheckedChange={toggle} aria-label="Visible to client" />
        </Property>
      </PropertyList>
      {summary.lastError && <p className="text-xs leading-5 text-danger">{summary.lastError}</p>}
      {!hasProductionUrl && <p className="text-xs text-fg-3">Add a production domain to enable site health checks.</p>}
      <div className="flex flex-wrap items-center gap-2">
        <AnalyticsConnectionDialog projectId={projectId} summary={summary} />
        <ActionButton
          variant="ghost"
          size="sm"
          className="text-fg-3 hover:bg-danger/10 hover:text-danger"
          action={disconnectAnalyticsAction.bind(null, projectId)}
          confirm={{
            title: "Disconnect PostHog?",
            description: "The client will no longer see analytics for this site. You can reconnect anytime.",
            confirmLabel: "Disconnect",
            destructive: true,
          }}
        >
          Disconnect
        </ActionButton>
      </div>
      <Link href={`/admin/projects/${projectId}/analytics`} className="inline-block text-[13px] text-fg-2 transition-colors hover:text-white">
        Open dashboard →
      </Link>
    </div>
  );
}
