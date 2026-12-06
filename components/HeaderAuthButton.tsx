"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";

import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth/client";
import { cn } from "@/lib/utils";

// Rendered client-side so marketing pages stay static; the session is read from /api/auth.
// Plain outline: the header's one gold element is "Start a project".
const HeaderAuthButton = ({ className }: { className?: string }) => {
  const { data } = authClient.useSession();
  const user = data?.user as { role?: string | null } | undefined;
  const href = user ? (user.role === "admin" ? "/admin" : "/portal") : "/login";
  const label = user ? (user.role === "admin" ? "Admin" : "Client portal") : "Client login";

  return (
    <Button asChild variant="outline" className={cn("overflow-hidden", className)}>
      <Link href={href}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={label}
            initial={{ opacity: 0, y: 4, filter: "blur(2px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -4, filter: "blur(2px)" }}
            transition={{ duration: 0.15, ease: "easeInOut" }}
            className="block"
          >
            {label}
          </motion.span>
        </AnimatePresence>
      </Link>
    </Button>
  );
};

export default HeaderAuthButton;
