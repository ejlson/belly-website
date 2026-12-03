"use client";

import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { INTRO_EVENT } from "@/lib/intro";
import { dur, ease } from "@/lib/motion";
import { img, site } from "@/lib/site";
import { useReducedMotionSafe } from "@/lib/useReducedMotionSafe";
import { introFinished } from "./Loader";

/** The two photographs, left then right. On phones only the first shows. */
const PHOTOS = [
  { src: img.kinilaw, alt: "Ikijime trout kinilaw" },
  { src: img.martini, alt: "A coconut espresso martini at the bar" },
] as const;

/**
 * Hero C from the canvas (after Straker's): two photographs edge to edge under a flat dim,
 * the address and Michelin small in the bottom left, and the red ( . ) alone in the bottom right
 * (the booking badge is hidden while the hero is on screen).
 * The site's own navbar sits over it: the hero is pulled up under the nav's 72px slot, and the
 * nav's difference-blended words come out light over the dimmed photos.
 */
export default function HeroPair() {
  const reduced = useReducedMotionSafe();
  const [go, setGo] = useState(false);

  // Start with the intro: as the loader's paper lifts, or at once if it has already gone.
  useEffect(() => {
    if (introFinished()) {
      setGo(true);
      return;
    }
    const start = () => setGo(true);
    window.addEventListener(INTRO_EVENT, start, { once: true });
    return () => window.removeEventListener(INTRO_EVENT, start);
  }, []);

  // While the hero sits under the nav, the nav's page links turn plain white (no blend); the logo
  // keeps its red. Flagged on <html> because the nav lives outside this component.
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    const root = document.documentElement;
    const update = () => {
      const el = section.current;
      if (el) root.toggleAttribute("data-nav-over-hero", el.getBoundingClientRect().bottom > 36);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      root.removeAttribute("data-nav-over-hero");
    };
  }, []);

  const shown = go || reduced;

  return (
    <section ref={section} className="hpair" aria-labelledby="hpair-h">
      <h1 id="hpair-h" className="sr-only">
        Belly Bistro, {site.address.line1}, {site.address.city}
      </h1>

      <div className="hpair__photos">
        {PHOTOS.map((p, i) => (
          <motion.div
            key={p.src}
            className="hpair__photo"
            data-reveal=""
            initial={{ clipPath: "inset(100% 0% 0% 0%)" }}
            animate={shown ? { clipPath: "inset(0% 0% 0% 0%)" } : undefined}
            transition={{ duration: dur.slow, ease, delay: 0.1 + i * 0.12 }}
          >
            <motion.img
              src={p.src}
              alt={p.alt}
              // The second photo is hidden on phones; lazy keeps them from downloading it.
              fetchPriority={i === 0 ? "high" : "auto"}
              loading={i === 0 ? undefined : "lazy"}
              data-reveal=""
              initial={{ scale: 1.08 }}
              animate={shown ? { scale: 1 } : undefined}
              transition={{ duration: dur.slow * 1.4, ease, delay: 0.1 + i * 0.12 }}
            />
          </motion.div>
        ))}
      </div>
      {/* A flat dim so the white type, and the nav's blended words, read on any photo. */}
      <div className="hpair__dim" aria-hidden="true" />

      <motion.p
        className="hpair__meta cap"
        data-reveal=""
        initial={{ opacity: 0, y: 8 }}
        animate={shown ? { opacity: 1, y: 0 } : undefined}
        transition={{ duration: dur.base, ease, delay: 0.7 }}
      >
        <span className="hpair__chip">
          {site.address.line1}, {site.address.city} {site.address.postcode}
        </span>
        <span className="hpair__chip">Michelin Selected 2026</span>
      </motion.p>
      {/* The red mark sits alone in the bottom right, where the booking badge waits off the hero. */}
      <motion.span
        className="hpair__mark"
        aria-hidden="true"
        data-reveal=""
        initial={{ opacity: 0, y: 8 }}
        animate={shown ? { opacity: 1, y: 0 } : undefined}
        transition={{ duration: dur.base, ease, delay: 0.8 }}
      >
        ( . )
      </motion.span>
    </section>
  );
}
