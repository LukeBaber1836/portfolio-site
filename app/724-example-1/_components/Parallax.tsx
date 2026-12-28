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

/** The last scene: brass letters come up between the sky and the house, and the light moves across them. */
export function NightRise() {
  const scene = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: scene, offset: ["start end", "end end"] });
  const rise = useTransform(scrollYProgress, [0.4, 0.97], ["165%", "0%"]);
  const light = useTransform(scrollYProgress, [0.6, 1], [0, 1]);
  return (
    <div ref={scene} className={css.night}>
      <motion.h2 className={css.moves} style={{ y: rise }}>
        <span className="sr-only">Let’s build yours.</span>
        {(["a", "b"] as const).map((side) => (
          <motion.picture key={side} style={side === "b" ? { opacity: light } : undefined} aria-hidden="true">
            <source media="(max-width: 820px)" srcSet={`/724/brass/letters-sm-${side}.webp`} />
            <img src={`/724/brass/letters-lg-${side}.webp`} alt="" loading="lazy" />
          </motion.picture>
        ))}
      </motion.h2>
      <picture className={css.nightHouse}>
        <source media="(max-width: 820px)" srcSet="/724/stills/night-house-sm.webp" />
        <img
          src="/724/stills/night-house-lg.webp"
          width={2560}
          height={2200}
          loading="lazy"
          alt="The Brickhaven home at night, brick washed with light from the ground"
        />
      </picture>
    </div>
  );
}
