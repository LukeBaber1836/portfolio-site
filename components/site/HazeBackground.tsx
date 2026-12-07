import VelvetHaze, { type HazeParams } from "@/components/ui/velvet-haze";

/**
 * Site-wide backdrop: the Velvet Haze shader in its gold palette, dimmed to a
 * whisper. Faintness comes from low exposure rather than canvas opacity, so the
 * film grain keeps its texture. Not interactive: it sits under the content.
 */
const PARAMS: Partial<HazeParams> = {
  exposure: 0.06,
  bloom: 0.2,
  ember: 0.15,
  grain: 0.07,
  speed: 0.8,
};

export function HazeBackground() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0">
      <VelvetHaze height="100%" preset="gold" params={PARAMS} interactive={false} maxDpr={1} />
    </div>
  );
}
