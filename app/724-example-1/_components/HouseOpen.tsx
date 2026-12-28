"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";

import css from "../demo.module.css";

/** A house-shaped window that widens into the whole photo as you scroll. `p` runs 0 to 1. */
function houseShape(w: number, h: number, p: number) {
  const mix = (a: number, b: number) => a + (b - a) * p;
  const unit = Math.min(w * 0.36, h * 0.34);
  const half = mix(unit, w / 2);
  const eave = mix(h * 0.6, 0);
  const rise = half * 0.62;
  const floor = mix(h * 0.6 + unit * 0.72, h);
  const c = w / 2;
  const roof = (x: number) => eave - rise * (1 - x / half);
  const [near, far] = [half * 0.48, half * 0.66];
  const top = roof(near) - half * 0.12;
  const points = [
    [c - half, floor],
    [c - half, eave],
    [c, eave - rise],
    [c + near, roof(near)],
    [c + near, top],
    [c + far, top],
    [c + far, roof(far)],
    [c + half, eave],
    [c + half, floor],
  ];
  return `polygon(${points.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(",")})`;
}

export function HouseOpen({ children }: { children: React.ReactNode }) {
  const section = useRef<HTMLElement>(null);
  const photo = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = section.current!;
    const el = photo.current!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const paint = () => {
      const box = root.getBoundingClientRect();
      const w = el.clientWidth;
      const h = el.clientHeight;
      // Fully open a little before the section lets go, so the phone number has time on screen.
      const t = reduced ? 1 : Math.min(1, Math.max(0, -box.top / ((box.height - h) * 0.75)));
      const p = t * t * (3 - 2 * t);
      el.style.clipPath = p === 1 ? "none" : houseShape(w, h, p);
      root.style.setProperty("--open", p.toFixed(4));
      root.toggleAttribute("data-open", p > 0.85);
    };
    paint();
    window.addEventListener("scroll", paint, { passive: true });
    window.addEventListener("resize", paint);
    return () => {
      window.removeEventListener("scroll", paint);
      window.removeEventListener("resize", paint);
    };
  }, []);

  return (
    <section ref={section} id="contact" className={css.contact} aria-label="Contact">
      <div>
        <h2>Thinking about building?</h2>
        <div ref={photo} className={css.window}>
          <Image
            src="/724/photos/madison-crossing-side.webp"
            alt="White farmhouse with a timber porch at dusk"
            fill
            sizes="(max-width: 820px) 330vw, 100vw"
          />
        </div>
        {children}
      </div>
    </section>
  );
}
