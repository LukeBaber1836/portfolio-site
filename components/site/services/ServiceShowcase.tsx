"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";

import { cn } from "@/lib/utils";
import { AutomationFlowVisual } from "./AutomationFlowVisual";
import { PrintVisual } from "./PrintVisual";
import { WebsiteBuildVisual } from "./WebsiteBuildVisual";

export type Step = { title: string; body: string; ms: number };

const VISUALS = {
  "3d": PrintVisual,
};

/* Visuals that play a story and report which point it's on. */
const STORIES = {
  website: WebsiteBuildVisual,
  automation: AutomationFlowVisual,
};

type Cta = { label: string; href: string };

type ShowcaseProps = { id: string; title: string } & (
  | {
      /** A promise line, then a list of stages that drives the visual beside it. */
      promise: string;
      steps: Step[];
      visual: keyof typeof VISUALS;
      points?: never;
      story?: never;
      cta?: never;
    }
  | {
      /** Selling points, lit in turn by the animation beside them, then a call to action. */
      points: string[];
      story: keyof typeof STORIES;
      cta: Cta;
      promise?: never;
      steps?: never;
      visual?: never;
    }
);

/** One service: its pitch on the left, shown (not described) on the right. */
export function ServiceShowcase(props: ShowcaseProps) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { amount: 0.35 });
  const reduced = useReducedMotion() ?? false;
  const { id, title } = props;

  return (
    <section
      ref={ref}
      id={id}
      aria-labelledby={`${id}-title`}
      // The story visuals' overlays spill past their column; clip sideways only.
      className="scroll-mt-20 overflow-x-clip border-line [&:not(:first-of-type)]:border-t"
    >
      <div className="container mx-auto grid gap-8 py-16 lg:grid-cols-[0.78fr_1.22fr] lg:grid-rows-[auto_1fr] lg:gap-x-14 lg:gap-y-10 xl:gap-x-20 xl:py-24">
        <header className="lg:col-start-1 lg:row-start-1">
          <h2
            id={`${id}-title`}
            className="text-[32px] leading-[1.1] font-semibold tracking-[-0.03em] text-white xl:text-[44px]"
          >
            {title}
          </h2>
          {props.promise && <p className="mt-4 text-lg leading-8 text-fg-2">{props.promise}</p>}
        </header>

        {props.points ? (
          <PointsShowcase
            points={props.points}
            story={props.story}
            cta={props.cta}
            active={inView && !reduced}
            reduced={reduced}
          />
        ) : (
          <StepShowcase title={title} steps={props.steps} visual={props.visual} auto={inView && !reduced} />
        )}
      </div>
    </section>
  );
}

/** Websites, automation: the points light up as the animation reaches each one. */
function PointsShowcase({
  points,
  story,
  cta,
  active,
  reduced,
}: {
  points: string[];
  story: keyof typeof STORIES;
  cta: Cta;
  active: boolean;
  reduced: boolean;
}) {
  const [phase, setPhase] = useState(-1);
  const Story = STORIES[story];

  return (
    <>
      <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center">
        <Story active={active} reduced={reduced} onPhase={setPhase} />
      </div>
      <div className="flex flex-col items-start lg:col-start-1 lg:row-start-2">
        {/* large statements; the one the animation is on comes forward, the rest fall back */}
        <ul className="flex flex-col gap-4 xl:gap-5">
          {points.map((p, i) => (
            <li
              key={p}
              className={cn(
                "text-[21px] leading-[1.3] tracking-[-0.02em] transition-colors duration-500 xl:text-[25px]",
                phase === -1 ? "text-fg-2" : i === phase ? "text-white" : "text-fg-3",
              )}
            >
              {p}
            </li>
          ))}
        </ul>
        <Link
          href={cta.href}
          className="group mt-10 inline-flex items-center gap-2 border-b border-current pb-1 text-[15px] text-accent transition-colors hover:text-accent-strong xl:mt-12"
        >
          {cta.label}
          <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
    </>
  );
}

/**
 * The list of stages also drives the visual beside it. It auto-advances while the
 * section is on screen (each row shows its own progress); clicking a row jumps to it.
 */
function StepShowcase({
  title,
  steps,
  visual,
  auto,
}: {
  title: string;
  steps: Step[];
  visual: keyof typeof VISUALS;
  auto: boolean;
}) {
  const [step, setStep] = useState(0);
  const [cycle, setCycle] = useState(0); // completed passes, so visuals can vary their example

  useEffect(() => {
    if (!auto) return;
    const t = window.setTimeout(() => {
      if (step + 1 < steps.length) setStep(step + 1);
      else {
        setStep(0);
        setCycle((c) => c + 1);
      }
    }, steps[step].ms);
    return () => window.clearTimeout(t);
  }, [auto, step, steps]);

  const Visual = VISUALS[visual];

  return (
    <>
      <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center">
        <Visual step={step} cycle={cycle} />
      </div>

      <ol className="flex flex-col lg:col-start-1 lg:row-start-2" aria-label={`${title}: what you get`}>
        {steps.map((s, i) => {
          const active = i === step;
          return (
            <li key={s.title}>
              <button
                type="button"
                onClick={() => setStep(i)}
                aria-current={active ? "step" : undefined}
                className="group relative grid w-full cursor-pointer grid-cols-[2.25rem_1fr] py-3.5 pl-4 text-left outline-none focus-visible:bg-white/[0.03]"
              >
                {/* the track, and the active row's progress through its time on screen */}
                <span aria-hidden className="absolute inset-y-1 left-0 w-px bg-line-strong" />
                {active && (
                  <motion.span
                    key={`${step}-${cycle}-${auto}`}
                    aria-hidden
                    className="absolute inset-y-1 left-0 w-px origin-top bg-accent"
                    initial={{ scaleY: auto ? 0 : 1 }}
                    animate={{ scaleY: 1 }}
                    transition={{
                      duration: auto ? s.ms / 1000 : 0,
                      ease: "linear",
                    }}
                  />
                )}
                <span
                  className={cn("pt-px text-xs tabular-nums transition-colors", active ? "text-fg-2" : "text-fg-3")}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span>
                  <span
                    className={cn(
                      "block text-[15px] font-medium transition-colors",
                      active ? "text-white" : "text-fg-2 group-hover:text-white",
                    )}
                  >
                    {s.title}
                  </span>
                  <span className="mt-0.5 block text-sm leading-6 text-fg-3">{s.body}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </>
  );
}
