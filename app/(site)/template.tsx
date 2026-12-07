"use client";

import { motion, useReducedMotion } from "framer-motion";

// Route enter for the marketing pages ("page side-by-side" tokens: 250ms, 8px, 3px blur).
export default function SiteTemplate({ children }: { children: React.ReactNode }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8, filter: "blur(3px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      // Stretch to fill <main> so the homepage hero can take the full screen height.
      className="flex flex-1 flex-col"
    >
      {children}
    </motion.div>
  );
}
