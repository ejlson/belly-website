"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { INTRO_EVENT, INTRO_KEY } from "@/lib/intro";
import { easeInOut } from "@/lib/motion";

/** True once the intro has finished, or when it was never going to play. */
export function introFinished(): boolean {
  return document.documentElement.dataset.intro !== "play";
}

/**
 * First visit of a session: the red ( . ) on paper, then the paper lifts away.
 * An inline script in the layout sets html[data-intro] before paint, so a returning
 * visitor never sees a flash of the loader (CSS hides it when data-intro="done").
 */
export default function Loader() {
  const [show, setShow] = useState(true);
  const finished = useRef(false);

  const finish = useCallback(() => {
    if (finished.current) return; // the timer and a click can both call this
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
    const t = window.setTimeout(finish, 1400);
    return () => window.clearTimeout(t);
  }, [finish]);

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
          <motion.span
            className="loader__mark"
            initial={{ opacity: 0, scale: 0.92, filter: "blur(12px)" }}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -40 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          >
            ( . )
          </motion.span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
