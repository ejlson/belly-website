"use client";

import { motion, useScroll, useTransform } from "motion/react";
import { useEffect, useRef } from "react";
import { film, img } from "@/lib/site";
import { useReducedMotionSafe } from "@/lib/useReducedMotionSafe";

/**
 * The kitchen film with the big blurred ( . ) rising from behind it.
 * As the film scrolls up, the mark drifts up and grows, and its blur eases off a little.
 */
export default function HeroFilm() {
  const ref = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const reduced = useReducedMotionSafe();

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const markY = useTransform(scrollYProgress, [0, 1], ["-30%", "-75%"]);
  const markScale = useTransform(scrollYProgress, [0, 1], [0.9, 1.08]);
  const markBlur = useTransform(scrollYProgress, [0, 0.5], ["blur(14px)", "blur(5px)"]);
  const frameScale = useTransform(scrollYProgress, [0, 0.45], [0.92, 1]);

  // React does not reliably set `muted` as a property, and browsers only autoplay muted video.
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    v.muted = true;
    if (reduced) {
      v.pause();
      return;
    }
    v.play().catch(() => {
      /* autoplay refused: the poster stays */
    });
  }, [reduced]);

  return (
    <figure ref={ref} className="film pad">
      <motion.span
        className="film__mark"
        aria-hidden="true"
        style={reduced ? { x: "-50%", y: "-52%", filter: "blur(6px)" } : { x: "-50%", y: markY, scale: markScale, filter: markBlur }}
      >
        ( . )
      </motion.span>
      <motion.div className="film__frame" style={{ scale: reduced ? 1 : frameScale }}>
        <video
          ref={video}
          src={film}
          poster={img.poster}
          // Always in the HTML (so server and client agree); the effect above pauses it for reduced motion.
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-label="Film: the Belly kitchen, the wood-fire grill, cocktails, scallops and steak"
        />
      </motion.div>
      <figcaption className="film__caption muted">
        <span>The grill, Friday service</span>
        <span>00:22</span>
      </figcaption>
    </figure>
  );
}
