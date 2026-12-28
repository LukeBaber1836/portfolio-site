"use client";

import { useEffect, useRef } from "react";

import css from "../demo.module.css";

const COUNT = 48;

/** Brass house numbers on brick. Scrolling moves the light. */
export function Numbers({ children }: { children: React.ReactNode }) {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const root = section.current!;
    const el = canvas.current!;
    const ctx = el.getContext("2d", { alpha: false })!;
    const size = matchMedia("(max-width: 820px), (max-aspect-ratio: 1/1)").matches ? "sm" : "lg";
    [el.width, el.height] = size === "lg" ? [1600, 900] : [900, 1600];
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

    const frames: HTMLImageElement[] = [];
    let raf = 0;
    let shown = -1;
    let last = 0;
    let drawn = "";

    const load = (i: number) => {
      if (frames[i]) return;
      const img = new window.Image();
      img.src = `/724/numbers/${size}-${String(i).padStart(2, "0")}.webp`;
      frames[i] = img;
    };
    const ready = (i: number) => frames[i]?.complete && frames[i].naturalWidth > 0;
    /** Closest frame that has arrived. */
    const nearest = (i: number) => {
      for (let d = 0; d < COUNT; d++) {
        if (ready(i - d)) return i - d;
        if (ready(i + d)) return i + d;
      }
      return -1;
    };

    const paint = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const box = root.getBoundingClientRect();
      const travel = box.height - window.innerHeight;
      // The light starts moving as the wall comes into view and lands before it leaves.
      const p = Math.min(1, Math.max(0, (window.innerHeight * 0.6 - box.top) / (travel + window.innerHeight * 0.45)));
      const target = reduced ? COUNT - 1 : p * (COUNT - 1);
      shown = shown < 0 ? target : shown + (target - shown) * (1 - Math.exp(-dt * 9));

      const a = nearest(Math.floor(shown));
      const b = Math.min(COUNT - 1, Math.floor(shown) + 1);
      const mix = a === Math.floor(shown) && ready(b) ? shown - a : 0;
      const key = `${a}:${mix.toFixed(2)}`;
      if (a >= 0 && key !== drawn) {
        ctx.globalAlpha = 1;
        ctx.drawImage(frames[a], 0, 0, el.width, el.height);
        if (mix > 0.01) {
          ctx.globalAlpha = mix;
          ctx.drawImage(frames[b], 0, 0, el.width, el.height);
        }
        drawn = key;
      }
      raf = requestAnimationFrame(paint);
    };

    // Coarse frames first, so the light can already move while the rest arrive.
    const nearby = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        nearby.disconnect();
        if (reduced) return load(COUNT - 1);
        for (const step of [8, 4, 2, 1]) for (let i = 0; i < COUNT; i += step) load(i);
        load(COUNT - 1);
      },
      { rootMargin: "250% 0px" },
    );
    const visible = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf);
      if (entry.isIntersecting) {
        last = performance.now();
        raf = requestAnimationFrame(paint);
      }
    });
    nearby.observe(root);
    visible.observe(root);
    return () => {
      cancelAnimationFrame(raf);
      nearby.disconnect();
      visible.disconnect();
    };
  }, []);

  return (
    <section ref={section} className={css.numbers} aria-label="Matthew 7:24">
      <div>
        <canvas ref={canvas} role="img" aria-label="Brass house numbers on a brick wall: 7:24" />
        {children}
      </div>
    </section>
  );
}
