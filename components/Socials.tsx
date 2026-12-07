"use client";

import React from "react";
import { motion } from "framer-motion";

import { Button } from "@/components/ui/button";
import { SOCIALS } from "@/components/site/contact-info";
import { cn } from "@/lib/utils";

const Socials = ({
  containerStyles = "",
  iconStyles = "",
}: {
  containerStyles?: string;
  iconStyles?: string;
}) => {
  return (
    <div className={containerStyles}>
      {SOCIALS.map(({ label, href, icon: Icon }, index) => (
        <motion.div
          key={label}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.2, duration: 0.5, ease: "easeInOut" }}
        >
          <Button asChild variant="outlineGold" size="icon" className={cn("size-11 rounded-full", iconStyles)}>
            <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label}>
              <Icon />
            </a>
          </Button>
        </motion.div>
      ))}
    </div>
  );
};

export default Socials;
