"use client";

import { AnimatePresence, LayoutGroup, motion, useScroll, useTransform, type Variants } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { collageHeight, photos, type Photo } from "@/lib/gallery";
import { img } from "@/lib/site";
import { dur, ease, inView } from "@/lib/motion";
import { useReducedMotionSafe } from "@/lib/useReducedMotionSafe";

type View = "collage" | "sheet";

/*
 * Layout icons in the manner of SF Symbols: a 24-unit grid, 1.6 strokes with round joins,
 * softly rounded corners, and a filled variant for the one that is selected.
 */
function CollageIcon({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" data-filled={filled} data-icon="collage">
      {/* --dx/--dy: the direction each piece drifts on hover, away from the centre. */}
      <rect x="2.8" y="3.8" width="9.4" height="6.6" rx="1.8" style={{ ["--dx" as string]: -1, ["--dy" as string]: -1 }} />
      <rect x="15" y="2.8" width="6.2" height="8.6" rx="1.8" style={{ ["--dx" as string]: 1, ["--dy" as string]: -1 }} />
      <rect x="6.6" y="13.4" width="6.2" height="7.8" rx="1.8" style={{ ["--dx" as string]: -1, ["--dy" as string]: 1 }} />
      <rect x="15.6" y="14.6" width="5.6" height="4.6" rx="1.6" style={{ ["--dx" as string]: 1, ["--dy" as string]: 1 }} />
    </svg>
  );
}

function SheetIcon({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" data-filled={filled} data-icon="sheet">
      {/* --i: the tile's diagonal (0–4), which staggers the hover ripple from the top-left corner. */}
      {[2.8, 9.6, 16.4].flatMap((y, row) =>
        [2.8, 9.6, 16.4].map((x, col) => (
          <rect
            key={`${x}-${y}`}
            x={x}
            y={y}
            width="4.8"
            height="4.8"
            rx="1.4"
            style={{ ["--i" as string]: row + col }}
          />
        )),
      )}
    </svg>
  );
}

const views: { id: View; label: string; Icon: (p: { filled: boolean }) => React.JSX.Element }[] = [
  { id: "sheet", label: "Contact sheet", Icon: SheetIcon },
  { id: "collage", label: "Collage", Icon: CollageIcon },
];

/**
 * The switch is a dissolve: nothing travels. The old layout blurs away (last frame first), then
 * the new one fades up a frame at a time in reading order. Reduced motion keeps the fade only.
 */
const listVariants: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.04 } },
  gone: { transition: { staggerChildren: 0.012, staggerDirection: -1 } },
};
const itemVariants = (reduced: boolean): Variants => ({
  hidden: reduced ? { opacity: 0 } : { opacity: 0, filter: "blur(8px)", y: 18, scale: 1 },
  shown: reduced
    ? { opacity: 1, transition: { duration: dur.fast, ease } }
    : { opacity: 1, filter: "blur(0px)", y: 0, scale: 1, transition: { duration: 0.65, ease } },
  gone: reduced
    ? { opacity: 0, transition: { duration: 0.25, ease: "easeIn" } }
    : { opacity: 0, filter: "blur(8px)", scale: 0.97, transition: { duration: 0.32, ease: "easeIn" } },
});

/**
 * The thirteen photographs, two ways, opening on the contact sheet. "Collage" scatters them off-grid over the faded
 * wordmark (Gallery 3 on the canvas); "Contact sheet" lines them up as equal frames
 * (Gallery 4). Switching dissolves one layout into the other.
 */
export default function GalleryView() {
  const [view, setView] = useState<View>("sheet");
  // After the first switch, frames arrive by the dissolve, not the scroll reveal.
  const [switched, setSwitched] = useState(false);

  // Scroll progress is only re-measured on scroll or resize, and a switch replaces every frame.
  // Nudge it now and again once the new layout has mounted and faded up.
  const firstView = useRef(true);
  useEffect(() => {
    if (firstView.current) {
      firstView.current = false;
      return;
    }
    const remeasure = () => window.dispatchEvent(new Event("resize"));
    remeasure();
    const t = window.setTimeout(remeasure, 1500);
    return () => window.clearTimeout(t);
  }, [view]);

  return (
    <LayoutGroup>
      {/* An iOS-style segmented control: a pale track, and a white thumb that slides to the choice. */}
      <div className="gal-switch pad">
        <div className="gal-switch__track" role="group" aria-label="Layout">
          {views.map((v) => {
            const on = view === v.id;
            return (
              <button
                key={v.id}
                type="button"
                aria-pressed={on}
                aria-label={v.label}
                title={v.label}
                onClick={() => {
                  if (on) return;
                  setSwitched(true);
                  setView(v.id);
                }}
                className="gal-switch__btn"
              >
                {on ? (
                  <motion.span
                    layoutId="gal-switch-thumb"
                    className="gal-switch__thumb"
                    transition={{ type: "spring", stiffness: 520, damping: 40, mass: 0.8 }}
                  />
                ) : null}
                <v.Icon filled={on} />
              </button>
            );
          })}
        </div>
      </div>

      <section aria-label="Photographs" className="gal pad">
        {/* initial={false}: the wordmark is there from the first paint (and without JS); it only fades on a switch. */}
        <AnimatePresence initial={false}>
          {view === "collage" ? (
            <motion.div
              key="ghost"
              className="gal__ghost"
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: dur.base, ease }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.logo} alt="" />
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* mode="wait": the old layout dissolves fully before the new one mounts. The layout class
            rides on the keyed wrapper so the outgoing list keeps its own layout while it fades. */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={view} className={`gal--${view}`}>
            <motion.ul
              className="gal__list"
              style={{ ["--gal-h" as string]: `${collageHeight}cqw` }}
              variants={listVariants}
              initial="hidden"
              animate="shown"
              exit="gone"
            >
              {photos.map((p, i) => (
                <GalleryItem key={p.n} photo={p} index={i} view={view} revealed={switched} />
              ))}
            </motion.ul>
          </motion.div>
        </AnimatePresence>
      </section>
    </LayoutGroup>
  );
}

/**
 * One photograph. It arrives like the photographs on the other pages: a mask wipes up from
 * the bottom while the picture settles from a slight zoom, then the caption follows. In the
 * collage each frame also drifts at its own speed as you scroll (smaller frames further),
 * which gives the scattered layout its depth; the contact sheet has none. After a switch
 * (`revealed`) the frames skip the mask reveal: the dissolve brings them in instead.
 */
function GalleryItem({
  photo: p,
  index: i,
  view,
  revealed,
}: {
  photo: Photo;
  index: number;
  view: View;
  revealed: boolean;
}) {
  const ref = useRef<HTMLLIElement>(null);
  const reduced = useReducedMotionSafe();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });

  // Depth: 24–80px of drift, the narrowest frames travelling furthest.
  const depth = Math.round(Math.max(24, Math.min(80, (46 - p.at.width) * 3)));
  const amount = view === "collage" ? 1 : 0;
  const y = useTransform(() => (0.5 - scrollYProgress.get()) * 2 * depth * amount);

  const delay = (i % 3) * 0.08;
  const variants = itemVariants(reduced);

  return (
    <motion.li
      ref={ref}
      variants={variants}
      className="gal__item"
      style={{
        ["--l" as string]: `${p.at.left}%`,
        ["--t" as string]: `${p.at.top}cqw`,
        ["--w" as string]: `${p.at.width}%`,
      }}
    >
      <motion.div data-reveal="" className="gal__drift" style={{ y: reduced ? 0 : y }}>
        <figure className="gal__fig">
          <motion.div
            data-reveal=""
            className="gal__box"
            style={{ ["--r" as string]: p.ratio }}
            initial={{ clipPath: revealed ? "inset(0% 0% 0% 0%)" : "inset(100% 0% 0% 0%)" }}
            whileInView={{ clipPath: "inset(0% 0% 0% 0%)" }}
            viewport={inView}
            transition={{ duration: dur.slow, ease, delay }}
          >
            <motion.div
              data-reveal=""
              className="gal__zoom"
              initial={{ scale: revealed ? 1 : 1.15 }}
              whileInView={{ scale: 1 }}
              viewport={inView}
              transition={{ duration: dur.slow + 0.3, ease, delay }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.src} alt={p.alt} loading="lazy" style={{ objectPosition: p.focus }} />
            </motion.div>
          </motion.div>
          <motion.figcaption
            data-reveal=""
            initial={revealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={inView}
            transition={{ duration: dur.base, ease, delay: delay + 0.35 }}
          >
            <span>
              <b>{view === "sheet" ? `Fr. ${p.n}` : p.n}</b> {p.title}
            </span>
            <span className="gal__kind cap">{p.kind}</span>
          </motion.figcaption>
        </figure>
      </motion.div>
    </motion.li>
  );
}
