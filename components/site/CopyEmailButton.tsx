"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy } from "lucide-react";

import { Button, type ButtonProps } from "@/components/ui/button";
import { CONTACT } from "./contact-info";

/** Copies the email address; the icon and label swap to a confirmation for 2s. */
export function CopyEmailButton({
  variant = "outline",
  size = "xl",
  className,
  showAddress = false,
}: {
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  className?: string;
  showAddress?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT.email);
    } catch {
      window.location.href = `mailto:${CONTACT.email}`;
      return;
    }
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 2000);
  };

  const label = copied ? "Copied" : showAddress ? CONTACT.email : "Copy email";

  return (
    <Button type="button" variant={variant} size={size} onClick={copy} className={className}>
      <span className="relative grid size-4 place-items-center">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={copied ? "check" : "copy"}
            initial={{ opacity: 0, scale: 0.25, filter: "blur(2px)" }}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, scale: 0.25, filter: "blur(2px)" }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
            className="absolute"
          >
            {copied ? <Check className="text-success" /> : <Copy />}
          </motion.span>
        </AnimatePresence>
      </span>
      <span aria-live="polite">{label}</span>
    </Button>
  );
}
