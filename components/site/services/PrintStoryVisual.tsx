"use client";

import { Inter } from "next/font/google";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { cn } from "@/lib/utils";
import styles from "./PrintStoryVisual.module.css";
import { PRINT_SCENE_HTML } from "./print-story-scene";
import { MENU_URL, playPrintStory, STAGE_W, STOP } from "./print-story-timeline";

const inter = Inter({ subsets: ["latin"], variable: "--font-ps-inter" });

const noSubscribe = () => () => {};

const FINISHED = "/images/services/print/finished.webp";

/**
 * 3D modelling and printing, shown end to end: a paper sketch is dragged into Fusion,
 * traced, dimensioned, extruded and chamfered; the body is carried out into Bambu Studio,
 * sliced and printed layer by layer, snapped off the plate, and the client stands a
 * Fieldstone menu card in it. `onPhase` reports which of the three points (modelled,
 * printed, test-fit) is on screen. Plays only while `active`; with reduced motion (or
 * without WebGL) it shows the finished stand. three.js is fetched once the page is idle.
 */
export function PrintStoryVisual({
  active,
  reduced,
  onPhase,
}: {
  active: boolean;
  reduced: boolean;
  onPhase: (phase: number) => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const onPhaseRef = useRef(onPhase);
  const [scale, setScale] = useState<number | null>(null);
  const [loop, setLoop] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    onPhaseRef.current = onPhase;
  }, [onPhase]);

  // The server can't know about reduced motion; swap to the still only after hydration.
  const mounted = useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );

  // Fit the fixed-size stage to the column.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const ro = new ResizeObserver(() => setScale(root.clientWidth / STAGE_W));
    ro.observe(root);
    return () => ro.disconnect();
  }, []);

  // One pass per mount of the scene; finishing a pass remounts it for the next.
  const still = failed || (mounted && reduced);
  const ready = scale !== null;

  // Fetch three.js and the menu texture while the page is idle, so the first pass starts at once.
  useEffect(() => {
    if (still) return;
    const warm = () => {
      import("three").catch(() => {});
      new Image().src = MENU_URL;
    };
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(warm, { timeout: 4000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(warm, 1500);
    return () => window.clearTimeout(id);
  }, [still]);
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene || !ready || still || !active) return;
    const run = { cancelled: false };
    playPrintStory(scene, (p) => onPhaseRef.current(p), run).then(
      () => !run.cancelled && setLoop((n) => n + 1),
      (e) => {
        if (e === STOP) return;
        console.error(e);
        if (!run.cancelled) setFailed(true);
      },
    );
    return () => {
      run.cancelled = true;
    };
  }, [active, still, loop, ready]);

  return (
    <div
      ref={rootRef}
      role="img"
      aria-label="A pencil sketch of a menu stand is modelled in Fusion, sliced and printed layer by layer in Bambu Studio, then the coffee shop stands its menu card in the finished stand."
      className={cn(styles.root, inter.variable)}
    >
      {still ? (
        <img src={FINISHED} alt="" className={styles.poster} />
      ) : (
        <div
          className={styles.stage}
          style={{
            transform: `scale(${scale ?? 0})`,
            visibility: ready ? undefined : "hidden",
          }}
        >
          {/* Remounting resets every class and style the script set. Pausing restarts the pass. */}
          <Scene key={`${loop}-${active}`} ref={sceneRef} />
        </div>
      )}
    </div>
  );
}

function Scene({ ref }: { ref: React.Ref<HTMLDivElement> }) {
  return <div ref={ref} className="scene" dangerouslySetInnerHTML={{ __html: PRINT_SCENE_HTML }} />;
}
