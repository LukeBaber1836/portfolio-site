"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, BookOpen } from "lucide-react";
import { BsGithub, BsLinkedin, BsYoutube } from "react-icons/bs";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DeviceShowcase } from "@/components/site/DeviceShowcase";
import { PROJECTS } from "@/components/site/projects";
import { MacOSDock } from "@/components/ui/mac-os-dock";

const DOCK_APPS = PROJECTS.map((p) => ({ id: p.id, name: p.name, icon: `/images/work/icons/${p.id}.png` }));

const noop = () => () => {};

/** Load and decode a project's screenshots; resolves even on error so a switch never hangs. */
const decoded = new Map<string, Promise<void>>();
function decodeProject(i: number) {
  const p = PROJECTS[i];
  const key = p.id;
  if (!decoded.has(key)) {
    const load = (src: string) => {
      const img = new window.Image();
      img.src = src;
      return img.decode().catch(() => undefined);
    };
    decoded.set(key, Promise.all([load(p.desktop), load(p.mobile)]).then(() => undefined));
  }
  return decoded.get(key)!;
}

const Work = () => {
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);
  const project = PROJECTS[index];
  // The dock is portalled to <body>: the route template animates `filter`, which would
  // make `position: fixed` resolve against the template instead of the viewport.
  const mounted = useSyncExternalStore(noop, () => true, () => false);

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

  // Warm every project's screenshots once the page is up.
  useEffect(() => {
    PROJECTS.forEach((_, i) => decodeProject(i));
  }, []);

  // Swap only once the target's images are decoded (capped, so a slow network still switches).
  const pending = useRef(0);
  const [dir, setDir] = useState(0); // -1 previous, 1 next: which way the panel slides
  const select = (i: number) => {
    if (i < 0 || i === index) return;
    const n = PROJECTS.length;
    setDir(((i - index + n) % n) <= n / 2 ? 1 : -1);
    window.history.replaceState(null, "", `#${PROJECTS[i].id}`);
    const ticket = ++pending.current;
    Promise.race([decodeProject(i), new Promise((r) => setTimeout(r, 600))]).then(() => {
      if (ticket === pending.current) setIndex(i);
    });
  };

  // Swipe the project sideways (touch) to step through, like flicking between apps.
  const touch = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touch.current;
    touch.current = null;
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.x;
    const dy = e.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return; // a scroll, not a swipe
    const n = PROJECTS.length;
    select((index + (dx < 0 ? 1 : -1) + n) % n);
  };

  return (
    <>
      {/* Fills the screen under the header; bottom padding keeps content clear of the dock. */}
      <section className="container mx-auto flex flex-1 flex-col justify-center overflow-x-clip pt-4 pb-32 xl:pb-40">
        <h1 className="sr-only">Work</h1>

        <AnimatePresence mode="wait" initial={false} custom={dir}>
          <motion.article
            key={project.id}
            id="project-panel"
            aria-live="polite"
            custom={dir}
            variants={{
              enter: (d: number) => (reduced ? { opacity: 0 } : { opacity: 0, x: d * 24, filter: "blur(3px)" }),
              center: { opacity: 1, x: 0, filter: "blur(0px)" },
              exit: (d: number) => ({ opacity: 0, x: reduced ? 0 : d * -16, transition: { duration: 0.15 } }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
            className="grid touch-pan-y items-center gap-8 lg:grid-cols-[1.25fr_1fr] xl:gap-12"
          >
            <a href={project.live} target="_blank" rel="noopener noreferrer" aria-label={`Visit ${project.name}`} className="block">
              <DeviceShowcase
                name={project.name}
                url={project.live}
                desktop={project.desktop}
                mobile={project.mobile}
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
                {project.story && (
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button variant="outlineGold" size="xl">
                        <BookOpen />
                        Read the story
                      </Button>
                    </DialogTrigger>
                    {/* Scrolls inside, so the close button stays put at the top. */}
                    <DialogContent className="flex max-h-[85vh] max-w-2xl flex-col overflow-hidden p-0 sm:max-w-2xl">
                      <div className="overflow-y-auto p-5 scrollbar-subtle sm:p-8">
                      <DialogHeader>
                        <p className="text-xs text-fg-3">{project.kind}</p>
                        <DialogTitle className="text-2xl tracking-tight">{project.story.title}</DialogTitle>
                        <DialogDescription className="sr-only">{project.summary}</DialogDescription>
                      </DialogHeader>
                      <div className="mt-2 flex flex-col gap-5 text-[15px] leading-7 text-fg-2">{project.story.body}</div>
                      </div>
                    </DialogContent>
                  </Dialog>
                )}
                {/* Elsewhere links, joined into one segmented group. */}
                {(project.github || project.linkedin || project.youtube) && (
                  <div className="flex">
                    {(
                      [
                        [project.github, "GitHub", BsGithub],
                        [project.linkedin, "LinkedIn", BsLinkedin],
                        [project.youtube, "YouTube", BsYoutube],
                      ] as const
                    ).map(
                      ([href, site, Icon]) =>
                        href && (
                          <Button
                            key={site}
                            asChild
                            variant="outline"
                            size="icon"
                            className="-ml-px size-11 rounded-none first:ml-0 first:rounded-l-md last:rounded-r-md hover:z-10 focus-visible:z-10"
                          >
                            <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`${project.name} on ${site}`}>
                              <Icon />
                            </a>
                          </Button>
                        ),
                    )}
                  </div>
                )}
              </div>
            </div>
          </motion.article>
        </AnimatePresence>

        {mounted &&
          createPortal(
            <motion.div
              initial={{ opacity: 0, y: reduced ? 0 : 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center overflow-x-clip pt-12 pb-[env(safe-area-inset-bottom)] xl:bottom-6"
            >
              <MacOSDock
                aria-label="Projects"
                className="pointer-events-auto"
                apps={DOCK_APPS}
                onAppClick={(id) => select(PROJECTS.findIndex((p) => p.id === id))}
                openApps={[project.id]}
                activeApp={project.id}
              />
            </motion.div>,
            document.body,
          )}
      </section>

    </>
  );
};

export default Work;
