"use client";

import React, { useState, useEffect } from "react";
import CountUp from "react-countup";

const calculateYears = (startDate: string): number => {
  const start = new Date(startDate);
  const now = new Date();
  const diffTime = Math.abs(now.getTime() - start.getTime());
  const diffYears = Math.floor(diffTime / (1000 * 60 * 60 * 24 * 365.25));
  return diffYears;
};

const Stats = () => {
  const [totalCommits, setTotalCommits] = useState(500); // Default fallback

  useEffect(() => {
    // Fetch GitHub commit count from API
    fetch("/api/github-stats")
      .then((res) => res.json())
      .then((data) => {
        if (data.commits) {
          setTotalCommits(data.commits);
        }
      })
      .catch((error) => {
        console.error("Failed to fetch GitHub stats:", error);
        // Keep fallback value
      });
  }, []);

  const stats = [
    {
      num: calculateYears("2022-06-01"), // from the Dematic internship
      text: "Years of Experience",
    },
    {
      num: 5,
      text: "Projects completed",
    },
    {
      num: 26,
      text: "Proven skills",
    },
    {
      num: totalCommits + 80, // Additional commits from Bryan Hess
      text: "Code commits",
    },
  ];

  return (
    <section className="pt-4 pb-6 xl:p-0">
      <div className="container mx-auto">
        {/* Phones and tablets: a 2x2 grid. Desktop: one row of four. */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 max-w-[90vw] mx-auto md:max-w-[80vw] md:gap-6 xl:flex xl:flex-wrap xl:max-w-none">
          {stats.map((item, index) => {
            return (
              <div
                className="flex flex-col items-center text-center gap-1 md:flex-row md:gap-4 md:justify-center md:text-left xl:flex-1 xl:justify-start"
                key={index}
              >
                <CountUp
                  end={item.num}
                  duration={5}
                  delay={2}
                  className="text-5xl md:text-6xl xl:text-[clamp(60px,min(4vw,7dvh),104px)] font-extrabold"
                />
                <p
                  className={`${item.text.length < 15 ? "md:max-w-[6.25em]" : "md:max-w-[9.4em]"
                    } leading-snug text-fg-2 xl:text-[clamp(16px,min(1vw,1.8dvh),24px)]`}
                >
                  {item.text}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default Stats;
