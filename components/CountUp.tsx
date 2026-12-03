"use client";

import { animate, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { formatPrice } from "@/lib/menu";

/** A price that counts up from zero the first time it scrolls into view. */
export default function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(formatPrice(value)); // the real price is in the HTML from the start

  useEffect(() => {
    if (!seen || reduced) return;
    const controls = animate(0, value, {
      duration: 1.1,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setShown(Number.isInteger(value) ? String(Math.round(v)) : v.toFixed(2)),
    });
    return () => controls.stop();
  }, [seen, reduced, value]);

  return (
    <span ref={ref} className="dish__price" aria-label={`£${formatPrice(value)}`}>
      {shown}
    </span>
  );
}
