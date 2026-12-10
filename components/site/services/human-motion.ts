/**
 * Pointer motion that reads as a person at a mouse rather than a tween: how long a
 * reach takes follows Fitts's law, the hand travels a gentle wrist arc with the
 * bell-shaped speed of a real reach (minimum jerk), and longer reaches land a touch
 * off target (most often just past it) before a short correction homes in. Drags
 * are slower and steadier. A resting hand drifts a pixel or two, and keys come at an
 * uneven rhythm. Shared by the services page's story timelines.
 */
export type Pt = [number, number];

/** Position along a point-to-point reach: zero speed at both ends, peak in the middle. */
export const minJerk = (t: number) => t * t * t * (10 + t * (-15 + 6 * t));

export type MoveOpts = {
  /** Total duration in ms; by default it comes from the distance and target size. */
  ms?: number;
  /** Multiplies the default duration (below 1 is brisker). */
  pace?: number;
  /** Something is held: slower, flatter, and a smaller miss. */
  drag?: boolean;
  /** A small target (a sketch point, a handle): slower, careful approach. */
  precise?: boolean;
  /** Land exactly, in one movement (no miss and correction). */
  exact?: boolean;
  rand?: () => number;
};

export type MovePlan = { ms: number; at: (ms: number) => Pt };

const bez = (a: Pt, b: Pt, c: Pt, d: Pt, t: number): Pt => {
  const u = 1 - t,
    k0 = u * u * u,
    k1 = 3 * u * u * t,
    k2 = 3 * u * t * t,
    k3 = t * t * t;
  return [k0 * a[0] + k1 * b[0] + k2 * c[0] + k3 * d[0], k0 * a[1] + k1 * b[1] + k2 * c[1] + k3 * d[1]];
};

/** Plan one reach from `from` to `to`; `at(ms)` is where the pointer is that long after it starts. */
export function planMove(from: Pt, to: Pt, o: MoveOpts = {}): MovePlan {
  const rand = o.rand ?? Math.random;
  const [x0, y0] = from,
    [x1, y1] = to,
    dx = x1 - x0,
    dy = y1 - y0,
    D = Math.hypot(dx, dy);
  if (D < 0.5) return { ms: 0, at: () => [x1, y1] };

  // Fitts: further and smaller takes longer; a held object slows the hand.
  const W = o.precise ? 12 : 26;
  const ms =
    o.ms ?? (120 + 118 * Math.log2(1 + D / W)) * (o.drag ? 1.28 : 1) * (0.92 + 0.16 * rand()) * (o.pace ?? 1);

  // The wrist pivots, so a reach bows; bias the bow up and a little left (a right hand).
  const ux = dx / D,
    uy = dy / D;
  let nx = -uy,
    ny = ux;
  if (-0.35 * nx - ny < 0) {
    nx = -nx;
    ny = -ny;
  }
  const bow = Math.min(30, D * (0.035 + 0.045 * rand())) * (o.drag ? 0.55 : 1);

  // The main reach lands a touch off, usually past the target; a short correction finishes it.
  const corr = !o.exact && D > 70;
  const miss = corr ? (rand() < 0.7 ? 1 : -0.7) * D * (0.02 + 0.025 * rand()) * (o.drag ? 0.45 : 1) : 0;
  const side = corr ? (rand() - 0.5) * Math.min(7, D * 0.02) : 0;
  const aim: Pt = [x1 + ux * miss + nx * side, y1 + uy * miss + ny * side];
  const c1: Pt = [x0 + (aim[0] - x0) * 0.3 + nx * bow, y0 + (aim[1] - y0) * 0.3 + ny * bow];
  const c2: Pt = [x0 + (aim[0] - x0) * 0.74 + nx * bow * 0.5, y0 + (aim[1] - y0) * 0.74 + ny * bow * 0.5];
  const m1 = corr ? ms * 0.8 : ms,
    m2 = ms - m1;

  return {
    ms,
    at: (t) => {
      if (t < m1) return bez(from, c1, c2, aim, minJerk(Math.min(1, t / m1)));
      const s = minJerk(Math.min(1, (t - m1) / Math.max(1, m2)));
      return [aim[0] + (x1 - aim[0]) * s, aim[1] + (y1 - aim[1]) * s];
    },
  };
}

/** How long a person takes over a click: a beat to confirm the target, then press and release. */
export const clickTiming = (rand: () => number = Math.random) => ({
  settle: 55 + 85 * rand(),
  hold: 80 + 45 * rand(),
  after: 60 + 70 * rand(),
});

/** The gap before key `i` of a short entry: a beat to start, then an uneven quick rhythm. */
export const keyGap = (i: number, rand: () => number = Math.random) => (i === 0 ? 170 : 85) + 95 * rand();

/**
 * A resting hand is never quite still: returns the drift (px) `ms` into a rest, a slow
 * wander of a pixel or two that starts from zero.
 */
export function drift(rand: () => number = Math.random): (ms: number) => Pt {
  const p = [0, 0, 0, 0].map(() => rand() * Math.PI * 2),
    a = 0.7 + 0.8 * rand();
  const f = (t: number): Pt => [
    a * (Math.sin(1.7 * t + p[0]) + 0.6 * Math.sin(3.1 * t + p[1])),
    a * (Math.sin(1.3 * t + p[2]) + 0.6 * Math.sin(2.7 * t + p[3])),
  ];
  const z = f(0);
  return (ms) => {
    const t = ms / 1000,
      [x, y] = f(t),
      k = 1 - Math.exp(-t / 0.35);
    return [(x - z[0]) * k, (y - z[1]) * k];
  };
}
