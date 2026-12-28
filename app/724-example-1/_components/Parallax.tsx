"use client";

import { motion, useScroll, useTransform } from "motion/react";
import Image from "next/image";
import { useRef } from "react";

import css from "../demo.module.css";

// `css.moves` holds these still for visitors who ask for reduced motion.

/** A photo that sits deeper than its frame: it slides slower than the page. */
export function DeepPhoto({
  src,
  alt,
  sizes,
  at,
  className,
}: {
  src: string;
  alt: string;
  sizes: string;
  at?: string;
  className?: string;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: frame, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-7%", "7%"]);
  return (
    <div ref={frame} className={`${css.deep} ${className ?? ""}`}>
      <motion.div className={css.moves} style={{ y }}>
        <Image src={src} alt={alt} fill sizes={sizes} style={{ objectPosition: at }} />
      </motion.div>
    </div>
  );
}
