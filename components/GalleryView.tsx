"use client";

import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { useState } from "react";
import { collageHeight, photos } from "@/lib/gallery";
import { img } from "@/lib/site";
import { dur, ease, inView } from "@/lib/motion";

type View = "collage" | "sheet";

/*
 * Layout icons in the manner of SF Symbols: a 24-unit grid, 1.6 strokes with round joins,
 * softly rounded corners, and a filled variant for the one that is selected.
 */
function CollageIcon({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" data-filled={filled}>
      <rect x="2.8" y="3.8" width="9.4" height="6.6" rx="1.8" />
      <rect x="15" y="2.8" width="6.2" height="8.6" rx="1.8" />
      <rect x="6.6" y="13.4" width="6.2" height="7.8" rx="1.8" />
      <rect x="15.6" y="14.6" width="5.6" height="4.6" rx="1.6" />
    </svg>
  );
}

function SheetIcon({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" data-filled={filled}>
      {[2.8, 9.6, 16.4].flatMap((y) =>
        [2.8, 9.6, 16.4].map((x) => <rect key={`${x}-${y}`} x={x} y={y} width="4.8" height="4.8" rx="1.4" />),
      )}
    </svg>
  );
}

const views: { id: View; label: string; Icon: (p: { filled: boolean }) => React.JSX.Element }[] = [
  { id: "collage", label: "Collage", Icon: CollageIcon },
  { id: "sheet", label: "Contact sheet", Icon: SheetIcon },
];

/** Same spring-free ease as everything else, a touch slower so the rearrangement reads. */
const relayout = { duration: dur.slow, ease };

/**
 * The thirteen photographs, two ways. "Collage" scatters them off-grid over the faded
 * wordmark (Gallery 3 on the canvas); "Contact sheet" lines them up as equal frames
 * (Gallery 4). Switching moves every photograph from one layout to the other.
 */
export default function GalleryView() {
  const [view, setView] = useState<View>("collage");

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
                onClick={() => setView(v.id)}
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

      <section aria-label="Photographs" className={`gal pad gal--${view}`}>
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

        <ul className="gal__list" style={{ ["--gal-h" as string]: `${collageHeight}cqw` }}>
          {photos.map((p, i) => (
            <motion.li
              key={p.n}
              layout
              transition={relayout}
              className="gal__item"
              style={{
                ["--l" as string]: `${p.at.left}%`,
                ["--t" as string]: `${p.at.top}cqw`,
                ["--w" as string]: `${p.at.width}%`,
              }}
            >
              <motion.figure
                data-reveal=""
                className="gal__fig"
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={inView}
                transition={{ duration: dur.base, ease, delay: (i % 4) * 0.06 }}
              >
                <motion.div
                  layout
                  transition={relayout}
                  className="gal__box"
                  style={{ ["--r" as string]: p.ratio }}
                >
                  {/* layout on the img too, so Motion counter-scales it and the photo never squashes. */}
                  <motion.img layout transition={relayout} src={p.src} alt={p.alt} loading="lazy" />
                </motion.div>
                <motion.figcaption layout="position" transition={relayout}>
                  <span>
                    <b>{view === "sheet" ? `Fr. ${p.n}` : p.n}</b> {p.title}
                  </span>
                  <span className="gal__kind cap">{p.kind}</span>
                </motion.figcaption>
              </motion.figure>
            </motion.li>
          ))}
        </ul>
      </section>
    </LayoutGroup>
  );
}
