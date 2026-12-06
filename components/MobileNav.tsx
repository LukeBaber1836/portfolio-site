"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Menu } from "lucide-react";

import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import HeaderAuthButton from "./HeaderAuthButton";
import { siteLinks } from "@/components/site/contact-info";

const MobileNav = () => {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        aria-label="Open menu"
        className="flex size-10 items-center justify-center rounded-md text-white transition-colors hover:bg-white/[0.06]"
      >
        <Menu className="size-5" />
      </SheetTrigger>
      {/* h-dvh tracks the visible viewport (mobile browser bars), and the panel scrolls
          if its content is ever taller, so the buttons are always reachable. */}
      <SheetContent
        className="flex h-dvh w-full flex-col overflow-y-auto overscroll-contain border-l border-line bg-background px-6 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:max-w-sm"
        // Close after any link tap (including the current page, which wouldn't change the route).
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("a")) setOpen(false);
        }}
      >
        <SheetTitle className="sr-only">Menu</SheetTitle>
        <Link href="/" className="text-2xl font-semibold tracking-tight">
          Luke<span className="text-accent">.</span>
        </Link>

        <nav aria-label="Main" className="mt-10 flex flex-col">
          {siteLinks.map((link) => {
            const active = link.path === pathname;
            return (
              <Link
                key={link.path}
                href={link.path}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center justify-between border-b border-line py-4 text-lg transition-colors",
                  active ? "text-white" : "text-fg-2 hover:text-white",
                )}
              >
                {link.name}
                {active && <span className="size-1.5 rounded-full bg-accent" aria-hidden />}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto flex flex-col gap-2 pt-10">
          <Button asChild size="xl">
            <Link href="/contact">
              Start a project
              <ArrowRight />
            </Link>
          </Button>
          <HeaderAuthButton className="h-11" />
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default MobileNav;
