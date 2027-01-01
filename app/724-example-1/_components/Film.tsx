"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import { HOMES, LINES } from "../content";
import css from "../demo.module.css";
import { FilmPlayer } from "../player";
import {
  FPS,
  frameAt,
  FRONT,
  leavingAt,
  nextRest,
  restingPoint,
  SCREENS,
  settledAt,
  slideAt,
  slideRest,
  STOPS,
} from "../timeline";

const COMPACT = "(max-width: 820px), (max-aspect-ratio: 1/1)";
const MOTION = "(prefers-reduced-motion: no-preference)";
const COMPACT_MOTION = `${MOTION} and (max-width: 820px), ${MOTION} and (max-aspect-ratio: 1/1)`;
/** From this frame on, the gallery photos start loading. */
const GALLERY_NEAR = 900;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export function Film() {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const intro = useRef<HTMLVideoElement>(null);
  const slides = useRef<(HTMLDivElement | null)[]>([]);
  const goTo = useRef<(screens: number) => void>(() => undefined);
  const goOn = useRef<() => void>(() => undefined);

  /** The build has played and the finished front is up. */
  const [landed, setLanded] = useState(false);
  /** Index into LINES, or -1 while the camera is travelling. */
  const [line, setLine] = useState(-1);
  /** Gallery picture on show; -1 is still the film. */
  const [home, setHome] = useState(-1);
  const [galleryNear, setGalleryNear] = useState(false);
  const [settled, setSettled] = useState(false);
  /** The arrow is up: at every stop in the house, and gone from the gallery on. */
  const [arrow, setArrow] = useState(false);

  useEffect(() => {
    const root = section.current!;
    const pinned = stage.current!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const size = matchMedia(COMPACT).matches ? "sm" : "lg";
    const player = reduced ? null : new FilmPlayer(canvas.current!, size);
    const stills = STOPS.map(({ id, frame }) => ({
      frame,
      src: `/724/stills/${id}-${size}.webp`,
      el: pinned.querySelector<HTMLImageElement>(`[data-still="${id}"]`)!,
      retryAt: 0,
    }));

    let raf = 0;
    let last = 0;
    let shown = -1;
    let restedAt = 0;
    let direction: 1 | -1 = 1;
    let previousY = window.scrollY;
    let scrolledAt = 0;
    let touching = false;
    let step = { at: -400, to: 0 };
    let glide: { from: number; to: number; start: number; duration: number } | null = null;

    const clip = intro.current!;
    const gone = new AbortController();
    let isLanded = false;
    let settleDown = () => {};
    const quiet = new Promise<void>((resolve) => (settleDown = resolve));
    let clipOff = false;
    let fetching = false;
    /** The build gets the whole connection first; the rest of the film waits its turn. */
    const fetchFilm = () => {
      if (fetching || gone.signal.aborted) return;
      fetching = true;
      void player?.load(quiet);
    };
    const land = () => {
      if (isLanded || gone.signal.aborted) return;
      isLanded = true;
      clip.pause();
      setLanded(true);
      settleDown();
      fetchFilm();
    };
    clip.addEventListener("canplaythrough", fetchFilm, { signal: gone.signal });
    clip.addEventListener("ended", land, { signal: gone.signal });
    if (clip.readyState === 4) fetchFilm();
    // Low Power Mode refuses to play it, and a slow line may never get it going: show the house instead.
    if (clip.ended || reduced) land();
    else clip.play().catch(land);
    const giveUp = [
      setTimeout(() => clip.currentTime === 0 && land(), 5000),
      setTimeout(land, 11000),
    ];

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
      const duration = frames < 1 ? still : Math.min(5600, Math.max(600, (frames / FPS / pace) * 1000));
      glide = { from, to, start: now, duration };
      direction = to < from ? -1 : 1;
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
      if (!isLanded && s > 0.02) land();
      let target = frameAt(s);
      if (reduced) {
        target = stills.reduce((a, b) => (Math.abs(b.frame - target) < Math.abs(a.frame - target) ? b : a)).frame;
      }
      if (shown < 0 || reduced) shown = target;
      else shown += (target - shown) * (1 - Math.exp(-dt * 11));
      if (Math.abs(target - shown) < 0.35) shown = target;

      const frame = Math.round(shown);
      player?.show(frame);
      if (shown !== target) restedAt = now;
      for (const still of stills) {
        const { el } = still;
        if (fetching && Math.abs(still.frame - frame) < 180 && !el.getAttribute("src") && now > still.retryAt) {
          el.src = still.src;
        }
        // A picture that did not make it gets another go, and never shows as a broken one.
        const broken = el.complete && !!el.getAttribute("src") && !el.naturalWidth;
        if (broken) {
          el.removeAttribute("src");
          still.retryAt = now + 1500;
        }
        const here = reduced ? still.frame === frame : shown === still.frame;
        // Wait for the film to arrive at the same view, so the sharp picture only sharpens it.
        const arrived = reduced || player?.isShowing(still.frame) || now - restedAt > 700;
        const on = isLanded && here && arrived && el.complete && el.naturalWidth > 0;
        el.toggleAttribute("data-on", on);
      }
      // The clip's last frame stays up until the film underneath can take over.
      if (isLanded && !clipOff && (frame !== FRONT || player?.isShowing(FRONT))) {
        clipOff = true;
        clip.toggleAttribute("data-off", true);
      }

      const leaving = leavingAt(s);
      const settle = settledAt(s);
      pinned.toggleAttribute("data-away", leaving === 1);
      pinned.style.setProperty("--leaving", leaving.toFixed(4));
      pinned.style.setProperty("--settled", settle.toFixed(4));
      let current = -1;
      slides.current.forEach((el, i) => {
        const p = slideAt(s, i);
        el?.style.setProperty("--up", p.toFixed(4));
        if (p > 0.5) current = i;
      });

      const caption = settle > 0.02 ? -1 : LINES.findIndex((l) => frame >= l.from && frame <= l.to);
      setLine(caption);
      setArrow(isLanded && (leaving < 0.3 || caption >= 0));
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
      player?.wake();
      if (scrolledAt) scrolledAt = performance.now();
    };

    goTo.current = (target) => {
      if (reduced) window.scrollTo({ top: top + target * tall, behavior: "instant" });
      else glideTo(target, performance.now(), 2);
    };
    goOn.current = () => {
      const now = performance.now();
      // A double click is one step, not two. On a phone the second tap has just stopped the flight, so pick it up again.
      if (now - step.at < 400) {
        if (!glide) goTo.current(step.to);
        return;
      }
      if (glide && now - glide.start < glide.duration / 2) return;
      const next = nextRest(glide ? (glide.to - top) / tall : screens());
      if (next === null) return;
      step = { at: now, to: next };
      goTo.current(next);
    };

    // Only runs while the film is on screen.
    const watcher = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf);
      if (entry.isIntersecting) {
        remeasure();
        last = performance.now();
        raf = requestAnimationFrame(paint);
      } else {
        glide = null;
      }
    });
    watcher.observe(root);
    const resizer = new ResizeObserver(remeasure);
    resizer.observe(pinned);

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
      gone.abort();
      giveUp.forEach(clearTimeout);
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
      aria-label="The Brickhaven house, built as the page opens and toured as you scroll"
    >
      {/* Where the header's "Homes" link lands: the film, settled in its frame. */}
      <div id="homes" className={css.homesMark} style={{ "--at": slideRest(-1) } as React.CSSProperties} />

      <div ref={stage} className={css.stage}>
        <div className={css.screen}>
          <canvas ref={canvas} aria-hidden="true" />
          <video
            ref={intro}
            poster="/724/film/intro.webp"
            width={1920}
            height={1080}
            preload="auto"
            autoPlay
            muted
            playsInline
            disablePictureInPicture
            disableRemotePlayback
            tabIndex={-1}
            aria-hidden="true"
          >
            <source media={COMPACT_MOTION} src="/724/film/intro-sm.mp4" type="video/mp4" />
            <source media={MOTION} src="/724/film/intro-lg.mp4" type="video/mp4" />
          </video>
          {STOPS.map(({ id }, i) => (
            <img
              key={id}
              data-still={id}
              alt={i ? "" : "The finished Brickhaven home by day: brick gables, a curved front walk and an oak in fall"}
            />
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

        <div className={css.title} data-in={landed || undefined}>
          <h1>Quality homes in East Texas</h1>
        </div>

        {/* The same corner at every stop, so you can click through the house without moving. */}
        <button
          type="button"
          className={css.scroll}
          data-on={arrow || undefined}
          inert={settled}
          aria-label="Next"
          onClick={() => goOn.current()}
        >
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
      </div>
    </section>
  );
}
