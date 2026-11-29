import { Skeleton } from "@/components/ui/skeleton";

/** Suspense fallback: strip-height block when compact, else strip + chart + panels. */
export function AnalyticsSkeleton({ compact }: { compact?: boolean }) {
  if (compact) return <Skeleton className="h-[98px] rounded-lg" />;
  return (
    <div className="space-y-4" aria-hidden>
      <Skeleton className="h-8 w-72" />
      <Skeleton className="h-[98px] rounded-lg" />
      <Skeleton className="h-[320px] rounded-lg" />
      <div className="grid gap-4 lg:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-60 rounded-lg" />
        ))}
      </div>
    </div>
  );
}
