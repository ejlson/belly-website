"use client";

import { motion } from "motion/react";
import { useReducedMotionSafe } from "@/lib/useReducedMotionSafe";
import { useEffect, useState } from "react";
import { img } from "@/lib/site";
import { ease } from "@/lib/motion";
import { INTRO_EVENT } from "@/lib/intro";
import { introFinished } from "./Loader";

/**
 * Letter edges in the logo image, as % of its width (measured from belly-logo.png, 900px wide):
 * B | E | L | L | Y. Each slice is the same image clipped to one letter, so the letters can rise
 * one after another from behind the baseline.
 */
const EDGES = [0, 26.5, 44, 60.6, 77.6, 100];

export default function LogoRise() {
  const reduced = useReducedMotionSafe();
  const [go, setGo] = useState(false);

  useEffect(() => {
    if (introFinished()) {
      setGo(true);
      return;
    }
    const start = () => setGo(true);
    window.addEventListener(INTRO_EVENT, start, { once: true });
    return () => window.removeEventListener(INTRO_EVENT, start);
  }, []);

  return (
    <h1 className="logo-rise">
      <span className="sr-only">Belly</span>
      {/* An invisible copy holds the height; the slices sit on top of it. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="logo-rise__base" src={img.logo} alt="" aria-hidden="true" />
      {EDGES.slice(0, -1).map((left, i) => {
        const right = 100 - EDGES[i + 1];
        return (
          <span
            key={i}
            className="logo-rise__slice"
            aria-hidden="true"
            style={{ clipPath: `inset(0 ${right}% 0 ${left}%)` }}
          >
            <motion.img
              data-reveal=""
              src={img.logo}
              alt=""
              initial={{ y: "105%" }}
              animate={go || reduced ? { y: "0%" } : undefined}
              transition={{ duration: 1.1, ease, delay: 0.15 + i * 0.07 }}
            />
          </span>
        );
      })}
    </h1>
  );
}
