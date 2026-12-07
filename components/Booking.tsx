"use client";

import { AnimatePresence, motion } from "motion/react";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { photo } from "@/lib/photos";
import { site } from "@/lib/site";
import { ease } from "@/lib/motion";
import { getLenis } from "./SmoothScroll";

const BookingContext = createContext<{ open: () => void }>({ open: () => {} });

/** Opens the reservations panel from anywhere (nav, badge, buttons). */
export function useBooking() {
  return useContext(BookingContext);
}

export function BookingProvider({ children }: { children: ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const returnFocus = useRef<HTMLElement | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const open = useCallback(() => {
    returnFocus.current = document.activeElement as HTMLElement | null;
    setOpen(true);
  }, []);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!isOpen) return;
    const root = document.documentElement;
    // Lets CSS outside this provider react (the cookie banner hides), without relying on :has().
    root.setAttribute("data-booking-open", "");
    getLenis()?.stop();
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      root.removeAttribute("data-booking-open");
      window.removeEventListener("keydown", onKey);
      getLenis()?.start();
      returnFocus.current?.focus();
    };
  }, [isOpen]);

  return (
    <BookingContext.Provider value={{ open }}>
      {/* While the panel is open, everything behind it is inert: Tab and screen readers stay in the dialog. */}
      <div inert={isOpen}>
        {children}
      </div>

      <button type="button" className="badge" onClick={open} aria-label="Book a table" inert={isOpen}>
        <span className="badge__label" aria-hidden="true">Book a table</span>
        <span className="badge__mark" aria-hidden="true">( . )</span>
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              key="scrim"
              className="panel-scrim"
              onClick={close}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
            />
            <motion.aside
              key="panel"
              className="panel"
              role="dialog"
              aria-modal="true"
              // Lenis is stopped while the panel is open; this lets the panel itself still scroll.
              data-lenis-prevent=""
              aria-labelledby="book-h"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.7, ease }}
            >
              <button ref={closeRef} type="button" className="panel__close" onClick={close}>Close</button>
              <h2 id="book-h" style={{ margin: "40px 0 0", font: "inherit" }}>Reservations</h2>
              <p style={{ margin: 0, fontSize: 15 }}>Book a table online. For 7 or more, email us and we’ll set something up.</p>
              <a className="ul" href={site.booking} target="_blank" rel="noopener noreferrer" style={{ minHeight: 44, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                Book online
              </a>
              <p className="soft" style={{ margin: 0, fontSize: 15 }}>
                {site.email}
                <br />
                {site.phone}
              </p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.bookingPhoto.src} alt={photo.bookingPhoto.alt} style={{ objectPosition: photo.bookingPhoto.focus }} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </BookingContext.Provider>
  );
}
