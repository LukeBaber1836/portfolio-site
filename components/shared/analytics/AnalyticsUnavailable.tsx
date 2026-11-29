import { EmptyState } from "@/components/shared/EmptyState";
import type { AnalyticsResult } from "@/lib/analytics/types";

/** Not-connected / error state. Clients never see backend error text. */
export function AnalyticsUnavailable({
  result,
  admin = false,
  action,
}: {
  result: Exclude<AnalyticsResult, { status: "ok" }>;
  admin?: boolean;
  action?: React.ReactNode;
}) {
  const title =
    result.status === "not_connected"
      ? admin
        ? "Connect PostHog to see traffic for this site."
        : "Analytics aren't set up for this site yet."
      : admin
        ? result.message
        : "Analytics are temporarily unavailable. Check back soon.";
  return (
    <div className="rounded-lg border border-line bg-surface">
      <EmptyState compact title={title} action={action} />
    </div>
  );
}
