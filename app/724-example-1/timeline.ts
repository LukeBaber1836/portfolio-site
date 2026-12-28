/**
 * How far you have scrolled -> what shows.
 * Scroll is counted in screens (one screen = the height of the pinned stage).
 */

export const FPS = 24;
export const FRAMES = 984;
/** The film is served in 8 pieces of 123 frames, so the start is ready before the end has loaded. */
export const PIECE = 123;

/** The sharp frames the page comes to rest on. */
export const STOPS = [
  { id: "front-day", frame: 276 },
  { id: "living", frame: 438 },
  { id: "kitchen", frame: 540 },
  { id: "porch", frame: 690 },
  { id: "garage", frame: 846 },
  { id: "front-night", frame: 972 },
] as const;

type Leg = { start: number; length: number; from: number; to: number };

/** Short enough that one notch of a mouse wheel leaves the stop and flies on. */
const HOLD = 0.2;
const TRAVEL = [2.7, 1.5, 1.05, 1.45, 1.45, 1.25];

/** The finished house clears away, down to bare dirt. */
export const CLEAR = 0.85;

const LEGS: Leg[] = [];
let cursor = CLEAR;
function leg(length: number, from: number, to: number) {
  LEGS.push({ start: cursor, length, from, to });
  cursor += length;
}
leg(0.2, 0, 0);
STOPS.forEach((stop, i) => {
  leg(TRAVEL[i], i ? STOPS[i - 1].frame : 0, stop.frame);
  leg(HOLD, stop.frame, stop.frame);
});

/** Where the film ends and its picture starts settling into the homes gallery. */
export const FILM_END = cursor;
const SETTLE = 0.9;
/** Scroll from one home to the next, and the pause on each. */
const SLIDE = 0.75;
const PAUSE = 0.15;
/** Pictures that follow the film in the gallery. */
export const SLIDES = 4;
export const SCREENS = FILM_END + SETTLE + PAUSE + SLIDES * (SLIDE + PAUSE);

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export function frameAt(screens: number): number {
  const s = Math.min(FILM_END, Math.max(CLEAR, screens));
  const l = LEGS.find((x) => s <= x.start + x.length) ?? LEGS[LEGS.length - 1];
  return l.from + (l.to - l.from) * clamp01((s - l.start) / l.length);
}

/** 0 = finished house, 1 = bare dirt. */
export const clearedAt = (screens: number) => clamp01(screens / CLEAR);
/** 0 = film fills the screen, 1 = it sits in the gallery frame. */
export const settledAt = (screens: number) => clamp01((screens - FILM_END) / SETTLE);
const slideStart = (i: number) => FILM_END + SETTLE + PAUSE + i * (SLIDE + PAUSE);
/** How far gallery picture `i` has come up over the one before it. */
export const slideAt = (screens: number, i: number) => clamp01((screens - slideStart(i)) / SLIDE);
/** Middle of the pause on gallery picture `i`; -1 is the film itself. */
export const slideRest = (i: number) => slideStart(i + 1) - PAUSE / 2;

/** Up to here you can rest anywhere: the build is worth pausing on. After it, always end on a sharp view. */
const FREE_UNTIL = 225;

/**
 * Where the page should glide to once scrolling stops, or null to stay put.
 * It carries on in the direction you were going.
 */
export function restingPoint(screens: number, direction: 1 | -1): number | null {
  const down = direction > 0;
  if (screens <= 0 || screens >= SCREENS) return null;
  if (screens < CLEAR) return down ? CLEAR + 0.1 : 0;

  if (screens > FILM_END) {
    const last = LEGS[LEGS.length - 1];
    if (screens < FILM_END + SETTLE) return down ? slideRest(-1) : last.start + last.length / 2;
    for (let i = 0; i < SLIDES; i++) {
      const p = (screens - slideStart(i)) / SLIDE;
      if (p > 0 && p < 1) return down ? slideRest(i) : slideRest(i - 1);
    }
    return null;
  }

  const i = LEGS.findIndex((l) => screens <= l.start + l.length);
  const l = LEGS[i];
  if (l.from === l.to) return null;
  const travelled = (screens - l.start) / l.length;
  if (l.from === 0 && (!down || frameAt(screens) < FREE_UNTIL)) return null;
  const forward = down ? travelled > 0.005 : travelled > 0.995;
  const hold = LEGS[forward ? i + 1 : i - 1];
  return hold.start + hold.length / 2;
}
