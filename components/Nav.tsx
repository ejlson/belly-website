"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { img } from "@/lib/site";
import { useBooking } from "./Booking";

const links = [
  { label: "Menu", href: "/menu/" },
  { label: "Story", href: "/story/" },
  { label: "Gallery", href: "/gallery/" },
  { label: "Journal", href: "/journal/" },
];

/**
 * Navbar 7 from the canvas: the small red logo top left; Menu, Story, Gallery, Journal and
 * Book ( . ) top right. Nothing else. On phones Book steps out, because the ( . ) badge
 * in the corner does the same job.
 *
 * It tucks away while you scroll down and comes back the moment you scroll up.
 */
export default function Nav() {
  const pathname = usePathname();
  const { open } = useBooking();
  const current = (href: string) => pathname === href || pathname === href.replace(/\/$/, "");
  // A page inside a section (a Journal post) marks that section's link, without claiming to be it.
  const ariaCurrent = (href: string) => (current(href) ? "page" : pathname.startsWith(href) ? "true" : undefined);
  const hidden = useHideOnScrollDown(pathname);

  return (
    <header className="nav" data-hidden={hidden}>
      <Link href="/" className="nav__logo" aria-label="Belly, home" aria-current={pathname === "/" ? "page" : undefined}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={img.logo} alt="" width={92} height={23} />
      </Link>
      <nav aria-label="Main" className="nav__links">
        {links.map((l) => (
          <Link key={l.href} href={l.href} className="hover-line" aria-current={ariaCurrent(l.href)}>
            {l.label}
          </Link>
        ))}
        <button type="button" className="nav__book" onClick={open}>
          Book <span aria-hidden="true">( . )</span>
        </button>
      </nav>
    </header>
  );
}

/** Small moves are ignored so trackpad jitter doesn't flicker the nav. */
const THRESHOLD = 6;

/** True while the page is being scrolled down (past the nav's own height); false on any scroll up. */
function useHideOnScrollDown(pathname: string): boolean {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    setHidden(false); // a new page starts with the nav showing
    let last = window.scrollY;
    const onScroll = () => {
      const y = Math.max(0, window.scrollY);
      if (y < 80) {
        setHidden(false);
      } else if (Math.abs(y - last) < THRESHOLD) {
        return; // don't move `last`, so slow scrolls still add up past the threshold
      } else {
        setHidden(y > last);
      }
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  return hidden;
}
