"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

/**
 * Motion's useReducedMotion() is null on the server but true on the client's first render
 * for reduced-motion users, which makes the hydrated HTML disagree with the server's.
 * This returns false until after mount, then the real preference, so the first client
 * render always matches the static HTML. CSS (data-reveal rules in globals.css) keeps
 * reduced-motion visitors from ever seeing hidden content in that first frame.
 */
export function useReducedMotionSafe(): boolean {
  const reduced = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted && !!reduced;
}
