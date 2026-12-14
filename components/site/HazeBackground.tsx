import VelvetHaze, { type HazeParams } from "@/components/ui/velvet-haze";

/**
 * Site-wide backdrop: the Velvet Haze shader in its gold palette, dimmed to a
 * whisper. Faintness comes from low exposure rather than canvas opacity, so the
 * film grain keeps its texture. It sits under the content but reads the pointer
 * from the whole page: the haze leans toward it, and a click sends a gold ring (mouse and pen only, not touch).
 */
const PARAMS: Partial<HazeParams> = {
  exposure: 0.06,
  bloom: 0.2,
  ember: 0.15,
  grain: 0.07,
  // Grain stays put rather than re-rolling as film: a still layer over the moving haze.
  grainFps: 0,
  speed: 0.8,
  glow: 0.035,
  ringGlow: 0.3,
};

export function HazeBackground() {
  return (
    // Sized to the large viewport, so the mobile address bar showing and hiding
    // while scrolling never resizes the canvas.
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-0 h-lvh">
      <VelvetHaze height="100%" preset="gold" params={PARAMS} listenOn="window" maxDpr={1} />
    </div>
  );
}
