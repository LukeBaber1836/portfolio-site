"use client";

import React, { useEffect, useRef } from "react";
import Image from "next/image";
import { motion } from "framer-motion";

import { cn } from "@/lib/utils";

/* Ring geometry, in the SVG's 506×506 user space. Angles in degrees, 0° = right, 90° = bottom. */
const C = 253;
const R = 250;

/** The ring's dashes: where each settles, in degrees on from the bottom going through the
 *  left, top and right (0…360), and its arc length. Uneven on purpose. */
const SEGMENTS: [number, number][] = [
  [8, 8], [34, 11], [52, 4], [80, 9], [98, 3], [124, 12], [150, 6], [168, 4],
  [190, 7], [212, 12], [238, 3], [256, 11], [282, 4], [302, 9], [330, 5], [348, 6],
];

/* Timeline (seconds from mount). The photo fades in from 0.5s; the dashes start stacked
   at the bottom and fan out one way round (left, over the top, back in on the right) on a
   damped spring, then rotation and breathing ease in. ~2.5s in all. */
const FAN_START = 0.45;
const SPRING_W = 5.2; // natural frequency, rad/s
const SPRING_Z = 0.72; // damping ratio: a slight overshoot, then settle
const STAGGER = 0.08; // the farthest dashes leave this much later
const DRIFT_IN: [number, number] = [FAN_START + 0.9, FAN_START + 2.05];
const SPIN = 6; // deg/s once moving
const SHIMMER = -45; // deg/s for the highlight sweep

/** Underdamped spring step response: 0 → 1 with a little overshoot. */
function spring(t: number) {
  if (t <= 0) return 0;
  const wd = SPRING_W * Math.sqrt(1 - SPRING_Z * SPRING_Z);
  const decay = Math.exp(-SPRING_Z * SPRING_W * t);
  return 1 - decay * (Math.cos(wd * t) + ((SPRING_Z * SPRING_W) / wd) * Math.sin(wd * t));
}
const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};

function arc(a0: number, a1: number) {
  const r0 = (a0 * Math.PI) / 180;
  const r1 = (Math.max(a1, a0 + 0.05) * Math.PI) / 180;
  const f = (n: number) => n.toFixed(2);
  return `M${f(C + R * Math.cos(r0))} ${f(C + R * Math.sin(r0))}A${R} ${R} 0 0 1 ${f(C + R * Math.cos(r1))} ${f(C + R * Math.sin(r1))}`;
}

/** Each dash's path at time `t` (seconds), given the accumulated spin. */
function frame(t: number, spin: number) {
  const drift = smoothstep(DRIFT_IN[0], DRIFT_IN[1], t);
  return SEGMENTS.map(([d, len], i) => {
    const p = spring(t - FAN_START - (STAGGER * d) / 360);
    const breathe = drift * 5 * Math.sin(0.35 * t + i * 1.7);
    const l = len * (0.35 + 0.65 * Math.min(p, 1)) * (1 + drift * 0.3 * Math.sin(0.5 * t + i * 2.3));
    const mid = 90 + (d + breathe) * p + spin;
    return arc(mid - l / 2, mid + l / 2);
  });
}

const START = frame(0, 0);

/** Headshot inside a rotating, glowing brushed-gold ring. Size it with `className` (e.g. `size-[…]`). */
const Photo = ({ className }: { className?: string }) => {
  const group = useRef<SVGGElement>(null);
  const shimmer = useRef<SVGLinearGradientElement>(null);
  const paths = useRef<(SVGPathElement | null)[]>([]);
  const cores = useRef<(SVGPathElement | null)[]>([]);

  useEffect(() => {
    const draw = (t: number, spin: number) => {
      frame(t, spin).forEach((d, i) => {
        paths.current[i]?.setAttribute("d", d);
        cores.current[i]?.setAttribute("d", d);
      });
      group.current?.setAttribute("opacity", String(smoothstep(FAN_START, FAN_START + 0.3, t)));
      shimmer.current?.setAttribute("gradientTransform", `rotate(${(t * SHIMMER).toFixed(2)} ${C} ${C})`);
    };

    // Reduced motion: the settled ring, still.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      draw(DRIFT_IN[0], 0);
      return;
    }

    let raf = 0;
    let spin = 0;
    let last = 0;
    const t0 = performance.now();
    const loop = (now: number) => {
      const t = (now - t0) / 1000;
      const dt = Math.min(Math.max(t - last, 0), 0.1); // no jump after a hidden tab
      last = t;
      // speed eases in and gently swells and slackens, like the old back-and-forth
      spin += dt * SPIN * smoothstep(DRIFT_IN[0], DRIFT_IN[1], t) * (0.7 + 0.3 * Math.sin(t * 0.21));
      draw(t, spin);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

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
      <svg className="absolute inset-0 size-full overflow-visible" fill="none" viewBox="0 0 506 506" aria-hidden>
        <defs>
          {/* a white-gold band that sweeps around the ring (rotated every frame) */}
          <linearGradient ref={shimmer} id="photo-gold" gradientUnits="userSpaceOnUse" x1="0" y1={C} x2="506" y2={C}>
            <stop offset="0%" stopColor="#c39a45" />
            <stop offset="36%" stopColor="#f0cc72" />
            <stop offset="48%" stopColor="#fff4d2" />
            <stop offset="52%" stopColor="#fff4d2" />
            <stop offset="64%" stopColor="#f0cc72" />
            <stop offset="100%" stopColor="#c39a45" />
          </linearGradient>
          {/* two-layer glow: a tight bloom and a wide warm haze */}
          <filter id="photo-glow" filterUnits="userSpaceOnUse" x="-60" y="-60" width="626" height="626">
            <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="near" />
            <feGaussianBlur in="SourceGraphic" stdDeviation="11" result="far" />
            <feMerge>
              <feMergeNode in="far" />
              <feMergeNode in="far" />
              <feMergeNode in="near" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <g ref={group} opacity={0} filter="url(#photo-glow)" stroke="url(#photo-gold)" strokeWidth={4.5} strokeLinecap="round">
          {START.map((d, i) => (
            <path
              key={i}
              ref={(el) => {
                paths.current[i] = el;
              }}
              d={d}
            />
          ))}
          {/* a hairline of near-white down the middle of each dash: the hot core of the glow */}
          {START.map((d, i) => (
            <path
              key={`core-${i}`}
              ref={(el) => {
                cores.current[i] = el;
              }}
              d={d}
              stroke="#fffbec"
              strokeWidth={1.3}
              strokeOpacity={0.92}
            />
          ))}
        </g>
      </svg>
    </motion.div>
  );
};

export default Photo;
