"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import { BUILDS } from "../content";
import css from "../demo.module.css";

/** Full-screen photo behind a list. Scrolling steps through it; pointing at a name jumps ahead. */
export function Builds() {
  const section = useRef<HTMLElement>(null);
  const [scrolled, setScrolled] = useState(0);
  const [pointed, setPointed] = useState<number | null>(null);
  const active = pointed ?? scrolled;

  useEffect(() => {
    const onScroll = () => {
      setPointed(null);
      const box = section.current!.getBoundingClientRect();
      const p = -box.top / (box.height - window.innerHeight);
      setScrolled(Math.min(BUILDS.length - 1, Math.max(0, Math.floor(p * BUILDS.length))));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const goTo = (i: number) => {
    const root = section.current!;
    const top = window.scrollY + root.getBoundingClientRect().top;
    const travel = root.offsetHeight - window.innerHeight;
    window.scrollTo({ top: top + ((i + 0.5) / BUILDS.length) * travel, behavior: "instant" });
  };

  return (
    <section ref={section} className={css.builds} aria-label="What we build">
      <div>
        {BUILDS.map((b, i) => (
          <div key={b.name} className={css.build} data-on={i <= active || undefined}>
            {"src" in b ? (
              <Image src={b.src} alt={b.alt} fill sizes="(max-width: 820px) 250vw, 100vw" style={{ objectPosition: b.at }} />
            ) : (
              <span role="img" aria-label="7:24 Escapes, Outdoor Living" className={css.escapes} />
            )}
          </div>
        ))}
        <ul>
          {BUILDS.map((b, i) => (
            <li key={b.name} data-on={i === active || undefined}>
              <button
                type="button"
                onPointerEnter={(e) => e.pointerType === "mouse" && setPointed(i)}
                onPointerLeave={() => setPointed(null)}
                onClick={() => goTo(i)}
              >
                {b.name}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
