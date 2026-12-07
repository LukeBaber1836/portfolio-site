"use client";

import { useEffect, useRef } from "react";

/* The part: a 14-tooth gear with a bore and six lightening holes, 48 mm across and
   10 mm thick, printed in 44 layers. Units: 1 = outer radius. */
const TEETH = 14;
const R_OUT = 1;
const R_ROOT = 0.84;
const HEIGHT = 0.42;
const LAYERS = 44;
const ELEVATION = 0.62; // camera tilt, radians
const SPIN = 0.32; // rad/s when nobody is dragging
const PRINT_MS = 5200; // matches the "Printed" step's time on screen, less a beat to admire it

type Pt = [number, number];

function gearOutline(): Pt[] {
  const pts: Pt[] = [];
  const p = (Math.PI * 2) / TEETH;
  const at = (r: number, a: number): Pt => [r * Math.cos(a), r * Math.sin(a)];
  for (let k = 0; k < TEETH; k++) {
    const a = k * p;
    pts.push(at(R_ROOT, a - 0.3 * p), at(R_OUT, a - 0.16 * p), at(R_OUT, a + 0.16 * p), at(R_ROOT, a + 0.3 * p), at(R_ROOT * 0.995, a + 0.5 * p));
  }
  return pts;
}
function circle(cx: number, cy: number, r: number, n: number): Pt[] {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as Pt;
  });
}
const OUTER = gearOutline();
const HOLES: Pt[][] = [
  circle(0, 0, 0.24, 28),
  ...Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    return circle(0.55 * Math.cos(a), 0.55 * Math.sin(a), 0.11, 16);
  }),
];
/** Cumulative perimeter of the outline, to place the nozzle along the current layer. */
const PERIM = (() => {
  const acc = [0];
  for (let i = 1; i <= OUTER.length; i++) {
    const [x0, y0] = OUTER[i - 1];
    const [x1, y1] = OUTER[i % OUTER.length];
    acc.push(acc[i - 1] + Math.hypot(x1 - x0, y1 - y0));
  }
  return acc;
})();

const GOLD = "214, 173, 82";

/**
 * A part going from CAD model to printed: 0 wireframe with a dimension, 1 printed
 * layer by layer under a moving nozzle, 2 the finished part. Plain 2D canvas,
 * orthographic projection. Drag to turn it.
 */
export function PrintVisual({ step }: { step: number; cycle: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const phase = useRef({ step, start: 0 });

  // Note when each phase began, for the print progress.
  useEffect(() => {
    phase.current = { step, start: performance.now() };
  }, [step]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let w = 0;
    let h = 0;
    let dpr = 1;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    };

    let yaw = 0.5;
    let dragging = false;
    let lastX = 0;
    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      canvas.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      yaw += (e.clientX - lastX) * 0.012;
      lastX = e.clientX;
    };
    const onUp = () => {
      dragging = false;
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);

    const draw = () => {
      const s = Math.min(w, h * 1.25) * 0.34;
      const cosE = Math.cos(ELEVATION);
      const sinE = Math.sin(ELEVATION);
      const cx = w / 2;
      const cy = h / 2 + (HEIGHT * s * cosE) / 2;
      const cy0 = Math.cos(yaw);
      const sy0 = Math.sin(yaw);
      const proj = ([x, y]: Pt, z: number): Pt => {
        const rx = x * cy0 - y * sy0;
        const ry = x * sy0 + y * cy0;
        return [cx + rx * s, cy + ry * s * sinE - z * s * cosE];
      };
      const ring = (pts: Pt[], z: number) => {
        pts.forEach((p, i) => {
          const [X, Y] = proj(p, z);
          if (i === 0) ctx.moveTo(X, Y);
          else ctx.lineTo(X, Y);
        });
        ctx.closePath();
      };
      const layerPath = (z: number) => {
        ctx.beginPath();
        ring(OUTER, z);
        for (const hole of HOLES) ring(hole, z);
      };

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.lineJoin = "round";

      const { step: st, start } = phase.current;
      const dz = HEIGHT / LAYERS;

      if (st === 0) {
        // CAD wireframe: both faces, vertical edges at the teeth, and a dimension.
        ctx.lineWidth = 1;
        ctx.strokeStyle = "rgba(255,255,255,0.22)";
        layerPath(0);
        ctx.stroke();
        ctx.beginPath();
        OUTER.forEach((p, i) => {
          if (i % 5 === 1 || i % 5 === 2) {
            const [x0, y0] = proj(p, 0);
            const [x1, y1] = proj(p, HEIGHT);
            ctx.moveTo(x0, y0);
            ctx.lineTo(x1, y1);
          }
        });
        ctx.stroke();
        ctx.strokeStyle = "rgba(255,255,255,0.55)";
        layerPath(HEIGHT);
        ctx.stroke();

        // Ø dimension across the top face
        const a: Pt = [-1.18, 0];
        const b: Pt = [1.18, 0];
        const [ax, ay] = proj([a[0] * Math.cos(-yaw), a[0] * Math.sin(-yaw)], HEIGHT);
        const [bx, by] = proj([b[0] * Math.cos(-yaw), b[0] * Math.sin(-yaw)], HEIGHT);
        ctx.strokeStyle = `rgba(${GOLD}, 0.9)`;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        for (const [x, y] of [
          [ax, ay],
          [bx, by],
        ]) {
          ctx.moveTo(x, y - 5);
          ctx.lineTo(x, y + 5);
        }
        ctx.stroke();
        ctx.font = '11px "JetBrains Mono", monospace';
        ctx.textAlign = "center";
        ctx.fillStyle = "rgba(243, 208, 118, 0.95)";
        ctx.fillText("Ø 48.0 mm", (ax + bx) / 2, (ay + by) / 2 - 9);
        if (labelRef.current) labelRef.current.textContent = "CAD · 48 × 48 × 10 mm";
        return;
      }

      const progress = st === 1 ? (reduced ? 0.6 : Math.min((performance.now() - start) / PRINT_MS, 1)) : 1;
      const exact = progress * LAYERS;
      const done = Math.min(Math.floor(exact), LAYERS);
      const frac = exact - done;

      // ghost of the finished part while printing
      if (st === 1) {
        ctx.lineWidth = 1;
        ctx.strokeStyle = "rgba(255,255,255,0.09)";
        layerPath(HEIGHT);
        ctx.stroke();
      }

      // printed layers, bottom up: dark body, gold layer lines
      for (let i = 0; i < done; i++) {
        const top = i === done - 1;
        layerPath((i + 1) * dz);
        ctx.fillStyle = top ? "#1d1b17" : "#141416";
        ctx.fill("evenodd");
        ctx.lineWidth = top ? 1.2 : 1;
        ctx.strokeStyle = top ? `rgba(${GOLD}, 0.95)` : `rgba(${GOLD}, ${0.38 + 0.22 * ((i * 7) % 3) / 2})`;
        ctx.stroke();
      }

      // the layer going down now: a bright bead behind the nozzle
      if (st === 1 && done < LAYERS) {
        const z = (done + 1) * dz;
        const target = frac * PERIM[PERIM.length - 1];
        let k = 1;
        while (k < PERIM.length - 1 && PERIM[k] < target) k++;
        const [px, py] = OUTER[k - 1];
        const [qx, qy] = OUTER[k % OUTER.length];
        const t = (target - PERIM[k - 1]) / (PERIM[k] - PERIM[k - 1] || 1);
        const head: Pt = [px + (qx - px) * t, py + (qy - py) * t];

        ctx.beginPath();
        for (let i = 0; i < k; i++) {
          const [X, Y] = proj(OUTER[i], z);
          if (i === 0) ctx.moveTo(X, Y);
          else ctx.lineTo(X, Y);
        }
        const [hx, hy] = proj(head, z);
        ctx.lineTo(hx, hy);
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = "rgba(255, 236, 190, 0.95)";
        ctx.stroke();

        // nozzle
        const n = s * 0.13;
        ctx.beginPath();
        ctx.moveTo(hx, hy - 2);
        ctx.lineTo(hx - n * 0.35, hy - n * 0.7);
        ctx.lineTo(hx - n * 0.6, hy - n * 0.7);
        ctx.lineTo(hx - n * 0.6, hy - n * 1.9);
        ctx.lineTo(hx + n * 0.6, hy - n * 1.9);
        ctx.lineTo(hx + n * 0.6, hy - n * 0.7);
        ctx.lineTo(hx + n * 0.35, hy - n * 0.7);
        ctx.closePath();
        ctx.fillStyle = "#3a3a40";
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = "rgba(255,255,255,0.5)";
        ctx.stroke();
        // the carriage rod it hangs from
        ctx.beginPath();
        ctx.moveTo(hx, hy - n * 1.9);
        ctx.lineTo(hx, hy - n * 3.4);
        ctx.strokeStyle = "rgba(255,255,255,0.22)";
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(hx, hy, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = "#fff4d2";
        ctx.shadowColor = "rgba(243, 208, 118, 0.9)";
        ctx.shadowBlur = 10;
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      if (labelRef.current)
        labelRef.current.textContent = st === 1 ? `Layer ${Math.min(done + 1, LAYERS)} of ${LAYERS}` : "PLA · 44 layers · ready to fit";
    };

    let raf = 0;
    let last = performance.now();
    let visible = true;
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      if (!dragging && !reduced) yaw += dt * SPIN;
      draw();
      raf = visible && !document.hidden ? requestAnimationFrame(loop) : 0;
    };
    const wake = () => {
      if (!raf && visible && !document.hidden) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      wake();
    });
    io.observe(canvas);
    const ro = new ResizeObserver(() => {
      resize();
      draw();
    });
    ro.observe(canvas);
    document.addEventListener("visibilitychange", wake);
    resize();
    wake();

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", wake);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
    };
  }, []);

  return (
    <div className="relative aspect-[16/11] overflow-hidden rounded-xl border border-line bg-surface">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="A gear going from a CAD model to a 3D print, layer by layer"
        className="absolute inset-0 size-full cursor-grab touch-pan-y active:cursor-grabbing"
      />
      <span ref={labelRef} className="absolute bottom-3.5 left-4 text-xs tabular-nums text-fg-2" />
      <span className="absolute top-3.5 right-4 hidden text-xs text-fg-3 [@media(hover:hover)]:block">Drag to turn</span>
    </div>
  );
}
