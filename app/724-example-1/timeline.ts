/**
 * How far you have scrolled -> what shows.
 * Scroll is counted in screens (one screen = the height of the pinned stage).
 */

export const FPS = 24;
export const FRAMES = 984;
/** The film is served in pieces of 123 frames, so the start is ready before the end has loaded. */
export const PIECE = 123;
/** The finished front by day. The build before it plays by itself when the page opens. */
export const FRONT = 276;

/** The sharp frames the page comes to rest on. */
export const STOPS = [
  { id: "front-day", frame: FRONT },
  { id: "living", frame: 438 },
  { id: "kitchen", frame: 540 },
  { id: "porch", frame: 690 },
  { id: "garage", frame: 846 },
  { id: "front-night", frame: 972 },
] as const;

type Leg = { start: number; length: number; from: number; to: number };

/** Short enough that one notch of a mouse wheel leaves the stop and flies on. */
const HOLD = 0.2;
const TRAVEL = [1.5, 1.05, 1.45, 1.45, 1.25];

/** Holds and flights take turns: LEGS[2 * i] is the hold on stop `i`. */
const LEGS: Leg[] = [];
let cursor = 0;
function leg(length: number, from: number, to: number) {
  LEGS.push({ start: cursor, length, from, to });
  cursor += length;
}
STOPS.forEach((stop, i) => {
  if (i) leg(TRAVEL[i - 1], STOPS[i - 1].frame, stop.frame);
  leg(i ? HOLD : HOLD / 2, stop.frame, stop.frame);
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
  const s = Math.min(FILM_END, Math.max(0, screens));
  const l = LEGS.find((x) => s <= x.start + x.length) ?? LEGS[LEGS.length - 1];
  return l.from + (l.to - l.from) * clamp01((s - l.start) / l.length);
}

/** Where the page rests on stop `i`: the very top for the first, the middle of its hold for the others. */
export const stopRest = (i: number) => (i ? LEGS[2 * i].start + HOLD / 2 : 0);
/** 0 = title in place, 1 = gone as the camera sets off. */
export const leavingAt = (screens: number) => clamp01(screens / 0.42);
/** 0 = film fills the screen, 1 = it sits in the gallery frame. */
export const settledAt = (screens: number) => clamp01((screens - FILM_END) / SETTLE);
const slideStart = (i: number) => FILM_END + SETTLE + PAUSE + i * (SLIDE + PAUSE);
/** How far gallery picture `i` has come up over the one before it. */
export const slideAt = (screens: number, i: number) => clamp01((screens - slideStart(i)) / SLIDE);
/** Middle of the pause on gallery picture `i`; -1 is the film itself. */
export const slideRest = (i: number) => slideStart(i + 1) - PAUSE / 2;

/** Every place the arrow takes you, in order: through the house, then out to the gallery. */
const RESTS = [...STOPS.map((_, i) => stopRest(i)), slideRest(-1)];
/** The next one down. Half a screen short of a stop counts as being there: the arrow is up by then. */
export const nextRest = (screens: number) => RESTS.find((r) => r > screens + 0.5) ?? null;

/**
 * Where the page should glide to once scrolling stops, or null to stay put.
 * It carries on in the direction you were going.
 */
export function restingPoint(screens: number, direction: 1 | -1): number | null {
  const down = direction > 0;
  if (screens <= 0 || screens >= SCREENS) return null;

  if (screens > FILM_END) {
    if (screens < FILM_END + SETTLE) return down ? slideRest(-1) : stopRest(STOPS.length - 1);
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
  const forward = down ? travelled > 0.005 : travelled > 0.995;
  return stopRest((forward ? i + 1 : i - 1) / 2);
}
