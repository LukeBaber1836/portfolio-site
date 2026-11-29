import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";

import { AnalyticsRefreshButton, AnalyticsRunCheckButton } from "@/components/admin/AnalyticsActions";
import { AnalyticsConnectionDialog } from "@/components/admin/AnalyticsConnectionDialog";
import { DashboardSection, SiteHealthSection, SiteHealthSkeleton } from "@/components/shared/analytics/AnalyticsSections";
import { AnalyticsSkeleton } from "@/components/shared/analytics/AnalyticsSkeleton";
import { AnalyticsUnavailable } from "@/components/shared/analytics/AnalyticsUnavailable";
import { PageHeader } from "@/components/shared/PageHeader";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { getConnectionSummary } from "@/lib/analytics";
import { RANGE_KEYS, parseRange, type RangeKey } from "@/lib/analytics/types";
import { getProject } from "@/lib/dal/admin/projects";
import { hostOf } from "@/lib/references/preview";

// "Run check" waits on PageSpeed (~30s).
export const maxDuration = 120;

const isUuid = (s: string) => /^[0-9a-f-]{36}$/.test(s);

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = isUuid(id) ? await getProject(id) : null;
  return { title: data ? `Analytics · ${data.project.name}` : "Analytics" };
}

export default async function ProjectAnalyticsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ range?: string }>;
}) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const range = parseRange((await searchParams).range);
  const data = await getProject(id);
  if (!data) notFound();
  const { project, client } = data;
  const clientLabel = client.company || client.name;
  const summary = await getConnectionSummary(id).catch(() => null);
  const url = project.productionUrl;
  const host = url ? hostOf(url) : null;

  const header = (actions?: React.ReactNode) => (
    <PageHeader
      back={{ href: `/admin/projects/${id}`, label: project.name }}
      title="Analytics"
      meta={[
        <Link key="client" href={`/admin/clients/${client.id}`} className="hover:text-white hover:underline">
          {clientLabel}
        </Link>,
        url && host ? (
          <a key="url" href={url} target="_blank" rel="noopener noreferrer" className="hover:text-white hover:underline">
            {host}
          </a>
        ) : null,
        summary && !summary.clientVisible ? "Hidden from client" : null,
      ]}
      actions={actions}
    />
  );

  if (!summary) {
    return (
      <>
        {header()}
        <AnalyticsUnavailable admin result={{ status: "not_connected" }} action={<AnalyticsConnectionDialog projectId={id} summary={null} />} />
      </>
    );
  }

  const rangeHrefs = Object.fromEntries(RANGE_KEYS.map((k) => [k, `/admin/projects/${id}/analytics?range=${k}`])) as Record<RangeKey, string>;

  return (
    <>
      {header(<AnalyticsRefreshButton projectId={id} />)}
      <div className="space-y-8">
        <Suspense key={range} fallback={<AnalyticsSkeleton />}>
          <DashboardSection admin projectId={id} range={range} rangeHrefs={rangeHrefs} />
        </Suspense>

        <section>
          <SectionHeader title="Site health" />
          <Suspense fallback={<SiteHealthSkeleton />}>
            <SiteHealthSection admin projectId={id} action={<AnalyticsRunCheckButton projectId={id} hasProductionUrl={!!url} />} />
          </Suspense>
        </section>
      </div>
    </>
  );
}
