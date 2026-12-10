/**
 * The script for PrintStoryVisual. A paper sketch waits just outside a simplified
 * Fusion window; it's dragged in at its own size, traced corner to corner, then
 * dimensioned to the real sizes (the drawing isn't to scale), extruded and chamfered.
 * The body is carried straight out into a simplified Bambu Studio window, sliced,
 * scrubbed and printed layer by layer, snapped off the plate, and the client stands a
 * cardstock menu in it. Every pointer move follows human-motion.ts. It drives the
 * scene's DOM (class toggles, inline styles) and a three.js canvas on a 1000 x 688
 * stage, so it runs once per mount and the component remounts to loop. three.js is
 * loaded on demand, so it stays out of the services page's initial bundle.
 */
import type * as ThreeNS from "three";

import { clickTiming, drift, keyGap, planMove, type MoveOpts } from "./human-motion";

export const STAGE_W = 1000;
export const STAGE_H = 688;

/** Thrown out of every pending wait/tween once the run is cancelled. */
export const STOP = Symbol("stop");

export type Run = { cancelled: boolean };

type Point = [number, number];
type P3 = [number, number, number];
type Box = { x: number; y: number; w: number; h: number };
type Disposable = { dispose(): void };
type Easing = (t: number) => number;
type Cursor = { el: HTMLDivElement; x: number; y: number; c: string };

const PEOPLE = {
  luke: { name: "Luke", c: "#f3d076", tb: "#fbefc8", tt: "#7a5a12", st: "rgba(0,0,0,.35)" },
  maya: { name: "Maya · Fieldstone", c: "#34c38f", tb: "#d3f5e4", tt: "#16734d", st: "rgba(255,255,255,.9)" },
} as const;

const PAPER_URL = "/images/services/print/sketch-paper.webp";
export const MENU_URL = "/images/services/print/menu.webp";

/* ---------- the part: a menu stand, its plate leaning back 15 degrees, a ledge to stop the card ---------- */
const D2R = Math.PI / 180;
const FOOT = 62,
  BASE_H = 4.2,
  POST_W = 3.6,
  POST_H = 10,
  PLATE_F = 17,
  PLATE_B = 40,
  TOPY = 118,
  LEAN = 15,
  DEPTH = 160;
/** The stand's side profile (mm) for a plate top at height `H`, its faces leaning `aF`/`aB` degrees off vertical. */
const profile = (H: number, aF: number, aB: number): Point[] => [
  [0, 0],
  [FOOT, 0],
  [FOOT, BASE_H],
  [PLATE_B, BASE_H],
  [PLATE_B + (H - BASE_H) * Math.tan(aB * D2R), H],
  [PLATE_F + (H - BASE_H) * Math.tan(aF * D2R), H],
  [PLATE_F, BASE_H],
  [POST_W, BASE_H],
  [POST_W, POST_H],
  [0, POST_H],
];
const PROFILE = profile(TOPY, LEAN, LEAN);
const NV = PROFILE.length;
const XMAX = PROFILE[4][0],
  XC = XMAX / 2;
/** The drawing on the paper, read at the scale that makes its base 62 mm: shorter, and a little more upright. */
const DRAWN = { H: 74.64, aF: Math.atan(17.96 / 70.44) / D2R, aB: Math.atan(17.48 / 70.44) / D2R };

/* ---------- the paper: shown at its own size, never scaled; the drawing's base corner and scale on it ---------- */
const PAPER_O: Point = [50.32, 319.94];
const PAPER_Z = 3.1917; // paper px per drawn mm
const OUTSIDE: Point = [762, 334]; // where it waits: just past the window's bottom-right corner
const DROP: Point = [436, 200]; // where it lands in Fusion's viewport
const VP = { x: 196, y: 102, w: 804, h: 546 }; // Fusion's viewport on the stage

/* ---------- the menu: cardstock as wide as the stand is long, standing on the base against the ledge ---------- */
const CARD_W = DEPTH,
  CARD_H = (DEPTH * 1356) / 900,
  CARD_T = 0.6;
/** Lean (degrees off vertical) at which the card's back rests on the plate's front top edge. */
const CARD_LEAN = (() => {
  const ex = PROFILE[5][0] - POST_W,
    ey = TOPY - BASE_H;
  return (Math.acos(CARD_T / Math.hypot(ex, ey)) - Math.atan2(ey, ex)) / D2R;
})();

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const clamp01 = (v: number) => clamp(v, 0, 1);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const easeInOut: Easing = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut: Easing = (t) => 1 - Math.pow(1 - t, 3);
const sstep = (t: number) => {
  t = clamp01(t);
  return t * t * (3 - 2 * t);
};
const LIN: Easing = (x) => x;
const SVG_NS = "http://www.w3.org/2000/svg";
const mkA = <K extends keyof SVGElementTagNameMap>(
  tag: K,
  at: Record<string, string | number>,
  parent?: Element,
  txt?: string,
): SVGElementTagNameMap[K] => {
  const e = document.createElementNS(SVG_NS, tag);
  for (const k in at) e.setAttribute(k, String(at[k]));
  if (txt != null) e.textContent = txt;
  if (parent) parent.appendChild(e);
  return e;
};

/* ---------- slicer: toolpaths per layer, in Bambu's line-type colours ---------- */
const LH = 0.2;
const COL = { outer: "#e8772e", inner: "#f3cb12", sparse: "#c4232d", solid: "#9b4fb8", top: "#e5402f" } as const;
const TX0 = -2,
  TW = 76,
  PPM = 8,
  CVW = TW * PPM,
  CVH = DEPTH * PPM;

type Seg = { x1: number; z1: number; x2: number; z2: number; c: string; len: number };
type Layer = { ints: Point[]; segs: Seg[]; total: number };

/** The profile's cross-section at height h: the [x0, x1] spans inside it. */
const xints = (poly: Point[], h: number): Point[] => {
  const xs: number[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i],
      b = poly[(i + 1) % poly.length];
    if ((a[1] <= h && b[1] > h) || (b[1] <= h && a[1] > h))
      xs.push(a[0] + ((h - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
  }
  xs.sort((p, q) => p - q);
  const out: Point[] = [];
  for (let i = 0; i + 1 < xs.length; i += 2) out.push([xs[i], xs[i + 1]]);
  return out;
};
/** Up to two spans of the finished profile at height h (what the print shader needs). */
const intervalsAt = (h: number) => xints(PROFILE, h).slice(0, 2);
const inAt = (ints: Point[], x: number) => ints.some(([a, b]) => x >= a && x <= b);
const seg = (x1: number, z1: number, x2: number, z2: number, c: string): Seg => ({ x1, z1, x2, z2, c, len: 0 });

function hatch(x0: number, z0: number, x1: number, z1: number, sp: number, dir: number, col: string, out: Seg[]) {
  const st = sp * Math.SQRT2;
  if (dir > 0) {
    for (let c = z0 - x1; c <= z1 - x0; c += st) {
      const xs = Math.max(x0, z0 - c),
        xe = Math.min(x1, z1 - c);
      if (xe - xs > 0.05) out.push(seg(xs, xs + c, xe, xe + c, col));
    }
  } else {
    for (let c = z0 + x0; c <= z1 + x1; c += st) {
      const xs = Math.max(x0, c - z1),
        xe = Math.min(x1, c - z0);
      if (xe - xs > 0.05) out.push(seg(xs, c - xs, xe, c - xe, col));
    }
  }
}
const rectLoop = (x0: number, z0: number, x1: number, z1: number, c: string): Seg[] => [
  seg(x0, z0, x1, z0, c),
  seg(x1, z0, x1, z1, c),
  seg(x1, z1, x0, z1, c),
  seg(x0, z1, x0, z0, c),
];

const layerCache = new Map<number, Layer>();
function getLayer(k: number): Layer {
  const cached = layerCache.get(k);
  if (cached) return cached;
  const h = (k - 0.5) * LH,
    ints = xints(PROFILE, h),
    up1 = xints(PROFILE, h + 1),
    upL = xints(PROFILE, h + LH),
    dn1 = h < 1 ? [] : xints(PROFILE, h - 1);
  const outer: Seg[] = [],
    inner: Seg[] = [],
    fill: Seg[] = [];
  ints.forEach(([a, b]) => {
    const rings: [number, string, Seg[]][] = [
      [0.45, COL.outer, outer],
      [1.35, COL.inner, inner],
      [2.25, COL.inner, inner],
    ];
    for (const [ins, c, arr] of rings) {
      const x0 = a + ins,
        x1 = b - ins;
      if (x1 - x0 < 0.5) continue;
      arr.push(...rectLoop(x0, ins, x1, DEPTH - ins, c));
    }
    const cuts = [a, b];
    for (const L of [up1, upL, dn1])
      for (const [p, q] of L) {
        if (p > a && p < b) cuts.push(p);
        if (q > a && q < b) cuts.push(q);
      }
    cuts.sort((p, q) => p - q);
    for (let i = 0; i + 1 < cuts.length; i++) {
      const c0 = cuts[i],
        c1 = cuts[i + 1];
      if (c1 - c0 < 0.05) continue;
      const m = (c0 + c1) / 2,
        type = !inAt(upL, m) ? "top" : !inAt(up1, m) || !inAt(dn1, m) ? "solid" : "sparse";
      const x0 = c0 === a ? a + 3.1 : c0,
        x1 = c1 === b ? b - 3.1 : c1;
      if (x1 - x0 < 0.2) continue;
      hatch(
        x0,
        3.1,
        x1,
        DEPTH - 3.1,
        type === "top" ? 1.4 : type === "solid" ? 1.9 : 5.5,
        k % 2 ? 1 : -1,
        COL[type],
        fill,
      );
    }
  });
  const segs = [...outer, ...inner, ...fill];
  let total = 0;
  for (const sg of segs) {
    sg.len = Math.hypot(sg.x2 - sg.x1, sg.z2 - sg.z1);
    total += sg.len;
  }
  const layer = { ints, segs, total };
  layerCache.set(k, layer);
  return layer;
}
/** Paint a layer's footprint, then its toolpaths up to `frac`; returns where the nozzle is. */
function paintLayer(ctx: CanvasRenderingContext2D, L: Layer, frac: number, base: string): Point | null {
  ctx.clearRect(0, 0, CVW, CVH);
  ctx.fillStyle = base;
  for (const [a, b] of L.ints) ctx.fillRect((a - TX0) * PPM, 0, (b - a) * PPM, CVH);
  let rem = frac >= 1 ? Infinity : frac * L.total,
    last: Point | null = null,
    cc: string | null = null;
  ctx.lineCap = "butt";
  ctx.lineWidth = 0.85 * PPM;
  for (const sg of L.segs) {
    if (rem <= 0) break;
    let x2 = sg.x2,
      z2 = sg.z2;
    if (sg.len > rem) {
      const f = rem / sg.len;
      x2 = sg.x1 + (sg.x2 - sg.x1) * f;
      z2 = sg.z1 + (sg.z2 - sg.z1) * f;
    }
    if (sg.c !== cc) {
      if (cc) ctx.stroke();
      ctx.beginPath();
      ctx.strokeStyle = sg.c;
      cc = sg.c;
    }
    ctx.moveTo((sg.x1 - TX0) * PPM, sg.z1 * PPM);
    ctx.lineTo((x2 - TX0) * PPM, z2 * PPM);
    rem -= sg.len;
    last = [x2, z2];
  }
  if (cc) ctx.stroke();
  return last;
}

/** The fast-print cut face: the footprint and its wall loops, with no infill to strobe between layers. */
function paintWalls(ctx: CanvasRenderingContext2D, ints: Point[], base: string) {
  ctx.clearRect(0, 0, CVW, CVH);
  ctx.fillStyle = base;
  for (const [a, b] of ints) ctx.fillRect((a - TX0) * PPM, 0, (b - a) * PPM, CVH);
  ctx.lineCap = "butt";
  ctx.lineWidth = 0.85 * PPM;
  for (const [a, b] of ints)
    for (const [ins, c] of [
      [0.45, COL.outer],
      [1.35, COL.inner],
    ] as const) {
      if (b - a - 2 * ins < 0.5) continue;
      ctx.strokeStyle = c;
      ctx.strokeRect((a + ins - TX0) * PPM, ins * PPM, (b - a - 2 * ins) * PPM, (DEPTH - 2 * ins) * PPM);
    }
}

/* ---------- the body's shader: shaded solid, line-type preview, and the printing cut face ---------- */
const VERT = `
varying vec3 vP; varying vec3 vNL; varying vec3 vNW;
void main(){ vP=position; vNL=normal; vNW=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const FRAG = `
uniform int uMode; uniform float uH; uniform float uBand; uniform vec3 uCam; uniform vec3 uBase;
uniform vec2 uA0,uB0,uA1,uB1,uA2,uB2,uA3,uB3;
varying vec3 vP; varying vec3 vNL; varying vec3 vNW;
bool inS(vec2 a, vec2 b, float x){ return (x>=a.x&&x<=a.y)||(x>=b.x&&x<=b.y); }
float lightF(vec3 n){ vec3 k=normalize(vec3(-.55,1.,.35)); vec3 f=normalize(vec3(.3,.25,1.)); return .36+.46*max(dot(n,k),0.)+.24*max(dot(n,f),0.); }
float bands(float y){ float lp=y/1.5; float b=.5+.5*cos(6.2831853*lp); float a=1.-smoothstep(.3,.6,fwidth(lp)); return b*a; }
vec3 capColor(vec3 q){
  float x=q.x, z=q.z; float d=0.;
  if(x>=uA0.x&&x<=uA0.y) d=min(min(x-uA0.x,uA0.y-x),min(z,160.-z));
  else if(x>=uB0.x&&x<=uB0.y) d=min(min(x-uB0.x,uB0.y-x),min(z,160.-z));
  float aa=max(fwidth(x),fwidth(z))+1e-4;
  const float wO=.95; const float wI=.95;
  bool topS=!inS(uA1,uB1,x);
  bool skin=!inS(uA2,uB2,x)||!inS(uA3,uB3,x);
  float lay=floor(uH/.2+.5);
  float dir=mod(lay,2.)<.5?(x+z):(x-z);
  if(uMode==2){
    vec3 g=vec3(.80,.80,.84);
    float st=.5+.5*sin(dir*6.2831853/1.2); float fs=1.-smoothstep(.25,.6,fwidth(dir)/1.2);
    vec3 c=g*(.9+.1*st*fs);
    float ring=1.-smoothstep(wO+wI-aa,wO+wI+aa,d);
    return mix(c,vec3(.93,.93,.96),ring);
  }
  vec3 cOuter=vec3(1.,.55,.12), cInner=vec3(1.,.86,.2), cSparse=vec3(.88,.23,.19), cSolid=vec3(.66,.34,.88), cTop=vec3(.93,.27,.22), bg=vec3(.13,.095,.095);
  vec3 c;
  if(topS) c=cTop; else if(skin) c=cSolid; else {
    float k=6.2831853/7.;
    float f=sin(k*x)*cos(k*z)+sin(k*z)*cos(k*uH)+sin(k*uH)*cos(k*x);
    float w=fwidth(f);
    float l=1.-smoothstep(.36-w,.36+w,abs(f));
    c=mix(bg,cSparse,l);
  }
  if(topS||skin){ float st=.5+.5*sin(dir*6.2831853/1.3); float fs=1.-smoothstep(.25,.6,fwidth(dir)/1.3); c*=(.88+.12*st*fs); }
  float iW=1.-smoothstep(wO+wI-aa,wO+wI+aa,d);
  float oW=1.-smoothstep(wO-aa,wO+aa,d);
  c=mix(c,cInner,iW); c=mix(c,cOuter,oW);
  return c;
}
void main(){
  if(uMode>0 && vP.y>uH) discard;
  vec3 col;
  if(uMode==0 || gl_FrontFacing){
    float L=lightF(normalize(vNW));
    if(uMode==1){
      col = vNL.y>.9 ? vec3(.93,.27,.22) : vec3(1.,.56,.13);
      col *= (.7+.45*L); col *= 1.-.16*bands(vP.y);
    } else { col=uBase*L; if(uMode==2) col*=1.-.09*uBand*bands(vP.y); }
    col*=mix(.8,1.,smoothstep(0.,26.,vP.y));
  } else {
    vec3 d3=vP-uCam; float t=(uH-uCam.y)/d3.y; vec3 q=uCam+d3*t; col=capColor(q);
  }
  gl_FragColor=vec4(col,1.);
}`;

/** What the SVG overlay shows over Fusion's viewport. */
type Overlay = {
  /** origin planes and axes */
  pl: number;
  plHot: boolean;
  /** sketch: points placed, a rubber band to the pointer while drawing, closed, filled */
  skN: number;
  end: Point | null;
  rubber: boolean;
  closed: boolean;
  skFill: number;
  skVis: number;
  /** sketch edges lit up for a dimension pick */
  hi: number[];
  dimVis: number;
  arrow: number;
  d: number;
  chVis: number;
};
type CamState = { az: number; el: number; zoom: number; pt: ThreeNS.Vector3; sx: number; sy: number };
type LblMode = "label" | "edit" | "type";
type Lbl = { g: SVGGElement; r: SVGRectElement; sel: SVGRectElement; t: SVGTextElement; caret: SVGLineElement; txt: string; w: number };
/** A path drawn over a dark copy of itself (its halo); `d` goes to both, anything else to the ink. */
type Ink = { setAttribute(k: string, v: string): void };
type Dim = { g: SVGGElement; ext: Ink; line: Ink; heads: Ink; l: Lbl; vis: number; off: number };

export async function playPrintStory(scene: HTMLElement, onPhase: (phase: number) => void, run: Run) {
  const THREE = await import("three");
  if (run.cancelled) throw STOP;

  const K = 0.7; // UI beats below are in "design" ms, scaled by K; pointer moves run at a person's pace
  const $ = <T extends Element = HTMLElement>(s: string) => scene.querySelector(s) as T;
  const $$ = <T extends Element = HTMLElement>(s: string) => [...scene.querySelectorAll(s)] as T[];

  /* ---- one frame loop: every tween and pointer move steps first, then the scene draws, so nothing trails ---- */
  const hooks = new Set<(now: number) => void>();
  const wait = (ms: number) =>
    new Promise<void>((resolve, reject) => setTimeout(() => (run.cancelled ? reject(STOP) : resolve()), ms));
  const tween = (ms: number, fn: (t: number) => void, e: Easing = easeInOut) =>
    new Promise<void>((resolve, reject) => {
      if (run.cancelled) return reject(STOP);
      let t0 = -1;
      const h = (now: number) => {
        if (run.cancelled) {
          hooks.delete(h);
          return reject(STOP);
        }
        if (t0 < 0) t0 = now;
        const p = ms > 0 ? Math.min(1, (now - t0) / ms) : 1;
        fn(e(p));
        if (p >= 1) {
          hooks.delete(h);
          resolve();
        }
      };
      hooks.add(h);
    });
  const W = (ms: number) => wait(ms * K);
  const T = (ms: number, fn: (t: number) => void, e?: Easing) => tween(ms * K, (t) => fn(Math.max(0, t)), e);
  /** Run something alongside the main thread of the story; a cancel is not an error. */
  const fork = (p: Promise<void>) => void p.catch((e: unknown) => e === STOP || Promise.reject(e));
  /** setTimeout that does nothing once the run is cancelled. */
  const later = (fn: () => void, ms: number) =>
    void setTimeout(() => {
      if (!run.cancelled) fn();
    }, ms);

  const rectOf = (el: Element): Box => {
    const r = el.getBoundingClientRect(),
      s = scene.getBoundingClientRect(),
      k = s.width / STAGE_W;
    return { x: (r.left - s.left) / k, y: (r.top - s.top) / k, w: r.width / k, h: r.height / k };
  };
  const pos = (el: Element, fx = 0.5, fy = 0.5): Point => {
    const r = rectOf(el);
    return [r.x + r.w * fx, r.y + r.h * fy];
  };
  /** Somewhere on a control, not its exact centre: where a hand would land. */
  const aim = (el: Element): Point => pos(el, 0.5 + (Math.random() - 0.5) * 0.34, 0.5 + (Math.random() - 0.5) * 0.3);

  /* ---- cursors (Luke gold, Maya green) with name tags that become chat bubbles ---- */
  const topEl = $(".top");
  topEl.replaceChildren(); // a fresh cast, even if an earlier run was cut short
  const setXY = (cur: Cursor, x: number, y: number) => {
    cur.x = x;
    cur.y = y;
    cur.el.style.transform = `translate(${x}px,${y}px)`;
    cur.el.classList.toggle("fx", x > 780);
  };
  const cursor = (who: keyof typeof PEOPLE, x: number, y: number): Cursor => {
    const p = PEOPLE[who],
      el = document.createElement("div");
    el.className = "cur away";
    el.setAttribute("aria-hidden", "true");
    el.style.cssText = `--c:${p.c};--tb:${p.tb};--tt:${p.tt}`;
    el.innerHTML =
      `<svg class="ar" width="24" height="24" viewBox="0 0 24 24"><path d="M3 2.5 21 9.6 13.2 12.4 10 20.6Z" fill="${p.c}" stroke="${p.st}" stroke-width="1.1" stroke-linejoin="round"/></svg>` +
      `<svg class="og" width="26" height="26" viewBox="0 0 26 26"><path d="M20.4 9.2A8.4 8.4 0 0 0 6.2 6.9M5.6 16.8a8.4 8.4 0 0 0 14.2 2.3" fill="none" stroke="${p.c}" stroke-width="2.3" stroke-linecap="round"/><path d="M3.3 4.6 6.9 10l2.4-5.6ZM22.7 21.4 19.1 16l-2.4 5.6Z" fill="${p.c}"/><circle cx="13" cy="13" r="2.4" fill="${p.c}"/></svg>` +
      `<div class="tag"><b>${p.name}</b><span class="msg"><span></span></span></div>`;
    topEl.appendChild(el);
    const cur = { el, x, y, c: p.c };
    setXY(cur, x, y);
    return cur;
  };
  const show = (cur: Cursor, visible = true) => cur.el.classList.toggle("away", !visible);
  /** One reach to `to` at a person's pace (human-motion.ts); `carry` moves anything held with the pointer. */
  const go = (cur: Cursor, to: Point, o: MoveOpts = {}, carry?: (x: number, y: number) => void) => {
    const plan = planMove([cur.x, cur.y], to, o);
    return tween(
      plan.ms,
      (t) => {
        const [x, y] = plan.at(t * plan.ms);
        setXY(cur, x, y);
        carry?.(x, y);
      },
      LIN,
    );
  };
  /** A resting hand: the pointer drifts a pixel or two (design ms). */
  const rest = (cur: Cursor, ms: number, carry?: (x: number, y: number) => void) => {
    const x0 = cur.x,
      y0 = cur.y,
      f = drift(),
      d = ms * K;
    return tween(
      d,
      (t) => {
        const [dx, dy] = f(t * d);
        setXY(cur, x0 + dx, y0 + dy);
        carry?.(x0 + dx, y0 + dy);
      },
      LIN,
    );
  };
  const press = (cur: Cursor, down: boolean) => cur.el.classList.toggle("down", down);
  const ripple = (cur: Cursor) => {
    const r = document.createElement("span");
    r.className = "rip";
    r.style.cssText = `left:${cur.x}px;top:${cur.y}px;--c:${cur.c}`;
    topEl.appendChild(r);
    setTimeout(() => r.remove(), 600);
  };
  /** Settle on the target, press, release. `quick` is a click in a practised run of clicks. */
  const click = async (cur: Cursor, quick = false) => {
    const c = clickTiming();
    await wait(quick ? c.settle * 0.35 : c.settle);
    press(cur, true);
    ripple(cur);
    await wait(quick ? c.hold * 0.85 : c.hold);
    press(cur, false);
    await wait(quick ? c.after * 0.4 : c.after);
  };
  /** Keys at an uneven rhythm; `put` shows what's been typed so far. */
  const typeKeys = async (text: string, put: (s: string) => void) => {
    for (let i = 0; i < text.length; i++) {
      await wait(keyGap(i));
      put(text.slice(0, i + 1));
    }
  };
  /** Swap what the bubble holds, easing its width so it grows (or shrinks) to fit. */
  const fillTag = async (cur: Cursor, html: string) => {
    const tag = cur.el.querySelector<HTMLElement>(".tag")!,
      line = cur.el.querySelector(".msg span")!;
    const w0 = tag.offsetWidth;
    line.innerHTML = html;
    const w1 = tag.offsetWidth;
    if (w0 === w1) return;
    tag.style.width = `${w0}px`;
    void tag.offsetWidth;
    tag.style.transition = "width .28s cubic-bezier(.2,.9,.3,1)";
    tag.style.width = `${w1}px`;
    await wait(300);
    tag.style.width = tag.style.transition = "";
  };
  /** Typing dots first, then the message, the way a chat shows someone writing. */
  const say = async (cur: Cursor, text: string) => {
    const talking = cur.el.classList.contains("talk");
    if (!talking) cur.el.querySelector(".msg span")!.innerHTML = "";
    cur.el.classList.add("talk");
    await fillTag(cur, `<span class="dots"><i></i><i></i><i></i></span>`);
    await wait(talking ? 800 : 1000);
    await fillTag(cur, text.replace(/&/g, "&amp;").replace(/</g, "&lt;"));
  };
  const hush = (cur: Cursor) => cur.el.classList.remove("talk");

  /* ---- scene elements ---- */
  const cv = $<HTMLCanvasElement>("canvas.gl"),
    ov = $<SVGSVGElement>("svg.ov"),
    paperEl = $<HTMLImageElement>(".paper"),
    fu = $("#fu"),
    bm = $("#bm"),
    tipEl = $(".tip");
  const disposables: Disposable[] = [];
  const own = <T extends Disposable>(o: T): T => (disposables.push(o), o);
  let renderer: ThreeNS.WebGLRenderer | null = null;
  let raf = 0,
    alive = true;

  try {
    /* ================= three.js ================= */
    renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(STAGE_W, STAGE_H, false);
    const glScene = new THREE.Scene();
    const camF = new THREE.OrthographicCamera(-500, 500, 344, -344, -3000, 3000);
    glScene.add(new THREE.AmbientLight(0xffffff, 2.0));
    const keyL = new THREE.DirectionalLight(0xffffff, 1.7);
    keyL.position.set(-0.6, 1, 0.3);
    glScene.add(keyL);

    const shape = new THREE.Shape(PROFILE.map(([x, y]) => new THREE.Vector2(x, y)));
    const geoA = own(new THREE.ExtrudeGeometry(shape, { depth: DEPTH, bevelEnabled: false, curveSegments: 1 }));
    const geoC = own(
      new THREE.ExtrudeGeometry(shape, {
        depth: DEPTH - 2,
        bevelEnabled: true,
        bevelThickness: 1,
        bevelSize: 1,
        bevelOffset: -1,
        bevelSegments: 1,
        steps: 1,
        curveSegments: 1,
      }),
    );
    geoC.translate(0, 0, 1);
    const V2 = (a: number, b: number) => new THREE.Vector2(a, b),
      NONE: Point = [1e4, -1e4];
    const U = {
      uMode: { value: 0 },
      uH: { value: 1e3 },
      uBand: { value: 1 },
      uCam: { value: new THREE.Vector3() },
      uBase: { value: new THREE.Vector3(0.69, 0.69, 0.73) },
      uA0: { value: V2(...NONE) },
      uB0: { value: V2(...NONE) },
      uA1: { value: V2(...NONE) },
      uB1: { value: V2(...NONE) },
      uA2: { value: V2(...NONE) },
      uB2: { value: V2(...NONE) },
      uA3: { value: V2(...NONE) },
      uB3: { value: V2(...NONE) },
    };
    const mat = own(
      new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide }),
    );
    const edgeMat = own(new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.28 }));
    const part = new THREE.Group(),
      body = new THREE.Group(),
      wob = new THREE.Group();
    const meshA = new THREE.Mesh(geoA, mat),
      meshC = new THREE.Mesh(geoC, mat);
    const edgeA = new THREE.LineSegments(own(new THREE.EdgesGeometry(geoA, 20)), edgeMat),
      edgeC = new THREE.LineSegments(own(new THREE.EdgesGeometry(geoC, 20)), edgeMat);
    meshC.visible = edgeC.visible = false;
    body.add(meshA, meshC, edgeA, edgeC);
    body.scale.z = 0.001;
    body.visible = false;
    part.add(body);
    wob.add(part);
    glScene.add(wob);

    // the nozzle alone (print phase): brass tip, hex, and a stub of thread; its tip sits at the group origin
    const hot = new THREE.Group();
    hot.visible = false;
    {
      const brass = own(new THREE.MeshLambertMaterial({ color: 0xd9b25a }));
      const tip = new THREE.Mesh(own(new THREE.CylinderGeometry(2.4, 0.45, 4.5, 20)), brass);
      tip.position.y = 2.25;
      const hex = new THREE.Mesh(own(new THREE.CylinderGeometry(4.2, 4.2, 3.6, 6)), brass);
      hex.position.y = 6.3;
      const thread = new THREE.Mesh(own(new THREE.CylinderGeometry(2.9, 2.9, 7, 20)), brass);
      thread.position.y = 11.6;
      hot.add(tip, hex, thread);
      hot.scale.setScalar(1.5);
    }
    part.add(hot);

    // every texture, uploaded once before the story starts (see the warm-up)
    const texs: ThreeNS.Texture[] = [];
    // cut face: the current layer, painted toolpath by toolpath (print phase)
    const cutCv = document.createElement("canvas");
    cutCv.width = CVW;
    cutCv.height = CVH;
    const cutCtx = cutCv.getContext("2d")!,
      cutTex = own(new THREE.CanvasTexture(cutCv));
    cutTex.colorSpace = THREE.SRGBColorSpace;
    cutTex.anisotropy = 8;
    texs.push(cutTex);
    const cutGeo = own(new THREE.PlaneGeometry(TW, DEPTH));
    cutGeo.rotateX(-Math.PI / 2);
    const cut = new THREE.Mesh(
      cutGeo,
      own(new THREE.MeshBasicMaterial({ map: cutTex, transparent: true, toneMapped: false })),
    );
    cut.position.set(TX0 + TW / 2, 0, DEPTH / 2);
    cut.visible = false;
    part.add(cut);

    // the menu: printed front, plain back (the same deckled outline, mirrored to match)
    const cardBack = own(new THREE.MeshLambertMaterial({ color: 0xffffff, alphaTest: 0.5, visible: false }));
    let menuDone = () => {};
    const menuReady = new Promise<void>((r) => (menuDone = r));
    const menuTex = own(
      new THREE.TextureLoader().load(
        MENU_URL,
        (t) => {
          if (!alive) return;
          const img = t.image as HTMLImageElement,
            c = document.createElement("canvas");
          c.width = img.width;
          c.height = img.height;
          const g = c.getContext("2d")!;
          g.translate(c.width, 0);
          g.scale(-1, 1);
          g.drawImage(img, 0, 0);
          g.setTransform(1, 0, 0, 1, 0, 0);
          g.globalCompositeOperation = "source-in";
          g.fillStyle = "#1b3528";
          g.fillRect(0, 0, c.width, c.height);
          const bt = own(new THREE.CanvasTexture(c));
          bt.colorSpace = THREE.SRGBColorSpace;
          texs.push(bt);
          cardBack.map = bt;
          cardBack.visible = true;
          cardBack.needsUpdate = true;
          menuDone();
        },
        undefined,
        () => menuDone(),
      ),
    );
    menuTex.colorSpace = THREE.SRGBColorSpace;
    menuTex.anisotropy = 8;
    texs.push(menuTex);
    const cardFront = own(new THREE.MeshLambertMaterial({ map: menuTex, alphaTest: 0.5 }));
    // pivot: the card's front bottom edge, against the ledge; it leans by rotating about z
    const card = new THREE.Group();
    {
      const cardG = own(new THREE.PlaneGeometry(CARD_W, CARD_H));
      const front = new THREE.Mesh(cardG, cardFront);
      front.rotation.y = -Math.PI / 2;
      front.position.set(0, CARD_H / 2, 0);
      const back = new THREE.Mesh(cardG, cardBack);
      back.rotation.y = Math.PI / 2;
      back.position.set(CARD_T, CARD_H / 2, 0);
      card.add(front, back);
    }
    card.visible = false;
    part.add(card);
    const CARD_REST = new THREE.Vector3(POST_W, BASE_H, DEPTH / 2);

    // Bambu plate
    const plateG = new THREE.Group();
    plateG.visible = false;
    glScene.add(plateG);
    const plateMats: ThreeNS.Material[] = [];
    {
      const c = document.createElement("canvas");
      c.width = c.height = 1024;
      const g = c.getContext("2d")!,
        s = 1024 / 180;
      g.fillStyle = "#323235";
      g.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i <= 18; i++) {
        g.strokeStyle = i % 5 === 0 ? "#4b4b50" : "#424246";
        g.lineWidth = i % 5 === 0 ? 2.4 : 1.6;
        g.beginPath();
        g.moveTo(i * 10 * s, 0);
        g.lineTo(i * 10 * s, 1024);
        g.moveTo(0, i * 10 * s);
        g.lineTo(1024, i * 10 * s);
        g.stroke();
      }
      g.strokeStyle = "#55555b";
      g.lineWidth = 5;
      g.strokeRect(3, 3, 1018, 1018);
      g.save();
      g.translate(64, 250);
      g.rotate(Math.PI / 2);
      g.fillStyle = "#66666c";
      g.font = `600 38px ${getComputedStyle(scene).fontFamily || "sans-serif"}`;
      g.fillText("Bambu Textured PEI Plate", 0, 0);
      g.restore();
      const tex = own(new THREE.CanvasTexture(c));
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      texs.push(tex);
      const top = own(new THREE.MeshBasicMaterial({ map: tex, transparent: true })),
        side = own(new THREE.MeshBasicMaterial({ color: 0x1d1d1f, transparent: true }));
      plateMats.push(top, side);
      const pl = new THREE.Mesh(own(new THREE.PlaneGeometry(180, 180)), top);
      pl.rotation.x = -Math.PI / 2;
      pl.position.y = -0.05;
      plateG.add(pl);
      const bx = new THREE.Mesh(own(new THREE.BoxGeometry(180, 4, 180)), side);
      bx.position.y = -2.1;
      plateG.add(bx);
      const ax = (col: number, dir: ThreeNS.Vector3, rot: P3 | null) => {
        const mm = own(new THREE.MeshBasicMaterial({ color: col, transparent: true }));
        plateMats.push(mm);
        const cy = new THREE.Mesh(own(new THREE.CylinderGeometry(0.9, 0.9, 26, 8)), mm);
        cy.position.set(-90, 0.5, 90).addScaledVector(dir, 13);
        if (rot) cy.rotation.set(...rot);
        plateG.add(cy);
      };
      ax(0xe5483b, new THREE.Vector3(1, 0, 0), [0, 0, Math.PI / 2]);
      ax(0x3fcf6a, new THREE.Vector3(0, 0, -1), [Math.PI / 2, 0, 0]);
      ax(0x3d7bff, new THREE.Vector3(0, 1, 0), null);
    }
    // a soft contact shadow, the stand's footprint (x across, z along), for once it's off the plate
    const shadowMat = own(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    {
      const c = document.createElement("canvas");
      c.width = c.height = 512;
      const g = c.getContext("2d")!,
        s = 512 / 300;
      g.filter = "blur(16px)";
      g.fillStyle = "rgba(0,0,0,.6)";
      g.fillRect((150 - XC - 8) * s, (150 - 92 + 6) * s, (XMAX + 8) * s, 184 * s);
      g.filter = "blur(4px)";
      g.fillStyle = "rgba(0,0,0,.5)";
      g.fillRect((150 - XC + 2) * s, (150 - 82) * s, (XMAX - 4) * s, 164 * s);
      const tex = own(new THREE.CanvasTexture(c));
      tex.colorSpace = THREE.SRGBColorSpace;
      texs.push(tex);
      shadowMat.map = tex;
      shadowMat.needsUpdate = true;
    }
    const shadow = new THREE.Mesh(own(new THREE.PlaneGeometry(300, 300)), shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.05;
    glScene.add(shadow);

    /* ================= cameras & projection ================= */
    const _v = new THREE.Vector3();
    const proj = (x: number, y: number, z: number): Point => {
      _v.set(x, y, z).project(camF);
      return [(_v.x + 1) * 500, (1 - _v.y) * 344];
    };
    function camTo(az: number, el: number, zoom: number, cx: number, cy: number, tgt: ThreeNS.Vector3) {
      az *= D2R;
      el *= D2R;
      const mx = (500 - cx) / zoom,
        my = (cy - 344) / zoom;
      camF.left = mx - 500;
      camF.right = mx + 500;
      camF.top = my + 344;
      camF.bottom = my - 344;
      camF.zoom = zoom;
      camF.position.set(
        tgt.x - 900 * Math.sin(az) * Math.cos(el),
        tgt.y + 900 * Math.sin(el),
        tgt.z + 900 * Math.cos(az) * Math.cos(el),
      );
      camF.up.set(0, 1, 0);
      camF.lookAt(tgt);
      camF.updateProjectionMatrix();
      camF.updateMatrixWorld();
    }
    // Fusion: a view (angles, zoom) that keeps point `pt` at screen (sx, sy)
    const S: CamState & { mode: "F" | "B" } = {
      mode: "F",
      az: 0,
      el: 0,
      zoom: PAPER_Z,
      pt: new THREE.Vector3(),
      sx: 0,
      sy: 0,
    };
    // Bambu shares the same orthographic camera, so the hand-off never changes projection;
    // B.dist reads as a zoom (the scale a 30-degree lens would give at that distance)
    const B = { az: 42, el: 34, dist: 540, sx: 522, sy: 396, tx: 0, ty: 22, tz: 0, fov: 30 };
    const BT = new THREE.Vector3();
    const zoomOf = (dist: number) => 344 / (dist * Math.tan((B.fov / 2) * D2R));
    const distOf = (zoom: number) => 344 / (zoom * Math.tan((B.fov / 2) * D2R));
    const ORIGIN = new THREE.Vector3();
    function applyCam() {
      if (S.mode === "F") {
        camTo(S.az, S.el, S.zoom, 500, 344, ORIGIN);
        const p = proj(S.pt.x, S.pt.y, S.pt.z);
        camTo(S.az, S.el, S.zoom, 500 + S.sx - p[0], 344 + S.sy - p[1], ORIGIN);
      } else camTo(B.az, B.el, zoomOf(B.dist), B.sx, B.sy, BT.set(B.tx, B.ty, B.tz));
    }
    /** The zoom at which some world points fill a w x h box, seen from (az, el). */
    const fitZoom = (az: number, el: number, pts: ThreeNS.Vector3[], w: number, h: number) => {
      camTo(az, el, 1, 500, 344, ORIGIN);
      let a = 1e9,
        b = -1e9,
        c = 1e9,
        d = -1e9;
      for (const q of pts) {
        const p = proj(q.x, q.y, q.z);
        a = Math.min(a, p[0]);
        b = Math.max(b, p[0]);
        c = Math.min(c, p[1]);
        d = Math.max(d, p[1]);
      }
      return Math.min(w / (b - a), h / (d - c));
    };
    const corners = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => {
      const out: ThreeNS.Vector3[] = [];
      for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) out.push(new THREE.Vector3(x, y, z));
      return out;
    };
    const ISO_PT = new THREE.Vector3(XC, TOPY / 2, DEPTH / 2);
    const ISO = { az: 45, el: 30, zoom: fitZoom(45, 30, corners(0, XMAX, 0, TOPY, 0, DEPTH), 560, 440) };
    // the front view lines up with the paper: model mm at the paper's own scale, the origin on the drawing's corner
    const ST_FACE = (): CamState => ({
      az: 0,
      el: 0,
      zoom: PAPER_Z,
      pt: new THREE.Vector3(),
      sx: DROP[0] + PAPER_O[0],
      sy: DROP[1] + PAPER_O[1],
    });
    const ST_ISO = (): CamState => ({ az: 45, el: 30, zoom: ISO.zoom, pt: ISO_PT.clone(), sx: 598, sy: 376 });
    const snap = (): CamState => ({ az: S.az, el: S.el, zoom: S.zoom, pt: S.pt.clone(), sx: S.sx, sy: S.sy });
    const setCam = (c: CamState) => Object.assign(S, { ...c, pt: c.pt.clone() });
    /** Model mm under a screen point, in the front view. */
    const unF = (x: number, y: number): Point => {
      const o = proj(0, 0, 0);
      return [(x - o[0]) / S.zoom, (o[1] - y) / S.zoom];
    };

    /* ================= state ================= */
    // the paper: top-left on the stage, opacity, and how far it's lifted (1 outside, 1.3 held, 0 landed)
    const P = { x: OUTSIDE[0], y: OUTSIDE[1], op: 1, sh: 1 };
    // the sketch as drawn so far: the paper's proportions until the dimensions change it
    let SK = profile(DRAWN.H, DRAWN.aF, DRAWN.aB);
    const O: Overlay = {
      pl: 0,
      plHot: false,
      skN: 0,
      end: null,
      rubber: false,
      closed: false,
      skFill: 0,
      skVis: 1,
      hi: [],
      dimVis: 1,
      arrow: 0,
      d: 0,
      chVis: 0,
    };

    /* ----- overlay (svg) elements ----- */
    const gv = mkA("g", { "clip-path": "url(#psvp)" }, ov);
    const PS = 52;
    const PL: P3[][] = [
      [
        [-PS, -PS, 0],
        [PS, -PS, 0],
        [PS, PS, 0],
        [-PS, PS, 0],
      ],
      [
        [-PS, 0, -PS],
        [PS, 0, -PS],
        [PS, 0, PS],
        [-PS, 0, PS],
      ],
      [
        [0, -PS, -PS],
        [0, PS, -PS],
        [0, PS, PS],
        [0, -PS, PS],
      ],
    ];
    const gPl = mkA("g", { opacity: 0 }, gv);
    const plP = PL.map(() => mkA("polygon", { "stroke-width": 1.5, "stroke-linejoin": "round" }, gPl));
    const axL: [SVGLineElement, P3][] = (
      [
        ["#ff5a5a", [90, 0, 0]],
        ["#46d27f", [0, 90, 0]],
        ["#5ab0ff", [0, 0, 90]],
      ] as [string, P3][]
    ).map(([c, e]) => [mkA("line", { stroke: c, "stroke-width": 2 }, gPl), e]);
    const skFill = mkA("path", { fill: "rgba(82,168,255,.2)", opacity: 0 }, gv);
    const hiLine = mkA(
      "path",
      { fill: "none", stroke: "#e2f0ff", "stroke-width": 4.2, "stroke-linecap": "round", opacity: 0.9 },
      gv,
    );
    const skLine = mkA(
      "path",
      { fill: "none", stroke: "#52a8ff", "stroke-width": 2, "stroke-linejoin": "round", "stroke-linecap": "round" },
      gv,
    );
    const skPts = PROFILE.map(() =>
      mkA("rect", { width: 5, height: 5, fill: "#d7eaff", stroke: "#2a6fd6", "stroke-width": 1, opacity: 0 }, gv),
    );
    const f1 = (n: number) => n.toFixed(1),
      pstr = (a: Point[]) => a.map((p) => f1(p[0]) + "," + f1(p[1])).join(" "),
      poly = (a: Point[]) => (a.length > 1 ? "M" + pstr(a).replace(/ /g, " L") : "");

    // value labels: a dark tag, an input with the value selected, or an input being typed in
    const mkLbl = (parent: Element): Lbl => {
      const g = mkA("g", {}, parent);
      const r = mkA("rect", { rx: 3, height: 22 }, g);
      const sel = mkA("rect", { height: 16, fill: "#2f7be0" }, g);
      const t = mkA("text", { "font-size": 13.5 }, g);
      const caret = mkA("line", { stroke: "#1d2230", "stroke-width": 1.3, class: "caret" }, g);
      return { g, r, sel, t, caret, txt: "", w: 0 };
    };
    const setLbl = (l: Lbl, txt: string, mode: LblMode) => {
      if (txt !== l.txt) {
        l.t.textContent = l.txt = txt;
        l.w = l.t.getComputedTextLength() || txt.length * 7.6;
      }
      const box = mode !== "label";
      l.r.setAttribute("fill", box ? "#ffffff" : "rgba(30,34,44,.9)");
      l.r.setAttribute("stroke", box ? "#2f7be0" : "#5b6782");
      l.r.setAttribute("stroke-width", box ? "1.4" : "1");
      l.t.setAttribute("fill", mode === "type" ? "#141820" : "#ffffff");
      l.sel.setAttribute("opacity", mode === "edit" ? "1" : "0");
      l.caret.setAttribute("opacity", mode === "type" ? "1" : "0");
    };
    const placeLbl = (l: Lbl, cx: number, cy: number) => {
      const w = l.w + 16,
        x0 = cx - w / 2;
      l.r.setAttribute("x", f1(x0));
      l.r.setAttribute("y", f1(cy - 11));
      l.r.setAttribute("width", f1(w));
      l.sel.setAttribute("x", f1(x0 + 6));
      l.sel.setAttribute("y", f1(cy - 8));
      l.sel.setAttribute("width", f1(l.w + 4));
      l.t.setAttribute("x", f1(x0 + 8));
      l.t.setAttribute("y", f1(cy + 4.8));
      const cx1 = f1(x0 + 9 + l.w);
      l.caret.setAttribute("x1", cx1);
      l.caret.setAttribute("x2", cx1);
      l.caret.setAttribute("y1", f1(cy - 7));
      l.caret.setAttribute("y2", f1(cy + 7));
    };
    const lenL = mkLbl(gv);
    lenL.g.setAttribute("opacity", "0");
    setLbl(lenL, "0.00 mm", "label");

    // dimensions: light ink on a dark halo, readable on the paper and on the dark viewport alike.
    // The halo is a second path, not a CSS drop-shadow: a filter is a first-time GPU pipeline mid-story.
    const DS = { stroke: "#cfe6ff", "stroke-width": 1.1, fill: "none" },
      HS = { stroke: "#0a0e16", "stroke-opacity": 0.8, "stroke-width": 3.2, "stroke-linejoin": "round", fill: "none" };
    const mkDim = (): Dim => {
      const g = mkA("g", { opacity: 0 }, gv);
      const halos = [HS, HS, { ...HS, "stroke-width": 2.2, fill: "#0a0e16", "fill-opacity": 0.8 }].map((a) => mkA("path", a, g));
      const inks = [{ ...DS, opacity: 0.8 }, DS, { fill: "#cfe6ff" }].map((a) => mkA("path", a, g));
      const ink = (i: number): Ink => ({
        setAttribute: (k, v) => {
          inks[i].setAttribute(k, v);
          if (k === "d" || k === "stroke-dasharray") halos[i].setAttribute(k, v);
        },
      });
      return { g, ext: ink(0), line: ink(1), heads: ink(2), l: mkLbl(g), vis: 0, off: 0 };
    };
    const DW = mkDim(), // the base, 62
      DH = mkDim(), // the height, 74.64 on paper -> 118
      DA = mkDim(); // the lean, 13.9 on paper -> 15
    DA.ext.setAttribute("stroke-dasharray", "4 4");
    DW.off = -13;
    DH.off = 84;
    DA.off = 46;
    const head = (tip: Point, from: Point, s = 7.5) => {
      const dx = tip[0] - from[0],
        dy = tip[1] - from[1],
        L = Math.hypot(dx, dy) || 1,
        ux = dx / L,
        uy = dy / L,
        w = s * 0.4;
      return `M${f1(tip[0])} ${f1(tip[1])}L${f1(tip[0] - ux * s - uy * w)} ${f1(tip[1] - uy * s + ux * w)}L${f1(tip[0] - ux * s + uy * w)} ${f1(tip[1] - uy * s - ux * w)}Z`;
    };

    const arrG = mkA("g", { opacity: 0 }, gv);
    const arrShaft = mkA("line", { stroke: "#4da3ff", "stroke-width": 3 }, arrG),
      arrHead = mkA("polygon", { fill: "#4da3ff", stroke: "#e8f2ff", "stroke-width": 1.2 }, arrG),
      arrL = mkLbl(arrG);
    setLbl(arrL, "0 mm", "label");
    const chLine = mkA(
      "path",
      {
        fill: "none",
        stroke: "#4da3ff",
        "stroke-width": 3,
        "stroke-linejoin": "round",
        "stroke-linecap": "round",
        opacity: 0,
      },
      gv,
    );
    // where the extrude arrow sits on the profile (inside the plate), and the face the chamfer picks
    const ARROW_AT: P3 = [44, 60, 0];

    function drawOverlay() {
      if (S.mode !== "F") {
        ov.style.display = "none";
        return;
      }
      ov.style.display = "";
      // origin planes and axes
      gPl.setAttribute("opacity", String(O.pl));
      if (O.pl > 0) {
        PL.forEach((c, i) => {
          const e = plP[i],
            isHot = O.plHot && i === 0;
          e.setAttribute("points", pstr(c.map((q) => proj(...q))));
          e.setAttribute("fill", isHot ? "rgba(140,196,255,.3)" : "rgba(112,176,255,.1)");
          e.setAttribute("stroke", isHot ? "#ffffff" : "#8fc3ff");
        });
        const o = proj(0, 0, 0);
        axL.forEach(([l, e]) => {
          const p = proj(...e);
          l.setAttribute("x1", f1(o[0]));
          l.setAttribute("y1", f1(o[1]));
          l.setAttribute("x2", f1(p[0]));
          l.setAttribute("y2", f1(p[1]));
        });
      }
      // the sketch, with a rubber band to the pointer while a line is being drawn
      const sv = O.skVis,
        pts = SK.map(([x, y]) => proj(x, y, 0));
      if (O.skN > 0 && sv > 0) {
        const line = pts.slice(0, O.skN);
        if (O.closed) line.push(pts[0]);
        else if (O.rubber && O.end) line.push(O.end);
        skLine.setAttribute("d", poly(line));
      } else skLine.setAttribute("d", "");
      skLine.setAttribute("opacity", String(sv));
      skFill.setAttribute("d", O.skFill > 0 ? poly(pts) + "Z" : "");
      skFill.setAttribute("opacity", String(O.skFill * sv));
      skPts.forEach((r, i) => {
        const p = pts[i];
        r.setAttribute("x", f1(p[0] - 2.5));
        r.setAttribute("y", f1(p[1] - 2.5));
        r.setAttribute("opacity", String(i < O.skN ? sv : 0));
      });
      hiLine.setAttribute("d", O.hi.map((i) => poly([pts[i], pts[(i + 1) % NV]])).join(""));
      // the live length of the line being drawn
      let lenOn = 0;
      if (O.rubber && O.end && O.skN > 0) {
        const a = pts[O.skN - 1],
          dx = O.end[0] - a[0],
          dy = O.end[1] - a[1],
          L = Math.hypot(dx, dy);
        if (L > 40) {
          let nx = -dy / L,
            ny = dx / L;
          if (ny > 0 || (Math.abs(ny) < 0.2 && nx > 0)) {
            nx = -nx;
            ny = -ny;
          }
          setLbl(lenL, (L / S.zoom).toFixed(2) + " mm", "label");
          placeLbl(lenL, a[0] + dx / 2 + nx * 17, a[1] + dy / 2 + ny * 17);
          lenOn = 1;
        }
      }
      lenL.g.setAttribute("opacity", String(lenOn));
      // dimensions (front view only)
      const dv = O.dimVis;
      if (DW.vis > 0) {
        const y = DW.off,
          a0 = proj(0, 0, 0),
          b0 = proj(FOOT, 0, 0),
          a = proj(0, y, 0),
          b = proj(FOOT, y, 0);
        DW.ext.setAttribute("d", `M${f1(a0[0])} ${f1(a0[1] + 4)}V${f1(a[1] + 6)}M${f1(b0[0])} ${f1(b0[1] + 4)}V${f1(b[1] + 6)}`);
        DW.line.setAttribute("d", poly([a, b]));
        DW.heads.setAttribute("d", head(a, b) + head(b, a));
        placeLbl(DW.l, (a[0] + b[0]) / 2, a[1]);
      }
      if (DH.vis > 0) {
        const x = DH.off,
          H = SK[4][1],
          a0 = proj(FOOT, 0, 0),
          t0 = proj(SK[4][0], H, 0),
          a = proj(x, 0, 0),
          t = proj(x, H, 0);
        DH.ext.setAttribute("d", `M${f1(a0[0] + 4)} ${f1(a0[1])}H${f1(a[0] + 6)}M${f1(t0[0] + 4)} ${f1(t0[1])}H${f1(t[0] + 6)}`);
        DH.line.setAttribute("d", poly([a, t]));
        DH.heads.setAttribute("d", head(a, t) + head(t, a));
        placeLbl(DH.l, a[0], (a[1] + t[1]) / 2);
      }
      if (DA.vis > 0) {
        const c = proj(PLATE_B, BASE_H, 0),
          R = DA.off * S.zoom,
          A = Math.atan2(SK[4][0] - PLATE_B, SK[4][1] - BASE_H),
          at = (th: number, r = R): Point => [c[0] + r * Math.sin(th), c[1] - r * Math.cos(th)];
        DA.ext.setAttribute("d", `M${f1(c[0])} ${f1(c[1])}V${f1(c[1] - R - 12)}`);
        const arc: Point[] = [];
        for (let i = 0; i <= 12; i++) arc.push(at((A * i) / 12));
        DA.line.setAttribute("d", poly(arc));
        DA.heads.setAttribute("d", head(arc[0], arc[2]) + head(arc[12], arc[10]));
        const lp = at(A / 2, R + 20);
        placeLbl(DA.l, lp[0] + DA.l.w / 2 + 2, lp[1] - 4);
      }
      for (const d of [DW, DH, DA]) d.g.setAttribute("opacity", String(d.vis * dv));
      // extrude arrow
      if (O.arrow > 0) {
        const b = proj(...ARROW_AT),
          z = proj(ARROW_AT[0], ARROW_AT[1], ARROW_AT[2] + 1),
          vx = z[0] - b[0],
          vy = z[1] - b[1],
          L = Math.hypot(vx, vy),
          ux = vx / L,
          uy = vy / L;
        const tx = b[0] + vx * O.d + ux * 28,
          ty = b[1] + vy * O.d + uy * 28,
          nx = -uy,
          ny = ux;
        arrShaft.setAttribute("x1", f1(b[0]));
        arrShaft.setAttribute("y1", f1(b[1]));
        arrShaft.setAttribute("x2", f1(tx - ux * 14));
        arrShaft.setAttribute("y2", f1(ty - uy * 14));
        arrHead.setAttribute(
          "points",
          pstr([
            [tx, ty],
            [tx - ux * 17 + nx * 8, ty - uy * 17 + ny * 8],
            [tx - ux * 17 - nx * 8, ty - uy * 17 - ny * 8],
          ]),
        );
        setLbl(arrL, Math.round(O.d) + " mm", "label");
        placeLbl(arrL, tx + 16 + arrL.w / 2, ty + 14);
      }
      arrG.setAttribute("opacity", String(O.arrow));
      // the chamfered face's edges, lit
      if (O.chVis > 0) chLine.setAttribute("d", poly(PROFILE.map(([x, y]) => proj(x, y, DEPTH))) + "Z");
      chLine.setAttribute("opacity", String(O.chVis));
    }

    /* ----- paper: moved, never scaled; a shadow while it's outside or held ----- */
    let paperKey = "";
    function drawPaper() {
      const key = `${f1(P.x)},${f1(P.y)},${P.op.toFixed(3)},${P.sh.toFixed(3)}`;
      if (key === paperKey) return;
      paperKey = key;
      paperEl.style.transform = `translate(${P.x.toFixed(2)}px,${P.y.toFixed(2)}px)`;
      paperEl.style.opacity = String(P.op);
      // only the offset and the darkness move: a new blur radius is a new GPU pipeline, compiled mid-move
      const s = P.sh;
      paperEl.style.filter =
        s > 0.003
          ? `drop-shadow(${(-7 * s).toFixed(1)}px ${(3 + 14 * s).toFixed(1)}px 24px rgba(0,0,0,${(0.62 * Math.min(1, s)).toFixed(3)}))`
          : "none";
    }

    /* ----- viewcubes ----- */
    const cubeF = fu.querySelector<HTMLElement>(".cube")!,
      cubeB = bm.querySelector<HTMLElement>(".cube")!;
    const cubeTf = (az: number, el: number) => `rotateX(${-el}deg) rotateY(${az}deg)`;

    /* ----- bambu helpers ----- */
    const setH = (H: number) => {
      U.uH.value = H;
      const set = (a: { value: ThreeNS.Vector2 }, b: { value: ThreeNS.Vector2 }, h: number) => {
        const iv = intervalsAt(h);
        a.value.set(...(iv[0] || NONE));
        b.value.set(...(iv[1] || NONE));
      };
      set(U.uA0, U.uB0, H - 0.1);
      set(U.uA1, U.uB1, H + 0.15);
      set(U.uA2, U.uB2, H + 0.9);
      set(U.uA3, U.uB3, H - 1.1);
    };
    const slHd = $("#bHd"),
      slLb = $("#bLb"),
      slEl = $("#bSl");
    const slideTo = (H: number) => {
      const L = Math.max(1, Math.min(590, Math.round(H / 0.2))),
        y = 8 + (1 - (L - 1) / 589) * 314;
      slHd.style.top = y + "px";
      slLb.style.top = y + "px";
      slLb.firstChild!.textContent = String(L);
      slLb.lastChild!.textContent = (L * 0.2).toFixed(2);
    };

    const worldCam = new THREE.Vector3();
    function render() {
      applyCam();
      drawPaper();
      drawOverlay();
      cubeF.style.transform = cubeTf(S.az, S.el);
      cubeB.style.transform = cubeTf(B.az, B.el);
      glScene.updateMatrixWorld(true);
      U.uCam.value.copy(part.worldToLocal(worldCam.copy(camF.position)));
      renderer!.render(glScene, camF);
    }
    const loop = (now: number) => {
      for (const h of [...hooks]) h(now);
      if (!alive || run.cancelled) return;
      render();
      raf = requestAnimationFrame(loop);
    };

    /* ================= small UI helpers ================= */
    const tip = (el: Element, text: string) => {
      const r = rectOf(el);
      tipEl.textContent = text;
      tipEl.style.left = Math.max(60, Math.min(940, r.x + r.w / 2)) + "px";
      tipEl.style.top = r.y + r.h + 8 + "px";
      tipEl.classList.add("on");
    };
    const untip = () => tipEl.classList.remove("on");
    const flash = (el: Element) => {
      el.classList.add("hl");
      later(() => el.classList.remove("hl"), 900);
    };
    const showRow = (id: string) => {
      const e = $(id);
      e.classList.remove("h");
      flash(e);
    };
    /** Reach for a control, its tooltip shows, click it. */
    const hit = async (cur: Cursor, el: Element, text: string, hold = 420) => {
      await go(cur, aim(el));
      el.classList.add("hot");
      if (text) tip(el, text);
      await click(cur);
      await W(hold);
      el.classList.remove("hot");
      untip();
    };

    /* ----- warm-up: every program built and every texture uploaded before the first frame, so nothing stalls mid-story ----- */
    paperEl.src = PAPER_URL;
    drawPaper(); // the sketch is on the desk from the first moment, not once the warm-up is done
    await Promise.race([Promise.all([menuReady, paperEl.decode().catch(() => {})]), wait(3000)]);
    if (run.cancelled) throw STOP;
    setCam(ST_FACE());
    {
      const objs = [body, meshC, edgeC, hot, cut, card, plateG],
        vis = objs.map((o) => o.visible),
        sz = body.scale.z,
        culled: ThreeNS.Object3D[] = [];
      objs.forEach((o) => (o.visible = true));
      body.scale.z = 1;
      glScene.traverse((o) => {
        if (o.frustumCulled) culled.push(o);
        o.frustumCulled = false;
      });
      // shaders compile off the main thread where the browser allows it, so the page still scrolls meanwhile;
      // textures upload one per frame for the same reason
      await renderer.compileAsync(glScene, camF);
      for (const t of texs) {
        await wait(0);
        renderer.initTexture(t);
      }
      // a real draw (the GPU driver builds its shader variants at the first draw), scissored to one pixel
      renderer.setScissorTest(true);
      renderer.setScissor(0, 0, 1, 1);
      renderer.render(glScene, camF);
      renderer.setScissorTest(false);
      renderer.clear();
      culled.forEach((o) => (o.frustumCulled = true));
      objs.forEach((o, i) => (o.visible = vis[i]));
      body.scale.z = sz;
    }

    /* ================= the story ================= */
    cv.classList.add("cF");
    onPhase(0);
    const cur = cursor("luke", 978, 618);
    raf = requestAnimationFrame(loop);

    await W(650);
    show(cur, true);
    /* ---- 1. the sketch is outside Fusion: pick it up and drop it into the viewport, at its own size ---- */
    {
      const grab: Point = [OUTSIDE[0] + 84 + Math.random() * 10, OUTSIDE[1] + 70 + Math.random() * 10];
      await go(cur, grab);
      await wait(clickTiming().settle);
      press(cur, true);
      fork(tween(170, (t) => (P.sh = mix(1, 1.3, t)), easeOut));
      await wait(120);
      const off: Point = [grab[0] - P.x, grab[1] - P.y];
      await go(cur, [DROP[0] + off[0], DROP[1] + off[1]], { drag: true }, (x, y) => {
        P.x = x - off[0];
        P.y = y - off[1];
      });
      await wait(70 + 60 * Math.random());
      press(cur, false);
      // let go: it lands in the viewport as a canvas, flat on the front plane (its shadow goes; it never fades,
      // as a faded layer is a first-time GPU pipeline, a stall just as it lands)
      fork(tween(280, (t) => (P.sh = mix(1.3, 0, t)), easeOut));
      showRow("#rCv");
      showRow("#rCv1");
      $("#c1").classList.add("on");
      await rest(cur, 520);
    }
    /* ---- 2. a sketch on the front plane, the one the canvas sits on ---- */
    await hit(cur, $("#tSketch"), "Create Sketch", 360);
    // the origin planes show at once, as Fusion's do (a faded SVG group is a first-time GPU pipeline)
    O.pl = 1;
    await W(240);
    {
      const xy = PL[0].map((q) => proj(...q)),
        inXY = (x: number, y: number) =>
          x > xy[0][0] && x < xy[1][0] && y < xy[0][1] && y > xy[2][1] && y > VP.y && x > VP.x;
      await go(cur, proj(39, 44, 0), {}, (x, y) => (O.plHot = inXY(x, y)));
      O.plHot = true;
      await rest(cur, 300);
      await click(cur);
    }
    O.plHot = false;
    fu.classList.add("sketching");
    $(".bar.solid").classList.remove("on");
    $(".bar.sketch").classList.add("on");
    O.pl = 0;
    await W(300);
    /* ---- 3. trace the drawing with the line tool, corner to corner, back to the start ---- */
    await hit(cur, $("#tLine"), "Line", 260);
    $("#tLine").classList.add("act");
    for (let i = 0; i <= NV; i++) {
      const [x, y] = SK[i % NV];
      await go(cur, proj(x, y, 0), { precise: true, pace: i ? 0.9 : 1 }, (px, py) => (O.end = [px, py]));
      await click(cur, i > 0);
      if (i === 0) {
        O.skN = 1;
        O.rubber = true;
      } else if (i < NV) O.skN = i + 1;
      else {
        O.rubber = false;
        O.closed = true;
      }
    }
    fork(T(300, (t) => (O.skFill = t)));
    $("#tLine").classList.remove("act");
    await rest(cur, 380);
    /* ---- 4. dimension it: the drawing isn't to scale, so the real sizes go in ---- */
    {
      const pick = async (i: number, f: number) => {
        const a = SK[i],
          b = SK[(i + 1) % NV];
        await go(cur, proj(mix(a[0], b[0], f), mix(a[1], b[1], f), 0), { precise: true });
        O.hi = [...O.hi, i];
        await click(cur, true);
      };
      const edit = async (d: Dim, shown: string, typed: string, done: string) => {
        setLbl(d.l, shown, "edit");
        await rest(cur, typed ? 320 : 520);
        if (typed) {
          await typeKeys(typed, (s) => setLbl(d.l, s, "type"));
          await wait(150 + 120 * Math.random());
        }
        setLbl(d.l, done, "label");
        O.hi = [];
      };
      let H = DRAWN.H,
        aF = DRAWN.aF,
        aB = DRAWN.aB;
      await hit(cur, $("#tDim"), "Sketch Dimension", 260);
      $("#tDim").classList.add("act");
      // the base reads 62 already: the paper's scale was set by it
      await pick(0, 0.42 + Math.random() * 0.2);
      setLbl(DW.l, "62.00 mm", "label");
      DW.vis = 1;
      await go(cur, proj(FOOT * 0.55, -13, 0), {}, (x, y) => (DW.off = clamp(unF(x, y)[1], -24, -7)));
      await click(cur);
      await edit(DW, "62.00", "", "62.00 mm");
      // the height: 74.64 as drawn, 118 for real
      await pick(4, 0.5);
      await pick(0, 0.86);
      setLbl(DH.l, "74.64 mm", "label");
      DH.vis = 1;
      await go(cur, proj(84, 40, 0), {}, (x) => (DH.off = clamp(unF(x, 0)[0], 66, 96)));
      await click(cur);
      await edit(DH, "74.64", "118", "118.00 mm");
      await T(560, (t) => {
        H = mix(DRAWN.H, TOPY, t);
        SK = profile(H, aF, aB);
      }, easeOut);
      await rest(cur, 280);
      // the lean: 13.9 degrees as drawn, 15 for real
      await pick(3, 0.3);
      await pick(2, 0.5);
      setLbl(DA.l, "13.9°", "label");
      DA.vis = 1;
      {
        const c = proj(PLATE_B, BASE_H, 0),
          A = (aB * D2R) / 2,
          R = 48 * S.zoom;
        await go(cur, [c[0] + R * Math.sin(A), c[1] - R * Math.cos(A)], {}, (x, y) => {
          DA.off = clamp(Math.hypot(x - c[0], y - c[1]) / S.zoom, 26, 70);
        });
      }
      await click(cur);
      await edit(DA, "13.9", "15", "15.0°");
      await T(560, (t) => {
        aF = mix(DRAWN.aF, LEAN, t);
        aB = mix(DRAWN.aB, LEAN, t);
        SK = profile(H, aF, aB);
      }, easeOut);
      SK = PROFILE.map((p) => [...p] as Point);
      $("#tDim").classList.remove("act");
      await rest(cur, 420);
    }
    /* ---- 5. finish the sketch, hide the canvas, orbit round to see it in 3D ---- */
    await hit(cur, $("#tFinish"), "Finish Sketch", 340);
    fu.classList.remove("sketching");
    $(".bar.sketch").classList.remove("on");
    $(".bar.solid").classList.add("on");
    showRow("#rSk1");
    $("#c2").classList.add("on");
    O.dimVis = 0; // the sketch's dimensions hide at once, as Fusion's do
    {
      const eye = $("#rCv1 .eye");
      await go(cur, aim(eye), { precise: true });
      await click(cur);
      // hidden at once, as Fusion's eye does
      eye.classList.add("off");
      P.op = 0;
      await W(220);
    }
    {
      const o: Point = [560 + Math.random() * 40, 300 + Math.random() * 30],
        DX = 172,
        DY = 104;
      await go(cur, o);
      cur.el.classList.add("orbit");
      await wait(110);
      press(cur, true);
      const a = snap(),
        b = ST_ISO();
      await go(cur, [o[0] + DX, o[1] + DY], { drag: true, exact: true, ms: 1250 }, (x, y) => {
        const u = clamp01((x - o[0]) / DX),
          v = clamp01((y - o[1]) / DY),
          k = (u + v) / 2;
        S.az = mix(a.az, b.az, u);
        S.el = mix(a.el, b.el, v);
        S.zoom = mix(a.zoom, b.zoom, k);
        S.pt.lerpVectors(a.pt, b.pt, k);
        S.sx = mix(a.sx, b.sx, k);
        S.sy = mix(a.sy, b.sy, k);
      });
      setCam(b);
      await wait(90);
      press(cur, false);
      await wait(120);
      cur.el.classList.remove("orbit");
    }
    await rest(cur, 260);
    /* ---- 6. extrude: drag the arrow out, a little past 160, and ease back to it ---- */
    await hit(cur, $("#tExtrude"), "Extrude", 300);
    $("#dEx").classList.add("on");
    body.scale.z = 0.001;
    body.visible = true;
    U.uBase.value.set(0.45, 0.65, 0.95);
    O.arrow = 1;
    await W(240);
    {
      const b0 = proj(...ARROW_AT),
        b1 = proj(ARROW_AT[0], ARROW_AT[1], 1),
        vx = b1[0] - b0[0],
        vy = b1[1] - b0[1],
        vL = Math.hypot(vx, vy),
        ux = vx / vL,
        uy = vy / vL;
      const grip = (d: number): Point => [b0[0] + vx * d + ux * 21, b0[1] + vy * d + uy * 21];
      const exD = $("#exD");
      const setD = (d: number) => {
        O.d = d;
        body.scale.z = Math.max(0.001, d / DEPTH);
        exD.textContent = Math.round(d) + " mm";
      };
      const g0 = grip(0);
      const follow = (x: number, y: number) =>
        setD(Math.max(0, ((x - g0[0]) * vx + (y - g0[1]) * vy) / (vL * vL)));
      await go(cur, g0, { precise: true });
      await wait(clickTiming().settle);
      press(cur, true);
      await wait(100);
      await go(cur, grip(166 + Math.random() * 6), { drag: true, exact: true }, follow);
      await wait(110 + 90 * Math.random());
      await go(cur, grip(160), { drag: true, exact: true, ms: 430 }, follow);
      setD(160);
      await wait(80);
      press(cur, false);
    }
    await rest(cur, 360);
    {
      const ok = $("#exOk");
      await go(cur, aim(ok));
      ok.classList.add("hot");
      await click(cur);
    }
    $("#dEx").classList.remove("on");
    O.arrow = 0;
    U.uBase.value.set(0.69, 0.69, 0.73);
    O.skVis = 0;
    showRow("#rBd1");
    $("#c3").classList.add("on");
    await rest(cur, 400);
    /* ---- 7. chamfer: pick the end face, its ten edges take it ---- */
    await hit(cur, $("#tChamfer"), "Chamfer", 300);
    $("#dCh").classList.add("on");
    await W(220);
    await go(cur, proj(43, 62, DEPTH));
    await click(cur);
    O.chVis = 1;
    $("#chN").textContent = "10 selected";
    meshA.visible = edgeA.visible = false;
    meshC.visible = edgeC.visible = true;
    await rest(cur, 520);
    {
      const ok = $("#chOk");
      await go(cur, aim(ok));
      ok.classList.add("hot");
      await click(cur);
    }
    $("#dCh").classList.remove("on");
    O.chVis = 0;
    $("#c4").classList.add("on");
    await rest(cur, 620);

    /* ---- 8. grab the body and carry it out of Fusion into Bambu Studio: one continuous drag ---- */
    {
      const W3 = new THREE.Vector3();
      const bbox = () => {
        glScene.updateMatrixWorld(true);
        let a = 1e9,
          b = -1e9,
          c = 1e9,
          d = -1e9;
        for (const x of [0, XMAX])
          for (const y of [0, TOPY])
            for (const z of [0, DEPTH]) {
              W3.set(x, y, z);
              part.localToWorld(W3);
              const p = proj(W3.x, W3.y, W3.z);
              a = Math.min(a, p[0]);
              b = Math.max(b, p[0]);
              c = Math.min(c, p[1]);
              d = Math.max(d, p[1]);
            }
        return { cx: (a + b) / 2, cy: (c + d) / 2, h: d - c };
      };
      const g0 = proj(XC, 58, DEPTH);
      await go(cur, g0);
      await wait(clickTiming().settle);
      press(cur, true);
      await wait(160);
      applyCam();
      const F0 = bbox(),
        oc = [F0.cx - cur.x, F0.cy - cur.y];
      // Bambu's view takes over at Fusion's angle and zoom, and eases to its own as the drag goes;
      // the part stays pinned under the pointer, slid across the screen plane
      const BE = { az: B.az, el: B.el, dist: B.dist },
        F = { az: S.az, el: S.el, zoom: S.zoom },
        RX = new THREE.Vector3(),
        UY = new THREE.Vector3();
      const placeAt = (sx: number, sy: number) => {
        for (let i = 0; i < 2; i++) {
          applyCam();
          const b = bbox();
          RX.setFromMatrixColumn(camF.matrixWorld, 0);
          UY.setFromMatrixColumn(camF.matrixWorld, 1);
          part.position.addScaledVector(RX, (sx - b.cx) / camF.zoom).addScaledVector(UY, (b.cy - sy) / camF.zoom);
        }
      };
      // where it lands: centred on the plate, 26 mm up, seen from Bambu's own angle
      S.mode = "B";
      const P0 = part.position.clone();
      part.position.set(-XC, 26, -DEPTH / 2);
      applyCam();
      const D = bbox();
      part.position.copy(P0);
      B.az = F.az;
      B.el = F.el;
      B.dist = distOf(F.zoom);
      placeAt(F0.cx, F0.cy);
      cv.classList.remove("cF");
      cv.classList.add("cB");
      plateG.visible = true;
      plateMats.forEach((m) => {
        m.opacity = 0;
        m.depthWrite = false;
      });
      mat.transparent = true;
      part.traverse((o) => void (o.renderOrder = 2));
      later(() => bm.classList.add("in"), 200);
      const kD = D.h / F0.h,
        Tc: Point = [D.cx - oc[0] * kD, D.cy - oc[1] * kD],
        L0 = Math.hypot(Tc[0] - g0[0], Tc[1] - g0[1]);
      let phased = false;
      await go(cur, Tc, { drag: true, ms: 1550 }, (px, py) => {
        const s = sstep(Math.hypot(px - g0[0], py - g0[1]) / L0);
        B.az = mix(F.az, BE.az, s);
        B.el = mix(F.el, BE.el, s);
        B.dist = distOf(mix(F.zoom, zoomOf(BE.dist), s));
        const k = mix(1, kD, s);
        placeAt(px + oc[0] * k, py + oc[1] * k);
        plateMats.forEach((m) => (m.opacity = sstep((s - 0.15) / 0.6)));
        if (!phased && s > 0.45) {
          phased = true;
          onPhase(1);
        }
      });
      B.az = BE.az;
      B.el = BE.el;
      B.dist = BE.dist;
      // same screen spot as the last placeAt (orthographic: only depth differs), so it lands on the plate exactly
      part.position.set(-XC, 26, -DEPTH / 2);
      plateMats.forEach((m) => {
        m.opacity = 1;
        m.depthWrite = true;
      });
      await wait(60 + 50 * Math.random());
      // let go: it settles onto the plate
      press(cur, false);
      {
        const p0 = part.position.clone();
        await T(
          420,
          (t) => void part.position.set(mix(p0.x, -XC, t), mix(p0.y, 0, t * t), mix(p0.z, -DEPTH / 2, t)),
          LIN,
        );
      }
      mat.transparent = false;
      part.traverse((o) => void (o.renderOrder = 0));
      fork(T(300, (t) => void (part.position.y = 2.2 * Math.sin(Math.PI * t) * (1 - t))));
      fu.style.visibility = "hidden";
      await rest(cur, 500);
    }
    /* ---- 9. slice ---- */
    {
      const b = $("#bSlice");
      await go(cur, aim(b));
      await click(cur);
      b.textContent = "Slicing…";
      await W(650);
      b.textContent = "Slice plate";
      b.classList.remove("go");
      b.classList.add("grey");
      $("#bPrint").classList.remove("dis");
      $("#bPrint").classList.add("go");
      $("#bPrep").classList.remove("on");
      $("#bPrev").classList.add("on");
      mat.uniforms.uMode.value = 1;
      setH(TOPY);
      edgeA.visible = edgeC.visible = false;
      slideTo(TOPY);
      slEl.classList.add("on");
      $("#bRes").classList.add("on");
      $("#bToast").classList.add("on");
      later(() => $("#bToast").classList.remove("on"), 2000);
      fork(go(cur, [700 + Math.random() * 30, 520 + Math.random() * 30]));
      for (const r of $$(".rr:not(.hd)")) {
        r.classList.add("on");
        await W(110);
      }
      $(".rt2").classList.add("on");
      const tot = $("#bTot");
      await T(
        700,
        (t) => {
          const m = Math.round(74 * t),
            g = Math.round(44 * t);
          tot.textContent = (m < 60 ? m + " m" : "1 h " + String(m - 60).padStart(2, "0") + " m") + " · " + g + " g";
        },
        easeOut,
      );
      await W(300);
    }
    /* scrub the layer slider down by hand; the preview follows the handle */
    {
      const top = pos(slHd),
        y0 = top[1],
        d0 = B.dist;
      const follow = (_x: number, y: number) => {
        const u = clamp01((y - y0) / 314),
          H = Math.max(1, Math.round(590 - u * 589)) * LH;
        setH(H);
        slideTo(H);
        B.dist = mix(d0, 505, u);
      };
      await go(cur, [top[0] + (Math.random() - 0.5) * 6, y0], { precise: true });
      await wait(clickTiming().settle);
      press(cur, true);
      await wait(90);
      await go(cur, [top[0] + 3, y0 + 176], { drag: true }, follow);
      await rest(cur, 420, follow);
      await go(cur, [top[0] - 2, y0 + 314], { drag: true }, follow);
      follow(0, y0 + 314);
      await wait(90);
      press(cur, false);
      await rest(cur, 380);
    }
    /* ---- 10. print: bottom -> top, the first layers toolpath by toolpath ---- */
    {
      const b = $("#bPrint");
      await go(cur, aim(b));
      await click(cur);
      b.textContent = "Printing";
      b.classList.remove("go");
      b.classList.add("grey");
      await W(200);
      mat.uniforms.uMode.value = 2;
      hot.visible = true;
      fork(go(cur, [880, 650]));
      later(() => show(cur, false), 380);
      await W(300);
    }
    {
      const c0 = { d: B.dist, y: B.sy },
        SLOW = 2, // layers drawn toolpath by toolpath before the speed-up
        T_SLOW = 1700,
        T_FAST = 5200,
        BASE = "#b3b3b9";
      const frame = (u: number) => {
        B.dist = mix(c0.d, 575, sstep(u * 3));
        B.sy = mix(c0.y, 432, sstep(u * 3));
      };
      const total = T_SLOW + T_FAST;
      cut.visible = true;
      // the first layers, path by path, at a pace the eye can follow
      let noz: Point = [0, 0];
      await tween(
        T_SLOW,
        (t) => {
          const Lf = SLOW * t,
            k = Math.min(SLOW, Math.floor(Lf) + 1),
            frac = Lf >= SLOW ? 1 : Lf - Math.floor(Lf),
            clipY = (k - 1) * LH;
          setH(Math.max(clipY, 0.001));
          cut.position.y = clipY + 0.02;
          const L = getLayer(k);
          noz = paintLayer(cutCtx, L, frac, BASE) || [(L.ints[0] || [0])[0] + 0.45, 0.45];
          cutTex.needsUpdate = true;
          hot.position.set(noz[0], clipY + LH, noz[1]);
          slideTo(clipY + LH);
          frame((t * T_SLOW) / total);
        },
        LIN,
      );
      // then hyper speed: one continuous rise, the nozzle lapping the walls at a steady pace.
      // (At this rate several layers pass per frame, so drawing each layer's infill would only strobe.)
      {
        const H0 = SLOW * LH,
          LAP = 300; // ms per lap of an island's outer wall
        let lastKey = "";
        const t0 = performance.now();
        await tween(
          T_FAST,
          (t) => {
            const e = 0.55 * t + 0.45 * sstep(t),
              H = mix(H0, TOPY, e);
            setH(H);
            cut.position.y = H + 0.02;
            const ints = xints(PROFILE, Math.min(H + LH / 2, TOPY - 0.1));
            const key = ints.map(([a, b]) => a.toFixed(1) + "," + b.toFixed(1)).join("|");
            if (key !== lastKey) {
              lastKey = key;
              paintWalls(cutCtx, ints, BASE);
              cutTex.needsUpdate = true;
            }
            if (ints.length) {
              const lap = (performance.now() - t0) / LAP,
                [a, b] = ints[Math.floor(lap) % ints.length],
                x0 = a + 0.45,
                x1 = Math.max(x0, b - 0.45),
                z0 = 0.45,
                z1 = DEPTH - 0.45,
                w = x1 - x0,
                d = z1 - z0;
              let r = (lap % 1) * 2 * (w + d);
              const pt: Point =
                r < w ? [x0 + r, z0] : (r -= w) < d ? [x1, z0 + r] : (r -= d) < w ? [x1 - r, z1] : [x0, z1 - (r - w)];
              hot.position.set(pt[0], H + LH, pt[1]);
            }
            slideTo(H + LH);
            frame((T_SLOW + t * T_FAST) / total);
          },
          LIN,
        );
      }
      cut.visible = false;
      setH(TOPY + 0.4);
      slideTo(TOPY);
      const h0 = hot.position.y;
      await tween(450, (t) => void (hot.position.y = h0 + 46 * t), easeOut);
      hot.visible = false;
    }
    /* ---- 11. snap it off: the plate flexes, the part pops free, and it's just a part now ---- */
    onPhase(2);
    U.uH.value = 1e3;
    {
      // pivot at the far end, so the near end lifts first
      wob.position.set(0, 0, -DEPTH / 2);
      part.position.set(-XC, 0, 0);
      fork(T(900, (t) => void (shadowMat.opacity = t * 0.9)));
      later(() => bm.classList.add("gone"), 450);
      fork(tween(420, (t) => (U.uBand.value = 1 - t)));
      edgeA.visible = edgeC.visible = false;
      // exaggerated-slow physics: a hop under gravity, one small bounce, a rock that dies away
      const g = 1500,
        v0 = 105,
        t1 = (2 * v0) / g,
        v1 = v0 * 0.28,
        t2 = (2 * v1) / g;
      await tween(
        1150,
        (u) => {
          const s = u * 1.15;
          let y = 0;
          if (s < t1) y = v0 * s - 0.5 * g * s * s;
          else if (s < t1 + t2) y = v1 * (s - t1) - 0.5 * g * (s - t1) * (s - t1);
          wob.position.y = y;
          const tilt = s < t1 ? -2.2 * Math.sin((Math.PI * s) / t1) : 0.5 * Math.exp(-7 * (s - t1)) * Math.sin(19 * (s - t1));
          wob.rotation.x = tilt * D2R;
        },
        LIN,
      );
      wob.rotation.x = 0;
      wob.position.y = 0;
      U.uBand.value = 0;
    }
    // the plate goes; the camera comes round to stand in front of it, room above for the menu
    {
      const FIN = { az: 57, el: 15 };
      card.position.copy(CARD_REST);
      card.rotation.z = -CARD_LEAN * D2R;
      glScene.updateMatrixWorld(true);
      const pts = corners(0, XMAX, 0, TOPY, 0, DEPTH).map((p) => part.localToWorld(p));
      {
        const cb = new THREE.Box3().setFromObject(card);
        pts.push(...corners(cb.min.x, cb.max.x, cb.min.y, cb.max.y, cb.min.z, cb.max.z));
      }
      const box = new THREE.Box3().setFromPoints(pts),
        ctr = box.getCenter(new THREE.Vector3()),
        zoom = fitZoom(FIN.az, FIN.el, pts, 820, 560);
      const a = { ...B };
      fork(T(1000, (t) => plateMats.forEach((m) => (m.opacity = 1 - t))));
      await T(1800, (t) => {
        B.az = mix(a.az, FIN.az, t);
        B.el = mix(a.el, FIN.el, t);
        B.dist = distOf(mix(zoomOf(a.dist), zoom, t));
        B.sx = mix(a.sx, 500, t);
        B.sy = mix(a.sy, 362, t);
        B.tx = mix(a.tx, ctr.x, t);
        B.ty = mix(a.ty, ctr.y, t);
        B.tz = mix(a.tz, ctr.z, t);
      });
      plateG.visible = false;
      cv.classList.remove("cB");
    }
    /* ---- 12. Maya stands the menu in it: carried in, set on the base against the ledge, it tips back onto the plate ---- */
    {
      const maya = cursor("maya", 300, 60);
      const RX = new THREE.Vector3(),
        UY = new THREE.Vector3(),
        Q = new THREE.Vector3();
      applyCam();
      RX.setFromMatrixColumn(camF.matrixWorld, 0);
      UY.setFromMatrixColumn(camF.matrixWorld, 1);
      const zoom = camF.zoom,
        HOLD = 3; // held nearly upright
      card.rotation.z = -HOLD * D2R;
      // the grip: the middle of the card's top edge
      const gripAt = (pivot: ThreeNS.Vector3) => {
        Q.set(Math.sin(HOLD * D2R) * CARD_H, Math.cos(HOLD * D2R) * CARD_H, 0).add(pivot);
        glScene.updateMatrixWorld(true);
        part.localToWorld(Q);
        return proj(Q.x, Q.y, Q.z);
      };
      const hover = CARD_REST.clone().add(new THREE.Vector3(0, 16, 0)),
        gH = gripAt(hover),
        gR = gripAt(CARD_REST);
      // carried in from the left along the screen plane, in front of the stand, so it never passes through it
      const start: Point = [40, clamp(gH[1] - 34, 26, 220)];
      const placeCard = (x: number, y: number, base: ThreeNS.Vector3, g0: Point) => {
        const w = new THREE.Vector3()
          .addScaledVector(RX, (x - g0[0]) / zoom)
          .addScaledVector(UY, (g0[1] - y) / zoom);
        // world offset -> part space (the part is only translated)
        card.position.copy(base).add(w);
      };
      placeCard(start[0], start[1], hover, gH);
      setXY(maya, start[0], start[1]);
      press(maya, true);
      card.visible = true;
      show(maya, true);
      await wait(260);
      await go(maya, gH, { drag: true }, (x, y) => placeCard(x, y, hover, gH));
      card.position.copy(hover);
      await wait(90);
      await go(maya, gR, { drag: true, exact: true, ms: 460 }, (x, y) => placeCard(x, y, CARD_REST, gR));
      card.position.copy(CARD_REST);
      await wait(120);
      press(maya, false);
      // released: it tips back under its own weight and comes to rest on the plate's edge
      {
        const tf = 0.46,
          a0 = HOLD,
          a1 = CARD_LEAN;
        await tween(
          1000,
          (u) => {
            const s = u * 1.0;
            let a: number;
            if (s < tf) a = a0 + (a1 - a0) * (s / tf) * (s / tf);
            else a = a1 - 1.1 * Math.exp(-(s - tf) / 0.09) * Math.abs(Math.sin(((s - tf) * Math.PI) / 0.13));
            card.rotation.z = -a * D2R;
          },
          LIN,
        );
        card.rotation.z = -CARD_LEAN * D2R;
      }
      await rest(maya, 380);
      {
        glScene.updateMatrixWorld(true);
        Q.set(CARD_REST.x + Math.sin(CARD_LEAN * D2R) * CARD_H, CARD_REST.y + Math.cos(CARD_LEAN * D2R) * CARD_H, DEPTH);
        part.localToWorld(Q);
        const tr = proj(Q.x, Q.y, Q.z);
        await go(maya, [Math.min(800, tr[0] + 36), Math.max(70, tr[1] + 40)]);
      }
      // the camera drifts round a little while she's talking, to show the lean
      {
        const a = { az: B.az, el: B.el };
        fork(T(4200, (t) => {
          B.az = mix(a.az, a.az - 13, t);
          B.el = mix(a.el, a.el + 4, t);
        }));
      }
      await say(maya, "Perfect.");
      await W(1900);
      hush(maya);
    }
    scene.style.opacity = "0";
    await W(500);
  } finally {
    alive = false;
    cancelAnimationFrame(raf);
    hooks.clear();
    disposables.forEach((o) => o.dispose());
    renderer?.dispose();
    renderer?.forceContextLoss();
  }
}
