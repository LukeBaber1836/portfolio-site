"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Check, ChevronsUpDown, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { switchPortalClientAction } from "@/app/portal/_actions";
import { SiteFavicon } from "@/components/shared/SiteFavicon";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { switchDestination } from "@/lib/auth/portal-client";
import { cn } from "@/lib/utils";

export type SwitchableClient = {
  id: string;
  label: string;
  faviconUrl?: string | null;
};

export function ClientSwitcher({
  currentId,
  clients,
}: {
  currentId: string;
  clients: SwitchableClient[];
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [switchingTo, setSwitchingTo] = useState<string | null>(null);

  const current = clients.find((c) => c.id === currentId) ?? clients[0];
  if (!current) return null;

  const displayed = switchingTo ? (clients.find((c) => c.id === switchingTo) ?? current) : current;

  function handleSelect(targetId: string) {
    if (targetId === currentId || isPending) return;
    setSwitchingTo(targetId);
    startTransition(async () => {
      const res = await switchPortalClientAction(targetId);
      setSwitchingTo(null);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      const dest = switchDestination(pathname);
      if (dest !== pathname) {
        router.push(dest);
      }
      router.refresh();
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          disabled={isPending}
          aria-label={`Active business: ${current.label}. Switch business`}
          className={cn(
            "inline-flex h-8 max-w-full cursor-pointer items-center gap-2 rounded-md border border-line bg-surface/80 px-2.5 text-[13px] text-white transition-colors",
            "hover:border-white/[0.16] hover:bg-white/[0.05]",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50",
            "data-[state=open]:border-white/[0.16] data-[state=open]:bg-white/[0.06]",
            "disabled:cursor-wait disabled:opacity-70",
          )}
        >
          {isPending ? (
            <Loader2 className="size-3.5 shrink-0 animate-spin text-accent" aria-hidden />
          ) : (
            <SiteFavicon faviconUrl={displayed.faviconUrl} fallback="building" size="xs" framed={false} />
          )}
          <span className="max-w-[160px] truncate font-medium sm:max-w-[240px]">
            {displayed.label}
          </span>
          <ChevronsUpDown className="size-3.5 shrink-0 text-fg-3" strokeWidth={1.75} aria-hidden />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={6} className="w-64">
        <DropdownMenuLabel className="px-2 py-1 text-[11px] font-normal text-fg-3">
          Switch business
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="bg-white/[0.06]" />
        {clients.map((item) => {
          const active = item.id === current.id;
          return (
            <DropdownMenuItem
              key={item.id}
              onSelect={() => handleSelect(item.id)}
              className="cursor-pointer gap-2.5 py-2"
            >
              <SiteFavicon
                faviconUrl={item.faviconUrl}
                fallback="building"
                size="sm"
                active={active}
              />
              <span className={cn("min-w-0 flex-1 truncate text-[13px]", active ? "font-medium text-white" : "text-fg-2")}>
                {item.label}
              </span>
              {active && <Check className="size-3.5 shrink-0 text-accent" aria-label="Active" />}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
