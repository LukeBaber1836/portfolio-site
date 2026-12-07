"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";

import { cn } from "@/lib/utils";
import { AutomationVisual } from "./AutomationVisual";
import { PrintVisual } from "./PrintVisual";
import { WebsiteVisual } from "./WebsiteVisual";

export type Step = { title: string; body: string; ms: number };

const VISUALS = {
  websites: WebsiteVisual,
  automation: AutomationVisual,
  "3d": PrintVisual,
};

/**
 * One service: a short promise, then what you get as a list that also drives the
 * visual beside it. The list auto-advances while the section is on screen (each row
 * shows its own progress); clicking a row jumps the visual to it.
 */
export function ServiceShowcase({
  id,
  number,
  title,
  promise,
  steps,
  visual,
}: {
  id: string;
  number: string;
  title: string;
  promise: string;
  steps: Step[];
  visual: keyof typeof VISUALS;
}) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { amount: 0.35 });
  const reduced = useReducedMotion();
  const [step, setStep] = useState(0);
  const [cycle, setCycle] = useState(0); // completed passes, so visuals can vary their example
  const auto = inView && !reduced;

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
    <section
      ref={ref}
      id={id}
      aria-labelledby={`${id}-title`}
      className="scroll-mt-20 border-line [&:not(:first-of-type)]:border-t"
    >
      <div className="container mx-auto grid gap-8 py-16 lg:grid-cols-[0.78fr_1.22fr] lg:grid-rows-[auto_1fr] lg:gap-x-14 lg:gap-y-10 xl:gap-x-20 xl:py-24">
        <header className="lg:col-start-1 lg:row-start-1">
          <p className="text-sm tabular-nums text-fg-3">{number}</p>
          <h2 id={`${id}-title`} className="mt-3 text-[32px] leading-[1.1] font-semibold tracking-[-0.03em] text-white xl:text-[44px]">
            {title}
          </h2>
          <p className="mt-4 text-lg leading-8 text-fg-2">{promise}</p>
        </header>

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
                      transition={{ duration: auto ? s.ms / 1000 : 0, ease: "linear" }}
                    />
                  )}
                  <span className={cn("pt-px text-xs tabular-nums transition-colors", active ? "text-fg-2" : "text-fg-3")}>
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
      </div>
    </section>
  );
}
