"use client";

import React from "react";
import Image from "next/image";
import { motion } from "framer-motion";

const Photo = () => {
  return (
    <div className="w-full h-full relative">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{
          opacity: 1,
          transition: {
            delay: 0.5,
            duration: 0.5,
            ease: "easeInOut",
          },
        }}
      >
        {/* image */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{
            opacity: 1,
            transition: {
              delay: 0.5,
              duration: 1.5,
              ease: "easeInOut",
            },
          }}
          className="w-[298px] h-[298px] xl:w-[500px] xl:h-[500px] mix-blend-lighten absolute rounded-full"
        >
          <Image
            src="/images/headshot.png"
            preload
            sizes="(max-width: 768px) 298px, 500px"
            fill={true}
            alt="Luke Baber headshot"
            className="object-contain rounded-full"
          />
        </motion.div>

        {/* circle */}
        <motion.svg
          className="w-[300px] h-[300px] xl:w-[506px] xl:h-[506px] z-50 overflow-visible"
          fill="transparent"
          viewBox="0 0 506 506"
          xmlns="http://www.w3.org/2000/svg"
          overflow="visible"
        >
          <defs>
            {/* Brushed-gold ramp (same stops as gold-brushed), no glow: flat metal ring. */}
            <linearGradient id="photo-gold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#cfa64e" />
              <stop offset="30%" stopColor="#f3d076" />
              <stop offset="50%" stopColor="#fff0c4" />
              <stop offset="70%" stopColor="#f0cc72" />
              <stop offset="100%" stopColor="#c39a45" />
            </linearGradient>
          </defs>
          <motion.circle
            cx="253"
            cy="253"
            r="250"
            stroke="url(#photo-gold)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ strokeDasharray: "24 10 0 0" }}
            animate={{
              strokeDasharray: ["15 120 25 25", "16 25 92 72", "4 250 22 22"],
              rotate: [60, 200],
            }}
            transition={{
              duration: 30,
              repeat: Infinity,
              repeatType: "reverse",
              ease: "easeInOut",
            }}
          />
        </motion.svg>
      </motion.div>
    </div>
  );
};

export default Photo;
