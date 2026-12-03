"use client";

import { motion, useScroll, useTransform } from "motion/react";
import { Fragment, useRef, type CSSProperties, type ReactNode } from "react";
import { dur, ease, inView } from "@/lib/motion";
import { useReducedMotionSafe } from "@/lib/useReducedMotionSafe";

/*
 * Every element these components hide before revealing carries `data-reveal`. CSS in
 * globals.css (reduced motion) and a <noscript> style in the layout (no JS) force those
 * elements visible, so content never depends on an animation having run.
 */

/** Fades and lifts its children into place the first time they scroll into view. */
export function Reveal({
  children,
  delay = 0,
  y = 24,
  className,
  style,
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <motion.div
      data-reveal=""
      className={className}
      style={style}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={inView}
      transition={{ duration: dur.base, ease, delay }}
    >
      {children}
    </motion.div>
  );
}

/** "*word*," → the word in italics, keeping any punctuation after it upright. */
function renderWord(w: string): ReactNode {
  const m = /^\*(.+)\*([^*]*)$/.exec(w);
  return m ? (
    <>
      <em>{m[1]}</em>
      {m[2]}
    </>
  ) : (
    w
  );
}

/**
 * Text that rises word by word from behind a mask, like type set line by line.
 * Wrap a word in asterisks (`*kinilaw*`) to set it in italics.
 */
export function Words({
  text,
  as: Tag = "p",
  className,
  style,
  stagger = 0.018,
}: {
  text: string;
  as?: "p" | "h1" | "h2" | "span";
  className?: string;
  style?: CSSProperties;
  stagger?: number;
}) {
  const words = text.split(" ");
  const MotionTag = motion[Tag];
  return (
    <MotionTag className={className} style={style} initial="hidden" whileInView="shown" viewport={inView}>
      {/* Screen readers get the sentence whole; the animated words are decoration. */}
      <span className="sr-only">{text.replace(/\*/g, "")}</span>
      {words.map((w, i) => (
        // The space must sit outside the inline-block word, or it collapses and the words run together.
        <Fragment key={i}>
          <span className="word" aria-hidden="true">
            <motion.span
              data-reveal=""
              variants={{ hidden: { y: "110%" }, shown: { y: "0%" } }}
              transition={{ duration: dur.base, ease, delay: i * stagger }}
            >
              {renderWord(w)}
            </motion.span>
          </span>
          {i < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </MotionTag>
  );
}

/**
 * A photograph revealed by a mask wiping up from the bottom, settling from a slight zoom.
 * `parallax` (in %) drifts the picture inside its frame while the frame scrolls past.
 */
export function RevealImage({
  src,
  alt,
  focus,
  ratio = "4 / 5",
  parallax = 0,
  className,
  style,
  delay = 0,
}: {
  src: string;
  alt: string;
  /** CSS object-position: the editor's hotspot (lib/photos.ts), kept in view as the frame crops. */
  focus?: string;
  ratio?: string;
  parallax?: number;
  className?: string;
  style?: CSSProperties;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotionSafe();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [`${-parallax}%`, `${parallax}%`]);

  return (
    <motion.div
      ref={ref}
      data-reveal=""
      className={`reveal-img ${className ?? ""}`}
      style={{ aspectRatio: ratio, ...style }}
      initial={{ clipPath: "inset(100% 0% 0% 0%)" }}
      whileInView={{ clipPath: "inset(0% 0% 0% 0%)" }}
      viewport={inView}
      transition={{ duration: dur.slow, ease, delay }}
    >
      <motion.img
        data-reveal=""
        src={src}
        alt={alt}
        loading="lazy"
        style={{
          objectPosition: focus,
          ...(parallax
            ? // Taller than the frame by 2×parallax, centred, so the drift never shows an edge.
              { position: "absolute", left: 0, width: "100%", top: `${-parallax}%`, height: `${100 + parallax * 2}%`, y: reduced ? 0 : y }
            : { height: "100%" }),
        }}
        initial={{ scale: 1.15 }}
        whileInView={{ scale: 1 }}
        viewport={inView}
        transition={{ duration: dur.slow + 0.3, ease, delay }}
      />
    </motion.div>
  );
}
