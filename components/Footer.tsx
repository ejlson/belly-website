"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import BellyMark from "./BellyMark";
import { useBooking } from "./Booking";
import { companyLine, footerLegal, footerPages as pages, telHref } from "@/lib/footer";
import { site } from "@/lib/site";
import Wordmark from "./Wordmark";

/**
 * A quiet index on a paper panel: pages and contact details in two columns, the red BELLY
 * logo bottom-left and a small ( . ) bottom-right that breathes and leans toward the cursor.
 */
export default function Footer() {
  const { open } = useBooking();
  const tel = telHref(site.phone);
  const company = companyLine(site.company);
  const creditRef = useRef<HTMLDivElement>(null);

  // The fixed "Book ( . )" corner badge would sit on the footer's own ( . ); hide it only while
  // the bottom row (where they would collide) is on screen.
  useEffect(() => {
    const el = creditRef.current;
    if (!el) return;
    const root = document.documentElement;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) root.dataset.footer = "in";
      else delete root.dataset.footer;
    });
    io.observe(el);
    return () => { io.disconnect(); delete root.dataset.footer; };
  }, []);

  return (
    <div className="footer-wrap">
      <footer className="footer">
        <div className="footer__grid">
          <nav aria-label="Footer" className="footer__col footer__col--pages">
            <p className="footer__head">Visit</p>
            <ul className="footer__list">
              {pages.map((p) => (
                <li key={p.href}><Link href={p.href}>{p.label}</Link></li>
              ))}
              <li><button type="button" onClick={open}>Reservations</button></li>
            </ul>
          </nav>
          <div className="footer__col footer__col--contact">
            <p className="footer__head">Contact</p>
            <ul className="footer__list">
              <li><a href={`mailto:${site.email}`}>{site.email}</a></li>
              <li><a href={tel}>{site.phone}</a></li>
              <li><a href={site.instagram} target="_blank" rel="noopener noreferrer">Instagram @belly_bistro</a></li>
              <li>{site.address.line1}</li>
              <li>{site.address.city} {site.address.postcode}</li>
            </ul>
          </div>
          <p className="footer__logo">
            <Wordmark label="Belly" />
          </p>
          <div className="footer__credit" ref={creditRef}>
            <p>A Maginhawa Group<br />restaurant</p>
            <BellyMark className="footer__mark" />
          </div>
          <p className="footer__legal">
            {company ? <span>{company}</span> : null}
            {footerLegal.map((l) => (
              <Link key={l.href} href={l.href}>{l.label}</Link>
            ))}
          </p>
        </div>
      </footer>
    </div>
  );
}
