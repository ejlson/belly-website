"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import { ease, easeInOut } from "@/lib/motion";

declare global {
  interface Window {
    __bellyMounted?: boolean;
  }
}

/**
 * Page transitions. Next remounts a template on every navigation, so the red curtain
 * covers the new page and sweeps up off it. The first page load gets the intro loader
 * instead, so the curtain only runs once the site has already mounted.
 */
export default function Template({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  // Read once per mount; false on the server and on first hydration, so markup matches.
  const [navigated] = useState(() => typeof window !== "undefined" && window.__bellyMounted === true);

  useEffect(() => {
    window.__bellyMounted = true;
  }, []);

  const curtain = navigated && !reduced;

  return (
    <>
      {curtain && (
        <motion.div
          className="curtain"
          aria-hidden="true"
          initial={{ y: "0%" }}
          animate={{ y: "-100%" }}
          transition={{ duration: 0.9, ease: easeInOut, delay: 0.05 }}
        />
      )}
      <motion.div
        initial={curtain ? { opacity: 0, y: 32 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, ease, delay: 0.3 }}
      >
        {children}
      </motion.div>
    </>
  );
}
