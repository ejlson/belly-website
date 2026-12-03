"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { INTRO_EVENT, INTRO_KEY } from "@/lib/intro";
import { ease, easeInOut } from "@/lib/motion";
import { loaderPhotos } from "@/lib/photos";
import { img } from "@/lib/site";

/** True once the intro has finished, or when it was never going to play. */
export function introFinished(): boolean {
  return document.documentElement.dataset.intro !== "play";
}

/** How long each photo leads before the next wipes over it, in ms: an easy speed-up into the logo. */
const BEATS = [280, 240, 210, 185, 165, 150, 140];
/** Longest we wait for the photos before flicking through whichever have arrived. */
const LOAD_WAIT = 700;
/** How long the logo holds before the paper lifts. */
const LOGO_HOLD = 700;

const sleep = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

/**
 * First visit of a session: food photos wipe up over one another in the middle of the paper,
 * speeding up, then the pile fades as the Belly logo rises in, and the paper lifts away.
 * An inline script in the layout sets html[data-intro] before paint, so a returning
 * visitor never sees a flash of the loader (CSS hides it when data-intro="done").
 */
export default function Loader() {
  const [show, setShow] = useState(true);
  // Photos shown so far. Each new one wipes in on top and the earlier ones stay underneath,
  // so a photo that takes a frame to paint shows the last one, never blank paper.
  const [shown, setShown] = useState<number[]>([]);
  const [logo, setLogo] = useState(false);
  // The photos only go in the DOM once we know the intro plays, so returning visitors never download them.
  const [playing, setPlaying] = useState(false);
  const finished = useRef(false);
  const photos = useRef<(HTMLImageElement | null)[]>([]);

  const finish = useCallback(() => {
    if (finished.current) return; // the sequence and a click can both call this
    finished.current = true;
    // Mark the intro over *before* telling anyone, so a LogoRise that mounts during the
    // exit animation sees it finished instead of waiting for an event that already fired.
    // "leaving" (not "done") keeps the loader rendered while the paper lifts away.
    document.documentElement.dataset.intro = "leaving";
    setShow(false);
    // The masthead starts its rise as the paper lifts, not after.
    window.dispatchEvent(new Event(INTRO_EVENT));
  }, []);

  useEffect(() => {
    if (document.documentElement.dataset.intro !== "play") {
      setShow(false);
      return;
    }
    try {
      sessionStorage.setItem(INTRO_KEY, "1");
    } catch {
      /* private mode: the intro simply plays again next time */
    }
    setPlaying(true);
  }, []);

  useEffect(() => {
    if (!playing) return;
    let cancelled = false;
    (async () => {
      const els = photos.current;
      // Give the photos a moment to arrive, then only show the ones that did: a blank frame
      // in the flicker looks broken, a shorter flicker does not.
      await Promise.race([Promise.all(els.map((el) => el?.decode().catch(() => {}))), sleep(LOAD_WAIT)]);
      const ready = els.flatMap((el, i) => (el?.complete && el.naturalWidth > 0 ? [i] : []));
      for (let n = 0; n < ready.length; n++) {
        if (cancelled || finished.current) return;
        setShown(ready.slice(0, n + 1));
        await sleep(BEATS[n] ?? BEATS[BEATS.length - 1]);
      }
      if (cancelled || finished.current) return;
      setLogo(true); // the pile fades out under the logo: a crossfade, no blank beat
      await sleep(LOGO_HOLD);
      if (!cancelled) finish();
    })();
    return () => {
      cancelled = true;
    };
  }, [playing, finish]);

  return (
    <AnimatePresence onExitComplete={() => (document.documentElement.dataset.intro = "done")}>
      {show && (
        <motion.div
          className="loader"
          aria-hidden="true"
          onClick={finish}
          initial={{ clipPath: "inset(0% 0% 0% 0%)" }}
          exit={{ clipPath: "inset(0% 0% 100% 0%)" }}
          transition={{ duration: 0.9, ease: easeInOut }}
        >
          <motion.div
            className="loader__photos"
            initial={{ opacity: 0, scale: 0.94 }}
            animate={logo ? { opacity: 0, scale: 0.96 } : shown.length ? { opacity: 1, scale: 1 } : undefined}
            transition={{ duration: logo ? 0.45 : 0.6, ease }}
          >
            {playing && loaderPhotos.map((p, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={`${i}-${p.src}`}
                ref={(el) => {
                  photos.current[i] = el;
                }}
                src={p.src}
                alt=""
                width={p.width}
                height={p.height}
                style={{ objectPosition: p.focus }}
                className="loader__photo"
                data-on={shown.includes(i) ? "" : undefined}
              />
            ))}
          </motion.div>
          {logo && (
            <motion.img
              src={img.logo}
              alt=""
              width={900}
              height={224}
              className="loader__logo"
              initial={{ opacity: 0, y: 18, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -40 }}
              transition={{ duration: 0.7, ease }}
            />
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
