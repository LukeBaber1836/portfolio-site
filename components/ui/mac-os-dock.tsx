"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import { cn } from "@/lib/utils";

/**
 * macOS-style dock (adapted from 21st.dev "mac-os-dock" by dhmnpunit). Same cosine
 * magnification and easing as the original; changes: icon positions are derived from the
 * current scales (no second lerp), the frame loop only runs while something is moving,
 * the viewport size is read without a hydration mismatch, and each app is a real button
 * with its name as a hover label.
 */

export interface DockApp {
  id: string;
  name: string;
  icon: string;
}

interface MacOSDockProps {
  apps: DockApp[];
  onAppClick: (appId: string) => void;
  /** Apps that show the "running" dot. */
  openApps?: string[];
  /** The app marked as current for assistive tech. */
  activeApp?: string;
  className?: string;
  "aria-label"?: string;
}

function subscribeResize(cb: () => void) {
  window.addEventListener("resize", cb);
  return () => window.removeEventListener("resize", cb);
}
const viewportMin = () => Math.min(window.innerWidth, window.innerHeight);

/** Icon size, peak magnification and falloff width for a viewport's smaller side. */
function configFor(d: number) {
  if (d < 480) return { baseIconSize: Math.max(44, d * 0.1), maxScale: 1.35, effectWidth: d * 0.45 };
  if (d < 768) return { baseIconSize: Math.max(48, d * 0.07), maxScale: 1.5, effectWidth: d * 0.35 };
  if (d < 1024) return { baseIconSize: Math.max(56, d * 0.06), maxScale: 1.6, effectWidth: d * 0.3 };
  return { baseIconSize: Math.max(60, Math.min(76, d * 0.05)), maxScale: 1.7, effectWidth: 300 };
}

export function MacOSDock({ apps, onAppClick, openApps = [], activeApp, className, ...rest }: MacOSDockProps) {
  const d = useSyncExternalStore(subscribeResize, viewportMin, () => 1024);
  const { baseIconSize, maxScale, effectWidth } = configFor(d);
  const spacing = Math.max(4, baseIconSize * 0.08);
  const padding = Math.max(8, baseIconSize * 0.12);

  const [scales, setScales] = useState<number[]>(() => apps.map(() => 1));
  const [running, setRunning] = useState(false);
  const mouseX = useRef<number | null>(null);
  const live = useRef(scales); // latest scales, for the frame loop
  const iconRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const targetScales = useCallback(
    (mx: number | null) =>
      apps.map((_, i) => {
        if (mx === null) return 1;
        const center = i * (baseIconSize + spacing) + baseIconSize / 2;
        const minX = mx - effectWidth / 2;
        if (center < minX || center > mx + effectWidth / 2) return 1;
        const theta = ((center - minX) / effectWidth) * 2 * Math.PI;
        return 1 + ((1 - Math.cos(theta)) / 2) * (maxScale - 1);
      }),
    [apps, baseIconSize, spacing, effectWidth, maxScale],
  );

  // Ease toward the target each frame; stop once settled.
  useEffect(() => {
    if (!running) return;
    let id = 0;
    const loop = () => {
      const target = targetScales(mouseX.current);
      const k = mouseX.current !== null ? 0.2 : 0.12;
      const next = target.map((t, i) => {
        const s = live.current[i] ?? 1;
        return s + (t - s) * k;
      });
      live.current = next;
      setScales(next);
      if (next.some((s, i) => Math.abs(s - target[i]) > 0.002)) id = requestAnimationFrame(loop);
      else setRunning(false);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [running, targetScales]);

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return; // no magnification on touch
    mouseX.current = e.clientX - e.currentTarget.getBoundingClientRect().left - padding;
    setRunning(true);
  };
  const onLeave = () => {
    mouseX.current = null;
    setRunning(true);
  };

  const bounce = (i: number) => {
    const el = iconRefs.current[i];
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.animate([{ translate: "0 0" }, { translate: `0 ${-baseIconSize * 0.2}px` }, { translate: "0 0" }], {
      duration: 420,
      easing: "cubic-bezier(0.33, 1, 0.68, 1)",
    });
  };

  // Lay icons out left to right at their current sizes.
  const s = apps.map((_, i) => scales[i] ?? 1);
  const centers: number[] = [];
  let x = 0;
  for (const scale of s) {
    const w = baseIconSize * scale;
    centers.push(x + w / 2);
    x += w + spacing;
  }
  const contentWidth = x - spacing;

  return (
    <div
      role="group"
      aria-label={rest["aria-label"]}
      className={cn("backdrop-blur-md", className)}
      style={{
        width: contentWidth + padding * 2,
        padding,
        background: "rgba(45, 45, 45, 0.6)",
        borderRadius: Math.max(12, baseIconSize * 0.36),
        border: "1px solid rgba(255, 255, 255, 0.12)",
        boxShadow: `0 ${baseIconSize * 0.1}px ${baseIconSize * 0.4}px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.12), inset 0 -1px 0 rgba(0,0,0,0.2)`,
      }}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
      <div className="relative w-full" style={{ height: baseIconSize }}>
        {apps.map((app, i) => {
          const size = baseIconSize * s[i];
          const open = openApps.includes(app.id);
          return (
            <button
              key={app.id}
              ref={(el) => {
                iconRefs.current[i] = el;
              }}
              type="button"
              aria-label={app.name}
              aria-current={activeApp === app.id ? "true" : undefined}
              onClick={() => {
                bounce(i);
                onAppClick(app.id);
              }}
              className="group/app absolute bottom-0 cursor-pointer rounded-[22%] outline-none focus-visible:ring-2 focus-visible:ring-accent/70 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
              style={{ left: centers[i] - size / 2, width: size, height: size, zIndex: Math.round(s[i] * 10) }}
            >
              {/* Plain <img>: resized every frame while magnifying. */}
              <img
                src={app.icon}
                alt=""
                width={size}
                height={size}
                draggable={false}
                className="size-full object-contain"
                style={{
                  filter: `drop-shadow(0 ${2 + (s[i] - 1) * 4}px ${3 + (s[i] - 1) * 6}px rgba(0,0,0,${0.25 + (s[i] - 1) * 0.2}))`,
                }}
              />
              {/* name label, like macOS; hover devices only (on touch it would just overflow) */}
              <span
                aria-hidden
                className="pointer-events-none absolute bottom-full left-1/2 mb-2.5 hidden -translate-x-1/2 rounded-md border border-white/10 bg-[rgba(30,30,30,0.85)] px-2.5 py-1 text-xs whitespace-nowrap text-white opacity-0 backdrop-blur-md transition-opacity duration-150 group-hover/app:opacity-100 group-focus-visible/app:opacity-100 [@media(hover:hover)]:block"
              >
                {app.name}
              </span>
              {open && (
                <span
                  aria-hidden
                  className="absolute left-1/2 -translate-x-1/2 rounded-full bg-white/85"
                  style={{
                    bottom: -Math.max(5, padding * 0.75),
                    width: Math.max(4, baseIconSize * 0.065),
                    height: Math.max(4, baseIconSize * 0.065),
                  }}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default MacOSDock;
