"use client";

import { AnimatePresence, motion, useMotionValue, useSpring } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { img } from "@/lib/site";
import { ease } from "@/lib/motion";

const items = [
  { label: "Food", href: "/menu/", src: img.caldereta, alt: "Seafood caldereta" },
  { label: "Drinks", href: "/menu/#drinks", src: img.martini, alt: "A coconut espresso martini" },
  { label: "Wine", href: "/menu/#wine", src: img.wine, alt: "Tasting red wine at the bar" },
];

/** "Our menus" as three big links; on a mouse, a photo of each follows the pointer while you hover. */
export default function MenusIndex() {
  const [active, setActive] = useState<number | null>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 260, damping: 30 });
  const sy = useSpring(y, { stiffness: 260, damping: 30 });

  return (
    <>
      <ul
        className="menus__list"
        onPointerMove={(e) => {
          x.set(e.clientX + 24);
          y.set(e.clientY - 150);
        }}
        onPointerLeave={() => setActive(null)}
      >
        {items.map((it, i) => (
          <li key={it.label}>
            <Link href={it.href} onPointerEnter={() => setActive(i)} onFocus={() => setActive(null)}>
              {it.label}
            </Link>
          </li>
        ))}
      </ul>
      <AnimatePresence>
        {active !== null && (
          <motion.div
            className="menus__preview"
            aria-hidden="true"
            style={{ x: sx, y: sy }}
            initial={{ opacity: 0, scale: 0.85, clipPath: "inset(100% 0% 0% 0%)" }}
            animate={{ opacity: 1, scale: 1, clipPath: "inset(0% 0% 0% 0%)" }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.5, ease }}
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.img
                key={items[active].src}
                src={items[active].src}
                alt=""
                initial={{ y: "100%" }}
                animate={{ y: "0%" }}
                exit={{ y: "-100%" }}
                transition={{ duration: 0.6, ease }}
              />
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
