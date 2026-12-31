"use client";

import React from "react";

import Link from "next/link";
import { FiDownload } from "react-icons/fi";
import Socials from "@/components/Socials";
import Photo from "@/components/Photo";
import Stats from "@/components/Stats";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

// Fills the screen below the header and scales with it: type, photo and stats size off
// min(width, height), so a laptop and a 5K display both get a centred, proportionate hero.
const BIG = "min-[1800px]:h-14 min-[1800px]:px-7 min-[1800px]:text-lg";
// Warm gold glow behind the button on hover/focus. drop-shadow (not box-shadow) so the
// brushed-gold inset highlights stay intact.
const GLOW =
  "transition-[color,background-color,filter] duration-200 ease-out hover:drop-shadow-[0_0_22px_rgba(243,208,118,0.6)] focus-visible:drop-shadow-[0_0_22px_rgba(243,208,118,0.6)]";

const Home = () => {
  return (
    <section className="relative flex flex-1 flex-col">
      <div className="container mx-auto flex flex-1 items-center py-6 xl:py-[3dvh]">
        <div className="flex w-full flex-col items-center justify-between gap-8 xl:flex-row xl:gap-[4vw]">
          {/* text */}
          <div className="order-2 text-center xl:order-none xl:text-left">
            <h1 className="text-[48px] leading-[1.1] font-semibold tracking-[-0.03em] xl:text-[clamp(72px,min(5.2vw,9.5dvh),136px)]">
              Hello I&apos;m <br />{" "}
              <span className="gold-shimmer-outline inline-block pb-2" data-text="Luke Baber">
                <span className="gold-text">Luke Baber</span>
              </span>
            </h1>
            <p className="mx-auto mt-4 mb-9 max-w-[500px] text-lg leading-8 text-fg-2 xl:mx-0 xl:mt-[1.5dvh] xl:mb-[5dvh] xl:max-w-[28em] xl:text-[clamp(18px,min(1.25vw,2.2dvh),28px)] xl:leading-[1.6]">
              I build websites that automate the busywork, so you can get back to running your business.
            </p>
            {/* button and socials */}
            <div className="flex flex-col items-center gap-8 xl:flex-row">
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0, duration: 1, ease: "easeInOut" }}
              >
                <Button asChild size="xl" className={`${BIG} ${GLOW}`}>
                  <Link href="/files/resume_lukebaber_2025.pdf" download target="_blank">
                    Download CV
                    <FiDownload />
                  </Link>
                </Button>
              </motion.div>
              <div className="mb-8 xl:mb-0">
                <Socials containerStyles="flex gap-3" iconStyles="min-[1800px]:size-14 min-[1800px]:[&_svg]:size-5" />
              </div>
            </div>
          </div>
          {/* photo */}
          <div className="order-1 xl:order-none">
            <Photo className="size-[min(300px,78vw)] xl:size-[clamp(400px,min(34vw,56dvh),860px)]" />
          </div>
        </div>
      </div>
      <div className="pb-6 xl:pb-[6dvh]">
        <Stats />
      </div>
      {/* Google's OAuth review requires the privacy link on the homepage. Absolute, so it adds no height. */}
      <div className="absolute inset-x-0 bottom-0 xl:bottom-1">
        <nav aria-label="Legal" className="container mx-auto flex justify-end gap-4 text-[11px] leading-none text-fg-2">
          <Link href="/privacy" className="inline-flex h-6 items-center transition-colors hover:text-white">
            Privacy
          </Link>
          <Link href="/terms" className="inline-flex h-6 items-center transition-colors hover:text-white">
            Terms
          </Link>
        </nav>
      </div>
    </section>
  );
};

export default Home;
