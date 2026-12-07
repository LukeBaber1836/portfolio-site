"use client";

import React from "react";
import Image from "next/image";
import { motion } from "framer-motion";

import { cn } from "@/lib/utils";

/** Headshot inside a rotating, glowing brushed-gold ring. Size it with `className` (e.g. `size-[…]`). */
const Photo = ({ className }: { className?: string }) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { delay: 0.5, duration: 0.5, ease: "easeInOut" } }}
      className={cn("relative aspect-square", className)}
    >
      {/* image */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { delay: 0.5, duration: 1.5, ease: "easeInOut" } }}
        className="absolute inset-[1.2%] rounded-full mix-blend-lighten"
      >
        <Image
          src="/images/luke-headshot.png"
          preload
          sizes="(min-width: 1200px) 50vh, 300px"
          fill
          alt="Luke Baber headshot"
          className="rounded-full object-contain"
        />
      </motion.div>

      {/* ring */}
      <svg className="absolute inset-0 size-full overflow-visible" fill="transparent" viewBox="0 0 506 506" aria-hidden>
        <defs>
          <linearGradient id="photo-gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#cfa64e" />
            <stop offset="30%" stopColor="#f3d076" />
            <stop offset="50%" stopColor="#fff0c4" />
            <stop offset="70%" stopColor="#f0cc72" />
            <stop offset="100%" stopColor="#c39a45" />
          </linearGradient>
          <filter id="photo-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <motion.circle
          cx="253"
          cy="253"
          r="250"
          stroke="url(#photo-gold)"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ strokeDasharray: "24 10 0 0" }}
          animate={{
            strokeDasharray: ["15 120 25 25", "16 25 92 72", "4 250 22 22"],
            rotate: [60, 200],
          }}
          transition={{ duration: 30, repeat: Infinity, repeatType: "reverse", ease: "easeInOut" }}
          style={{ filter: "url(#photo-glow)" }}
        />
      </svg>
    </motion.div>
  );
};

export default Photo;
