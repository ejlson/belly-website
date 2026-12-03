"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { easeSoft } from "@/lib/motion";

declare global {
  interface Window {
    __bellyMounted?: boolean;
  }
}

const DURATION = 700; // ms
const RISE = 12; // px
const EASING = `cubic-bezier(${easeSoft.join(", ")})`;

// Next pushes the new URL after the new page mounts, so location.hash can't tell us yet that
// a link points at a #section. Note it from the click instead (capture phase, before Next).
let toSection = false;
if (typeof document !== "undefined") {
  document.addEventListener(
    "click",
    (e) => {
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      toSection = !!a && new URL(a.href, window.location.href).hash !== "";
    },
    true,
  );
}

/**
 * Page transitions: fade & rise. Next remounts a template on every navigation, so the new
 * page fades up from the paper. The first page load gets the intro loader instead, so this
 * only runs once the site has already mounted.
 *
 * It runs through the Web Animations API on opacity and transform only, so the browser
 * composites it off the main thread and it stays smooth while the new page renders.
 * With no fill, nothing is left on the element afterwards: no transform to trap fixed children.
 */
export default function Template({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  // Read once per mount; false on the server and on first hydration, so markup matches.
  const [navigated] = useState(() => typeof window !== "undefined" && window.__bellyMounted === true);

  useEffect(() => {
    window.__bellyMounted = true;
  }, []);

  // Layout effect: starts before the first paint, so the page never flashes in un-faded.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!navigated || reduced || !el) return;
    // A #section link scrolls to a measured position, so a moving page would land it off by
    // the rise; fade only. location.hash covers back/forward, where the URL is already set.
    const rise = !toSection && !window.location.hash;
    toSection = false;
    const a = el.animate(
      [
        { opacity: 0, transform: rise ? `translateY(${RISE}px)` : "none" },
        { opacity: 1, transform: "none" },
      ],
      { duration: DURATION, easing: EASING },
    );
    return () => a.cancel();
  }, [navigated, reduced]);

  return <div ref={ref}>{children}</div>;
}
