import { AnalyticsSkeleton } from "@/components/shared/analytics/AnalyticsSkeleton";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <>
      <Skeleton className="mb-6 h-7 w-40" />
      <AnalyticsSkeleton />
    </>
  );
}
