"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, BookOpen } from "lucide-react";
import { BsGithub } from "react-icons/bs";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FinalCTA } from "@/components/site/FinalCTA";
import { SectionIntro } from "@/components/site/SectionIntro";
import { PROJECTS } from "@/components/site/projects";
import { cn } from "@/lib/utils";

const Work = () => {
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const project = PROJECTS[index];

  // Deep links from elsewhere on the site: /work#cloud-slicer
  useEffect(() => {
    const pick = () => {
      const i = PROJECTS.findIndex((p) => p.id === window.location.hash.slice(1));
      if (i >= 0) setIndex(i);
    };
    pick();
    window.addEventListener("hashchange", pick);
    return () => window.removeEventListener("hashchange", pick);
  }, []);

  const select = (i: number) => {
    setIndex(i);
    window.history.replaceState(null, "", `#${PROJECTS[i].id}`);
  };

  const onKeyDown = (e: React.KeyboardEvent, i: number) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const n = PROJECTS.length;
    const next = e.key === "Home" ? 0 : e.key === "End" ? n - 1 : (i + (e.key === "ArrowRight" ? 1 : -1) + n) % n;
    select(next);
    tabs.current[next]?.focus();
  };

  return (
    <>
      <section className="container mx-auto pt-14 pb-20 xl:pt-20 xl:pb-28">
        <SectionIntro as="h1" label="Work" title="Selected projects." />

        <div role="tablist" aria-label="Projects" className="mt-10 flex gap-2 overflow-x-auto border-b border-line pb-4 scrollbar-hide">
          {PROJECTS.map((p, i) => {
            const active = i === index;
            return (
              <button
                key={p.id}
                ref={(el) => {
                  tabs.current[i] = el;
                }}
                role="tab"
                id={`tab-${p.id}`}
                aria-selected={active}
                aria-controls="project-panel"
                tabIndex={active ? 0 : -1}
                onClick={() => select(i)}
                onKeyDown={(e) => onKeyDown(e, i)}
                className={cn(
                  "flex shrink-0 cursor-pointer items-center gap-2.5 rounded-md border py-1.5 pr-3.5 pl-1.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50",
                  active ? "border-line-strong bg-white/[0.05] text-white" : "border-transparent text-fg-2 hover:text-white",
                )}
              >
                <span
                  className={cn(
                    "grid size-6 place-items-center rounded-[5px] text-[11px] tabular-nums",
                    active ? "gold-brushed text-background" : "bg-white/[0.06] text-fg-2",
                  )}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                {p.name}
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.article
            key={project.id}
            id="project-panel"
            role="tabpanel"
            aria-labelledby={`tab-${project.id}`}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8, filter: "blur(3px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, transition: { duration: 0.15 } }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="mt-8 grid items-center gap-8 lg:grid-cols-[1.25fr_1fr] xl:gap-12"
          >
            <a
              href={project.live}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative block aspect-[16/10] overflow-hidden rounded-xl border border-line bg-surface"
            >
              <Image
                src={project.image}
                alt={`${project.name} website`}
                fill
                preload={index === 0}
                sizes="(min-width: 960px) 640px, 100vw"
                className="object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.02]"
              />
            </a>

            <div>
              <p className="text-xs text-fg-3">{project.kind}</p>
              <h2 className="mt-2 text-[32px] leading-[1.1] font-semibold tracking-[-0.03em] text-white xl:text-[40px]">
                {project.name}
              </h2>
              <p className="mt-4 text-base leading-7 text-fg-2">{project.summary}</p>

              <dl className="mt-6 border-t border-line pt-5 text-sm">
                <dt className="text-xs text-fg-3">My role</dt>
                <dd className="mt-1 text-white/90">{project.role}</dd>
              </dl>
              <ul className="mt-5 flex flex-wrap gap-1.5" aria-label="Stack">
                {project.stack.map((t) => (
                  <li key={t} className="rounded-md border border-line px-2 py-0.5 text-xs text-fg-2">
                    {t}
                  </li>
                ))}
              </ul>

              <div className="mt-8 flex flex-wrap gap-2">
                <Button asChild size="xl">
                  <a href={project.live} target="_blank" rel="noopener noreferrer">
                    Visit site
                    <ArrowUpRight />
                  </a>
                </Button>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outlineGold" size="xl">
                      <BookOpen />
                      Read the story
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto scrollbar-subtle sm:p-8">
                    <DialogHeader>
                      <p className="text-xs text-fg-3">{project.kind}</p>
                      <DialogTitle className="text-2xl tracking-tight">{project.storyTitle}</DialogTitle>
                      <DialogDescription className="sr-only">{project.summary}</DialogDescription>
                    </DialogHeader>
                    <div className="mt-2 flex flex-col gap-5 text-[15px] leading-7 text-fg-2">{project.story}</div>
                  </DialogContent>
                </Dialog>
                <Button asChild variant="outline" size="icon" className="size-11">
                  <a href={project.github} target="_blank" rel="noopener noreferrer" aria-label={`${project.name} on GitHub`}>
                    <BsGithub />
                  </a>
                </Button>
              </div>
            </div>
          </motion.article>
        </AnimatePresence>
      </section>

      <FinalCTA />
    </>
  );
};

export default Work;
