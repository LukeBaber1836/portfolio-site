"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { siteLinks } from "@/components/site/contact-info";
import { cn } from "@/lib/utils";

const Nav = () => {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="flex gap-8 min-[1800px]:gap-10 min-[1800px]:text-lg">
      {siteLinks.map((link) => {
        const active = link.path === pathname;
        return (
          <Link
            key={link.path}
            href={link.path}
            aria-current={active ? "page" : undefined}
            className={cn(
              "font-medium capitalize transition-all hover:text-accent",
              active && "border-b-2 border-accent text-accent",
            )}
          >
            {link.name}
          </Link>
        );
      })}
    </nav>
  );
};

export default Nav;
