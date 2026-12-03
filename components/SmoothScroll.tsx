"use client";

import Lenis from "lenis";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect } from "react";
import { createScrollMemory } from "@/lib/scrollMemory";

let lenis: Lenis | null = null;

/** The running Lenis instance, or null when smooth scrolling is off (reduced motion). */
export function getLenis(): Lenis | null {
  return lenis;
}

const memory = createScrollMemory();
/** One key per history entry we can tell apart: path, query and #section. */
const entryKey = () => window.location.pathname + window.location.search + window.location.hash;
const pageOf = (key: string) => key.split("#")[0];
/** The entry whose scroll position we're recording. Only moves on once its page is placed. */
let current = "";
/** Set by back/forward to another page: which entry we're returning to and where it was. */
let restoreTo: { key: string; y: number | undefined } | null = null;

function place(y: number) {
  if (lenis) {
    lenis.resize(); // a new page has a new height; Lenis would clamp to the old one
    lenis.scrollTo(y, { immediate: true, force: true });
  } else {
    window.scrollTo(0, y);
  }
}

/** Where the URL's #section sits, clearing the sticky nav via its scroll-margin-top. */
function hashTop(): number | undefined {
  const id = decodeURIComponent(window.location.hash.slice(1));
  const el = id ? document.getElementById(id) : null;
  if (!el) return undefined;
  const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
  return el.getBoundingClientRect().top + window.scrollY - margin;
}

/** Back/forward landing: the saved position, else the #section, else the top. */
function restore(y: number | undefined) {
  place(y ?? hashTop() ?? 0);
}

/** Smooth, weighted scrolling for the whole site. Off for people who ask for reduced motion. */
export default function SmoothScroll() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const instance = new Lenis({
      duration: 1.15,
      easing: (t) => 1 - Math.pow(1 - t, 4),
      smoothWheel: true,
      anchors: { offset: -80 },
    });
    lenis = instance;
    let frame = requestAnimationFrame(function loop(time) {
      instance.raf(time);
      frame = requestAnimationFrame(loop);
    });
    return () => {
      cancelAnimationFrame(frame);
      instance.destroy();
      lenis = null;
    };
  }, []);

  // Back/forward memory. The browser's own restoration runs before Next swaps the page in,
  // so it lands on the wrong content; we do it ourselves once the page is there.
  useEffect(() => {
    history.scrollRestoration = "manual";
    current = entryKey();
    // Only record while the URL still matches the entry on screen: the old page's last
    // scroll events (clamping as it unmounts) must not overwrite the next entry's position.
    const onScroll = () => {
      if (entryKey() === current) memory.save(current, window.scrollY);
    };
    // A plain <a href="#wine"> adds an entry without a popstate: record under the new key.
    const onHashChange = () => {
      current = entryKey();
    };
    // The browser has already changed the URL; Next hasn't rendered yet.
    const onPop = () => {
      const key = entryKey();
      if (pageOf(key) === pageOf(current)) {
        // Same page (in-page #links, or a back-then-forward that ends where it started):
        // nothing re-renders, so place it now.
        restoreTo = null;
        current = key;
        restore(memory.get(key));
      } else {
        restoreTo = { key, y: memory.get(key) };
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("hashchange", onHashChange);
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("hashchange", onHashChange);
      window.removeEventListener("popstate", onPop);
    };
  }, []);

  // A new page starts at the top, unless the URL asks for a section (Next scrolls to it) or
  // we're going back to it. Layout effect, so it's placed before the first paint.
  useLayoutEffect(() => {
    const r = restoreTo;
    restoreTo = null; // always: a pop Next ignored must not leak into a later navigation
    if (r && r.key === entryKey()) restore(r.y);
    else if (!window.location.hash) place(0);
    current = entryKey();
  }, [pathname]);

  return null;
}
