"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import { HOMES, LINES } from "../content";
import css from "../demo.module.css";
import { FilmPlayer } from "../player";
import {
  CLEAR,
  clearedAt,
  FPS,
  frameAt,
  restingPoint,
  SCREENS,
  settledAt,
  slideAt,
  slideRest,
  STOPS,
} from "../timeline";

/** The 4K stills that fade in over the film when it comes to rest. */
const STILLS = [{ id: "start", frame: 0 }, ...STOPS];
const COMPACT = "(max-width: 820px), (max-aspect-ratio: 1/1)";
/** From this frame on, the gallery photos start loading. */
const GALLERY_NEAR = 600;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export function Film() {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const slides = useRef<(HTMLDivElement | null)[]>([]);
  const goTo = useRef<(screens: number) => void>(() => undefined);

  /** Index into LINES, or -1 while the camera is travelling. */
  const [line, setLine] = useState(-1);
  /** Gallery picture on show; -1 is still the film. */
  const [home, setHome] = useState(-1);
  const [galleryNear, setGalleryNear] = useState(false);
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    const root = section.current!;
    const pinned = stage.current!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const size = matchMedia(COMPACT).matches ? "sm" : "lg";
    const player = reduced ? null : new FilmPlayer(canvas.current!, size);
    const stills = STILLS.map(({ id, frame }) => ({
      frame,
      src: `/724/stills/${id}-${size}.webp`,
      el: pinned.querySelector<HTMLImageElement>(`[data-still="${id}"]`)!,
    }));

    let raf = 0;
    let last = 0;
    let shown = -1;
    let direction: 1 | -1 = 1;
    let previousY = window.scrollY;
    let scrolledAt = 0;
    let touching = false;
    let glide: { from: number; to: number; start: number; duration: number } | null = null;

    let top = 0;
    let tall = 1;
    const remeasure = () => {
      top = window.scrollY + root.getBoundingClientRect().top;
      tall = pinned.clientHeight;
    };
    remeasure();
    const screens = () => (window.scrollY - top) / tall;

    const glideTo = (target: number, now: number, pace: number) => {
      const from = window.scrollY;
      const to = Math.round(top + target * tall);
      const frames = Math.abs(frameAt(target) - frameAt(screens()));
      const still = 500 + 900 * Math.min(1, Math.abs(to - from) / tall);
      const duration = frames < 1 ? still : Math.min(4600, Math.max(600, (frames / FPS / pace) * 1000));
      glide = { from, to, start: now, duration };
    };

    const paint = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;

      if (glide) {
        const t = clamp01((now - glide.start) / glide.duration);
        // Leaves at some speed, arrives softly.
        const eased = 0.8 * (t ** 3 - 2 * t ** 2 + t) + 3 * t ** 2 - 2 * t ** 3;
        window.scrollTo({ top: glide.from + (glide.to - glide.from) * eased, behavior: "instant" });
        if (t === 1) glide = null;
      } else if (!reduced && !touching && scrolledAt && now - scrolledAt > 130) {
        scrolledAt = 0;
        const rest = restingPoint(screens(), direction);
        if (rest !== null && Math.abs(top + rest * tall - window.scrollY) > 2) glideTo(rest, now, 2);
      }

      const s = screens();
      let target = frameAt(s);
      if (reduced) {
        target = stills.reduce((a, b) => (Math.abs(b.frame - target) < Math.abs(a.frame - target) ? b : a)).frame;
      }
      if (shown < 0 || reduced) shown = target;
      else shown += (target - shown) * (1 - Math.exp(-dt * 11));
      if (Math.abs(target - shown) < 0.35) shown = target;

      const frame = Math.round(shown);
      player?.show(frame);
      for (const still of stills) {
        if (Math.abs(still.frame - frame) < 180 && !still.el.getAttribute("src")) still.el.src = still.src;
        still.el.toggleAttribute("data-on", reduced ? still.frame === frame : shown === still.frame);
      }

      const cleared = clearedAt(s);
      const settle = settledAt(s);
      pinned.toggleAttribute("data-cleared", cleared === 1);
      pinned.style.setProperty("--cleared", cleared.toFixed(4));
      pinned.style.setProperty("--settled", settle.toFixed(4));
      let current = -1;
      slides.current.forEach((el, i) => {
        const p = slideAt(s, i);
        el?.style.setProperty("--up", p.toFixed(4));
        if (p > 0.5) current = i;
      });

      setLine(cleared < 0.9 || settle > 0.02 ? -1 : LINES.findIndex((l) => frame >= l.from && frame <= l.to));
      setHome(current);
      setSettled(settle > 0.8);
      if (frame > GALLERY_NEAR) setGalleryNear(true);
      raf = requestAnimationFrame(paint);
    };

    const onScroll = () => {
      const y = window.scrollY;
      if (!glide && y !== previousY) {
        direction = y > previousY ? 1 : -1;
        scrolledAt = performance.now();
      }
      previousY = y;
    };
    const interrupt = () => {
      if (!glide) return;
      glide = null;
      scrolledAt = performance.now();
    };
    const onKey = (e: KeyboardEvent) => {
      if (/^(Arrow|Page|Home|End| )/.test(e.key)) interrupt();
    };
    const onTouchStart = () => {
      touching = true;
      interrupt();
    };
    const onTouchEnd = () => {
      touching = false;
      void player?.wake();
      if (scrolledAt) scrolledAt = performance.now();
    };

    goTo.current = (target) => {
      if (reduced) window.scrollTo({ top: top + target * tall, behavior: "instant" });
      else glideTo(target, performance.now(), 2);
    };

    // Only runs while the film is on screen.
    const watcher = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf);
      if (entry.isIntersecting) {
        remeasure();
        last = performance.now();
        raf = requestAnimationFrame(paint);
      }
    });
    watcher.observe(root);
    const resizer = new ResizeObserver(remeasure);
    resizer.observe(pinned);
    void player?.load();

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("wheel", interrupt, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchEnd, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      watcher.disconnect();
      resizer.disconnect();
      player?.destroy();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", interrupt);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <section
      ref={section}
      id="top"
      className={css.film}
      style={{ "--screens": SCREENS } as React.CSSProperties}
      aria-label="The Brickhaven house, built and toured as you scroll"
    >
      {/* Where the header's "Homes" link lands: the film, settled in its frame. */}
      <div id="homes" className={css.homesMark} style={{ "--at": slideRest(-1) } as React.CSSProperties} />

      <div ref={stage} className={css.stage}>
        <div className={css.screen}>
          <canvas ref={canvas} aria-hidden="true" />
          {STILLS.map(({ id }) => (
            <img key={id} data-still={id} alt="" />
          ))}
          {HOMES.map((h, i) => (
            <div
              key={h.name}
              ref={(el) => {
                slides.current[i] = el;
              }}
              className={css.slide}
            >
              {galleryNear && <Image src={h.src} alt={h.alt} fill sizes="(max-width: 820px) 92vw, 60vw" />}
            </div>
          ))}
        </div>

        <div className={css.shade} data-line={line >= 0 || undefined} />

        <div className={css.lines}>
          {LINES.map((l, i) => (
            <p key={l.text} data-on={i === line || undefined}>
              {l.text}
            </p>
          ))}
        </div>

        <div className={css.gallery} inert={!settled}>
          <h2 className="sr-only">Homes</h2>
          <ul>
            {HOMES.map((h, i) => (
              <li key={h.name} data-on={Math.max(0, home) === i || undefined}>
                <button type="button" onClick={() => goTo.current(slideRest(i))}>
                  {h.name}
                </button>
              </li>
            ))}
          </ul>
          <p>
            Next: the 2027 Parade Home
            <br />
            $720,000, ready June 2027
          </p>
          <a href={HOMES[Math.max(0, home)].href} target="_blank" rel="noreferrer">
            See {HOMES[Math.max(0, home)].name}
          </a>
        </div>

        <div className={css.opening}>
          <picture>
            <source media={COMPACT} srcSet="/724/stills/opening-sm.webp" />
            <img
              src="/724/stills/opening-lg.webp"
              alt="The Brickhaven home at dusk, brick lit from the ground, under an oak in fall"
              fetchPriority="high"
            />
          </picture>
        </div>
        <div className={css.title}>
          <h1>Quality homes in East Texas</h1>
          <button type="button" className={css.scroll} aria-label="Scroll down" onClick={() => goTo.current(CLEAR + 0.1)}>
            <svg viewBox="0 0 120 120" aria-hidden="true">
              <defs>
                <path id="scroll-ring" d="M60 14a46 46 0 1 1 0 92a46 46 0 1 1 0-92" />
              </defs>
              <g>
                {[0, 20, 40, 60, 80].map((at) => (
                  <text key={at}>
                    <textPath href="#scroll-ring" startOffset={`${at}%`}>
                      Scroll
                    </textPath>
                  </text>
                ))}
              </g>
              <path d="M60 40v40M46 66l14 14l14-14" />
            </svg>
          </button>
        </div>
      </div>
    </section>
  );
}
