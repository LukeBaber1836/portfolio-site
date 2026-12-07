"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Search } from "lucide-react";

import { PROJECTS } from "@/components/site/projects";

/** What someone might type to find each site; the result shows its real summary. */
const SEARCH: Record<string, { query: string; title: string }> = {
  "cloud-slicer": { query: "instant 3d printing quote api", title: "Cloud Slicer · Instant 3D-printing quotes" },
  "saken-pressure-wash": { query: "pressure washing tyler tx", title: "Saken's Pressure Washing · Tyler, TX" },
  "landmark-aesthetics": { query: "aesthetics clinic jacksonville tx", title: "Landmark Aesthetics · Jacksonville, TX" },
  "poly-hammer": { query: "metahuman dna blender add-on", title: "Poly Hammer · Meta-Human DNA for Blender" },
  "cowgirl-beef": { query: "grass fed beef near me", title: "Cowgirl Beef · Grass-fed beef, delivered" },
};

const EASE = [0.22, 1, 0.36, 1] as const;
const domainOf = (url: string) => new URL(url).hostname.replace(/^www\./, "");

/**
 * A real site going from plan to live, one project per pass:
 * 0 blueprint (the real page, edge-traced), 1 a scan line reveals the finished design,
 * 2 the frame reflows into a phone, 3 the site turns up in a search.
 */
export function WebsiteVisual({ step, cycle }: { step: number; cycle: number }) {
  const project = PROJECTS[cycle % PROJECTS.length];
  const next = PROJECTS[(cycle + 1) % PROJECTS.length];
  const search = SEARCH[project.id];
  const phone = step === 2;
  const domain = domainOf(project.live);

  // Warm the next project's screenshots during this pass.
  useEffect(() => {
    for (const src of [next.desktop, next.mobile]) new window.Image().src = src;
  }, [next]);

  return (
    <div className="relative aspect-[16/11] overflow-hidden rounded-xl border border-line bg-surface">
      {/* Edge-trace filter: the page's own layout as fine gold lines on black. */}
      <svg aria-hidden className="absolute size-0">
        <filter id="wire-edges" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feColorMatrix type="saturate" values="0" />
          <feConvolveMatrix order="3" kernelMatrix="-1 -1 -1 -1 8 -1 -1 -1 -1" preserveAlpha="true" />
          <feColorMatrix type="matrix" values="2.3 0 0 0 0  1.9 0 0 0 0  1.25 0 0 0 0  0 0 0 0 1" />
        </filter>
      </svg>

      <div className="absolute inset-0 grid place-items-center">
        <motion.div
          className="relative overflow-hidden border border-line-strong bg-black"
          initial={false}
          animate={phone ? { width: "29%", height: "90%", borderRadius: 22 } : { width: "88%", height: "84%", borderRadius: 10 }}
          transition={{ duration: 0.7, ease: EASE }}
          role="img"
          aria-label={`${project.name}: ${["blueprint", "finished design", "on a phone", "in search results"][step]}`}
        >
          <AnimatePresence initial={false} mode="popLayout">
            {phone ? (
              <motion.div
                key={`phone-${project.id}`}
                className="absolute inset-[5px] overflow-hidden rounded-[17px]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, transition: { delay: 0.35, duration: 0.3 } }}
                exit={{ opacity: 0, transition: { duration: 0.15 } }}
              >
                <img src={project.mobile} alt="" className="size-full object-cover object-top" />
              </motion.div>
            ) : (
              <motion.div
                key={`desktop-${project.id}`}
                className="absolute inset-0 flex flex-col"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, transition: { delay: 0.2, duration: 0.3 } }}
                exit={{ opacity: 0, transition: { duration: 0.15 } }}
              >
                {/* browser chrome */}
                <div className="flex h-[7%] min-h-5 shrink-0 items-center gap-[1.2%] border-b border-line bg-surface-2 px-[2%]">
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="size-[clamp(5px,0.9%,8px)] rounded-full bg-white/15" />
                  ))}
                  <span className="mx-auto truncate rounded-[4px] bg-black/40 px-[3%] py-px text-[clamp(8px,0.9vw,11px)] text-fg-3">
                    {domain}
                  </span>
                </div>

                <div className="relative flex-1 overflow-hidden">
                  {/* blueprint: the real page, edge-traced */}
                  <img
                    src={project.desktop}
                    alt=""
                    className="absolute inset-0 size-full object-cover object-top"
                    style={{ filter: "url(#wire-edges)" }}
                  />
                  {/* the finished design, revealed top to bottom by the scan */}
                  <motion.img
                    src={project.desktop}
                    alt=""
                    className="absolute inset-0 size-full object-cover object-top"
                    initial={false}
                    animate={{ clipPath: step === 0 ? "inset(0 0 100% 0)" : "inset(0 0 0% 0)" }}
                    transition={{ duration: step === 1 ? 1.5 : 0, ease: [0.45, 0, 0.25, 1] }}
                  />
                  {step === 1 && (
                    <motion.span
                      aria-hidden
                      className="absolute inset-x-0 h-px bg-accent shadow-[0_0_12px_2px_rgb(243_208_118/0.55)]"
                      initial={{ top: "0%", opacity: 1 }}
                      animate={{ top: "100%", opacity: [1, 1, 0] }}
                      transition={{ duration: 1.5, ease: [0.45, 0, 0.25, 1] }}
                    />
                  )}

                  {/* found: the site as a search result */}
                  <AnimatePresence>
                    {step === 3 && (
                      <motion.div
                        key="search"
                        className="absolute inset-0 grid place-items-center bg-black/60"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.25 }}
                      >
                        <motion.div
                          className="w-[80%] rounded-lg border border-line-strong bg-background p-[3.5%] shadow-[0_20px_50px_rgb(0_0_0/0.5)]"
                          initial={{ y: 16, opacity: 0 }}
                          animate={{ y: 0, opacity: 1 }}
                          transition={{ duration: 0.45, ease: EASE, delay: 0.05 }}
                        >
                          <div className="flex items-center gap-2 rounded-md border border-line bg-surface px-3 py-2 text-[clamp(10px,1.5vw,13px)] text-white">
                            <Search className="size-3.5 shrink-0 text-fg-3" />
                            <motion.span
                              className="truncate"
                              initial={{ clipPath: "inset(0 100% 0 0)" }}
                              animate={{ clipPath: "inset(0 0% 0 0)" }}
                              transition={{ duration: 0.9, delay: 0.3, ease: (t) => Math.floor(t * 24) / 24 }}
                            >
                              {search.query}
                            </motion.span>
                          </div>
                          <motion.div
                            className="mt-[4%] flex gap-3"
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.4, delay: 1.3, ease: EASE }}
                          >
                            <img
                              src={`/images/work/icons/${project.id}.png`}
                              alt=""
                              className="mt-0.5 size-[clamp(16px,2.6vw,22px)] shrink-0 rounded-[5px]"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-[clamp(9px,1.3vw,11px)] text-fg-3">{domain}</p>
                              <p className="truncate text-[clamp(11px,1.7vw,15px)] font-medium text-[#e9cf8f]">{search.title}</p>
                              <p className="mt-1 line-clamp-2 text-[clamp(9px,1.3vw,12px)] leading-snug text-fg-2">{project.summary}</p>
                            </div>
                          </motion.div>
                        </motion.div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </div>
  );
}
