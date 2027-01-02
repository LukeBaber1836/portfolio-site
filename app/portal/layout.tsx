import type { Metadata } from "next";

import { AppShell, type NavGroup } from "@/components/app-shell/AppShell";
import { ClientSwitcher } from "@/components/portal/ClientSwitcher";
import { ImpersonationBanner } from "@/components/portal/ImpersonationBanner";
import { SiteFavicon } from "@/components/shared/SiteFavicon";
import { requireClient } from "@/lib/auth/guards";
import { clientDisplayName } from "@/lib/auth/portal-client";
import { portalAnalyticsSites } from "@/lib/dal/portal-analytics";
import { portalClientFavicons, portalOpenInvoiceCount } from "@/lib/dal/portal";

export const metadata: Metadata = { title: { default: "Client Portal · Luke Baber", template: "%s · Client Portal" } };
export const dynamic = "force-dynamic";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const { user, client, clients, impersonatedBy } = await requireClient();
  const [openInvoices, analyticsSites, favicons] = await Promise.all([
    portalOpenInvoiceCount(),
    // A failure here just hides the nav item.
    portalAnalyticsSites().catch(() => []),
    portalClientFavicons().catch((): Record<string, string> => ({})),
  ]);

  // Settings lives in the avatar menu (AppShell footer) — not repeated here.
  const groups: NavGroup[] = [
    { items: [{ title: "Overview", href: "/portal", icon: "dashboard", exact: true }] },
    {
      label: "Your work",
      items: [
        { title: "Projects", href: "/portal/projects", icon: "projects" },
        ...(analyticsSites.length > 0 ? [{ title: "Analytics", href: "/portal/analytics", icon: "analytics" as const }] : []),
        { title: "Files", href: "/portal/files", icon: "files" },
        { title: "Requests", href: "/portal/requests", icon: "requests" },
      ],
    },
    {
      label: "Billing",
      items: [
        { title: "Invoices", href: "/portal/invoices", icon: "invoices", badge: openInvoices },
        { title: "Hours", href: "/portal/hours", icon: "hours" },
      ],
    },
  ];

  const activeName = clientDisplayName(client);

  return (
    <AppShell
      area="Client Portal"
      groups={groups}
      user={user}
      scopeKey={client.id}
      banner={impersonatedBy ? <ImpersonationBanner clientName={activeName} userName={user.name} /> : undefined}
      topbar={
        clients.length > 1 ? (
          <ClientSwitcher
            currentId={client.id}
            clients={clients.map((c) => ({
              id: c.id,
              label: clientDisplayName(c),
              faviconUrl: favicons[c.id] ?? null,
            }))}
          />
        ) : (
          <span className="inline-flex min-w-0 items-center gap-2 text-[13px] text-fg-3">
            <SiteFavicon faviconUrl={favicons[client.id] ?? null} fallback="building" size="xs" framed={false} />
            <span className="truncate">{activeName}</span>
          </span>
        )
      }
    >
      {children}
    </AppShell>
  );
}
