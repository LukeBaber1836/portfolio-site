"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";

import { siteLinks } from "@/components/site/contact-info";
import { cn } from "@/lib/utils";


/** Desktop nav: the active link sits on a flat white/7% chip that glides between items. */
const Nav = () => {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="flex items-center gap-1">
      {siteLinks.map((link) => {
        const active = link.path === pathname;
        return (
          <Link
            key={link.path}
            href={link.path}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative rounded-md px-3 py-1.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50",
              active ? "text-white" : "text-fg-2 hover:text-white",
            )}
          >
            {active && (
              <motion.span
                layoutId="site-nav-active"
                className="absolute inset-0 rounded-md bg-white/[0.07]"
                transition={{ type: "spring", stiffness: 500, damping: 40 }}
              />
            )}
            <span className="relative">{link.name}</span>
          </Link>
        );
      })}
    </nav>
  );
};

export default Nav;
