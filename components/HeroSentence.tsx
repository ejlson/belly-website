"use client";

import { motion } from "motion/react";
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { INTRO_EVENT } from "@/lib/intro";
import { dur, ease } from "@/lib/motion";
import { film, img, site } from "@/lib/site";
import { useReducedMotionSafe } from "@/lib/useReducedMotionSafe";
import { introFinished } from "./Loader";

/** The sentence, one entry per line. *Asterisks* set a word (or words) in italics. */
const LINES = ["*Bistro* cooking", "and *Filipino* food", "on *Kentish Town* Road"];
const PLAIN = LINES.join(" ").replace(/\*/g, "");

function italics(line: string): ReactNode {
  return line.split(/(\*[^*]+\*)/).map((part, i) =>
    part.startsWith("*") ? <em key={i}>{part.slice(1, -1)}</em> : <Fragment key={i}>{part}</Fragment>,
  );
}

/**
 * Hero 7 from the canvas: the kitchen film centred at 16:9, and one sentence set low on the
 * left that runs over its corner. The sentence is white in difference mode, so it reads
 * near-black on the paper and inverts where it crosses the film.
 *
 * Blending gotcha: anything between the text and the hero that makes a stacking context
 * (a transform, opacity < 1) would hide the film from the blend. So the blend sits on the
 * element that moves, and the hero paints its own paper, because the page transition
 * fades the page wrapper.
 */
export default function HeroSentence() {
  const video = useRef<HTMLVideoElement>(null);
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

  const shown = go || reduced;

  return (
    <section className="hero pad" aria-labelledby="hero-h">
      <motion.div
        className="hero__film"
        data-reveal=""
        initial={{ clipPath: "inset(100% 0% 0% 0%)" }}
        animate={shown ? { clipPath: "inset(0% 0% 0% 0%)" } : undefined}
        transition={{ duration: dur.slow, ease, delay: 0.1 }}
      >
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

      <h1 id="hero-h" className="hero__h">
        <span className="sr-only">{PLAIN}</span>
        {LINES.map((line, i) => (
          <span key={i} className="hero__line" aria-hidden="true">
            <motion.span
              className="hero__ink"
              data-reveal=""
              initial={{ y: "110%" }}
              animate={shown ? { y: "0%" } : undefined}
              transition={{ duration: dur.base, ease, delay: 0.35 + i * 0.08 }}
            >
              {italics(line)}
            </motion.span>
            {i === LINES.length - 1 ? (
              // Outside the blend, so the mark stays Belly red rather than turning cyan on the paper.
              <motion.span
                className="hero__mark"
                data-reveal=""
                initial={{ y: "110%" }}
                animate={shown ? { y: "0%" } : undefined}
                transition={{ duration: dur.base, ease, delay: 0.35 + i * 0.08 + 0.06 }}
              >
                ( . )
              </motion.span>
            ) : null}
          </span>
        ))}
      </h1>

      <motion.p
        className="hero__meta"
        data-reveal=""
        initial={{ opacity: 0 }}
        animate={shown ? { opacity: 1 } : undefined}
        transition={{ duration: dur.base, ease, delay: 0.8 }}
      >
        {site.address.line1}, {site.address.city} NW1 · Wed – Sun
      </motion.p>
    </section>
  );
}
