"use client";

import React from "react";

import Link from "next/link";
import { FiDownload } from "react-icons/fi";
import Socials from "@/components/Socials";
import Photo from "@/components/Photo";
import Stats from "@/components/Stats";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

const Home = () => {
  return (
    <section className="relative min-h-[80vh] flex flex-col justify-center">
      <div className="container mx-auto">
        <div className="flex flex-col xl:flex-row items-center justify-between xl:pt-8 xl:pb-24">
          {/* text */}
          <div className="text-center xl:text-left order-2 xl:order-none">
            <h1 className="text-[48px] xl:text-[80px] leading-[1.1] font-semibold tracking-[-0.03em]">
              Hello I&apos;m <br />{" "}
              <span className="gold-text inline-block pb-2">Luke Baber</span>
            </h1>
            <p className="max-w-[500px] mt-4 mb-9 text-lg leading-8 text-fg-2">
              I build websites and automate the busywork, so you can get back to running your business.
            </p>
            {/* button and socials */}
            <div className="flex flex-col xl:flex-row items-center gap-8">
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0, duration: 1, ease: "easeInOut" }}
              >
                <Button asChild variant="outlineGold" size="xl">
                  <Link href="/files/resume_lukebaber_2025.pdf" download target="_blank">
                    Download CV
                    <FiDownload />
                  </Link>
                </Button>
              </motion.div>
              <div className="mb-8 xl:mb-0">
                <Socials containerStyles="flex gap-3" />
              </div>
            </div>
          </div>
          {/* photo */}
          <div className="order-1 xl:order-none mb-8 xl:mb-0">
            <Photo />
          </div>
        </div>
      </div>
      <Stats />
      <div className="absolute -bottom-10 right-0">
        <p className="w-[200px] text-[8px] text-white/40 p-1">* squares map to GitHub Activity</p>
      </div>
    </section>
  );
};

export default Home;
