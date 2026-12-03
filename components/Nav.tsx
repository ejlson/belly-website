"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { img } from "@/lib/site";
import { useBooking } from "./Booking";

const links = [
  { label: "Menu", href: "/menu/" },
  { label: "Story", href: "/story/" },
  { label: "Gallery", href: "/gallery/" },
];

/**
 * Navbar 7 from the canvas: the small red logo top left; Menu, Story, Gallery and
 * Book ( . ) top right. Nothing else. On phones Book steps out, because the ( . ) badge
 * in the corner does the same job.
 */
export default function Nav() {
  const pathname = usePathname();
  const { open } = useBooking();
  const current = (href: string) => pathname === href || pathname === href.replace(/\/$/, "");

  return (
    <header className="nav">
      <Link href="/" className="nav__logo" aria-label="Belly, home" aria-current={pathname === "/" ? "page" : undefined}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={img.logo} alt="" width={92} height={23} />
      </Link>
      <nav aria-label="Main" className="nav__links">
        {links.map((l) => (
          <Link key={l.href} href={l.href} className="hover-line" aria-current={current(l.href) ? "page" : undefined}>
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
