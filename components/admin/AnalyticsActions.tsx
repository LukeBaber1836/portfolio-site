"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { refreshAnalyticsAction, runHealthCheckAction } from "@/app/admin/_actions/analytics";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/actions";

function useRunner(run: () => Promise<ActionResult<unknown>>) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [, startTransition] = useTransition();
  async function go() {
    setPending(true);
    try {
      const res = await run();
      if (res.ok) {
        if (res.message) toast.success(res.message);
        startTransition(() => router.refresh());
      } else {
        toast.error(res.error);
      }
    } catch {
      toast.error("Something went wrong. Try again.");
    } finally {
      setPending(false);
    }
  }
  return { pending, go };
}

/** Drops cached PostHog data so the page re-queries. */
export function AnalyticsRefreshButton({ projectId }: { projectId: string }) {
  const { pending, go } = useRunner(() => refreshAnalyticsAction(projectId));
  return (
    <Button variant="outline" size="sm" onClick={go} disabled={pending}>
      {pending ? "Refreshing…" : "Refresh"}
    </Button>
  );
}

/** Runs a site health check now. PageSpeed can take ~30s, so the label changes while it waits. */
export function AnalyticsRunCheckButton({ projectId, hasProductionUrl }: { projectId: string; hasProductionUrl: boolean }) {
  const { pending, go } = useRunner(() => runHealthCheckAction(projectId));
  return (
    <span className="flex items-center gap-3">
      {!hasProductionUrl && <span className="text-xs text-fg-3">Add a production domain first</span>}
      <Button variant="outline" size="sm" onClick={go} disabled={pending || !hasProductionUrl} aria-busy={pending}>
        {pending && <Loader2 className="animate-spin" aria-hidden />}
        {pending ? "Checking…" : "Run check"}
      </Button>
    </span>
  );
}
