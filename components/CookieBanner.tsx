"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  analyticsConfigured,
  configuredCategories,
  marketingConfigured,
  needsAsking,
  NO_CONSENT,
  readConsent,
  readDismissed,
  setConsent,
  setDismissed,
  subscribeConsent,
  type ConsentRecord,
} from "@/lib/consent";

/**
 * The cookie banner: a frosted card bottom left (a full-width sheet on phones). It sits outside
 * BookingProvider so the booking panel's inert wrapper doesn't swallow it; while the panel is open
 * CSS hides it (see .cookie in globals.css).
 *
 * Accept and Decline must stay the same pill at the same width: refusing has to be as easy as
 * accepting. Only Preferences/Save, which isn't an answer, gets the outlined style.
 */
export default function CookieBanner() {
  const [consent, setLocal] = useState<ConsentRecord | null>(null);
  const [dismissed, setLocalDismissed] = useState(false);
  const [ready, setReady] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);
  // Unticked to start: a pre-ticked box is not consent, so Save with nothing ticked is a refusal.
  const [analyticsOn, setAnalyticsOn] = useState(false);
  const [marketingOn, setMarketingOn] = useState(false);

  useEffect(() => {
    const existing = readConsent();
    setLocal(existing);
    setLocalDismissed(readDismissed());
    // Asked again about a new purpose: show the earlier answers, so keeping them takes no re-ticking.
    if (existing) {
      setAnalyticsOn(existing.analytics);
      setMarketingOn(existing.marketing);
      setShowPrefs(true);
    }
    setReady(true);
    return subscribeConsent((v) => {
      setLocal(v);
      setLocalDismissed(readDismissed());
    });
  }, []);

  const visible = ready && !dismissed && needsAsking(consent);

  // Publishes the strip the card covers (height + gap to the bottom) as --consent-h on <html>,
  // so the ( . ) booking badge can sit above the sheet on phones. Removed when the card goes.
  const cardRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const root = document.documentElement;
    const card = cardRef.current;
    if (!visible || !card) {
      root.style.removeProperty("--consent-h");
      return;
    }
    // offsetHeight and the CSS bottom offset ignore transforms, so this is right even while the
    // cookie-rise animation still has the card 12px low (getBoundingClientRect would not be).
    const publish = () => {
      const bottom = parseFloat(getComputedStyle(card).bottom) || 0;
      root.style.setProperty("--consent-h", `${Math.ceil(card.offsetHeight + bottom)}px`);
    };
    publish();
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(publish);
    ro?.observe(card);
    window.addEventListener("resize", publish);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", publish);
      root.style.removeProperty("--consent-h");
    };
  }, [visible, showPrefs]);

  if (!visible) return null;

  // The × writes no consent, only a session note that this visitor has been asked.
  const close = () => {
    setDismissed();
    setLocalDismissed(true);
  };
  // Accept grants every purpose that exists, not a hard-coded pair.
  const acceptAll = () => setConsent({ analytics: analyticsConfigured, marketing: marketingConfigured });
  const save = () =>
    setConsent({ analytics: analyticsConfigured && analyticsOn, marketing: marketingConfigured && marketingOn });

  return (
    <aside ref={cardRef} className="cookie" role="region" aria-label="Cookie choices">
      <button type="button" className="cookie__close" onClick={close} aria-label="Close without accepting">
        <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
          <path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </button>

      <p className="cookie__text">
        We use cookies to measure how this site is used, only if you agree. We do not use them for advertising.{" "}
        {/* No prefetch: the banner is on every page and the link is rarely followed. */}
        <Link className="cookie__link" href="/privacy/" prefetch={false}>
          Privacy notice
        </Link>
      </p>

      {showPrefs && (
        <div className="cookie__prefs">
          <div className="cookie__pref">
            <label className="cookie__row">
              <input
                type="checkbox"
                className="cookie__box"
                checked={marketingOn}
                disabled={!marketingConfigured}
                onChange={(e) => setMarketingOn(e.target.checked)}
              />
              <span className="cookie__name">Marketing</span>
            </label>
            <span className="cookie__note">
              {marketingConfigured
                ? "Allows storage related to advertising."
                : "Not used on this site. We run no advertising or marketing cookies."}
            </span>
          </div>
          <div className="cookie__pref">
            <label className="cookie__row">
              <input
                type="checkbox"
                className="cookie__box"
                checked={analyticsOn}
                disabled={!analyticsConfigured}
                onChange={(e) => setAnalyticsOn(e.target.checked)}
              />
              <span className="cookie__name">Analytics</span>
            </label>
            <span className="cookie__note">
              {analyticsConfigured ? "Allows storage related to analytics (e.g., visit durations)." : "Not used on this site."}
            </span>
          </div>
        </div>
      )}

      {/* Three equal tracks, so Accept and Decline are the same size as well as the same style. */}
      <div className="cookie__actions">
        <button type="button" className="cookie__btn" onClick={acceptAll}>
          Accept
        </button>
        <button type="button" className="cookie__btn" onClick={() => setConsent(NO_CONSENT)}>
          Decline
        </button>
        <button
          type="button"
          className="cookie__btn cookie__btn--outline"
          onClick={() => (showPrefs ? save() : setShowPrefs(true))}
          aria-expanded={showPrefs ? undefined : false}
        >
          {showPrefs ? "Save" : "Preferences"}
        </button>
      </div>
    </aside>
  );
}

/**
 * The withdrawal control on the privacy page: withdrawing must be as easy as agreeing, so it lives
 * somewhere permanent. Turning analytics off stops further measurement at once (GoogleTag listens
 * to the same store) and expires the GA cookies already set for this site (see stopGtag).
 */
export function ConsentControl() {
  const [consent, setLocal] = useState<ConsentRecord | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setLocal(readConsent());
    setReady(true);
    return subscribeConsent(setLocal);
  }, []);

  const current = consent ?? NO_CONSENT;
  const flip = (key: "analytics" | "marketing", value: boolean) => setConsent({ ...current, [key]: value });
  const rows = configuredCategories().map((key) => ({ key, label: key === "analytics" ? "Analytics" : "Marketing" }));

  return (
    <div className="consent">
      {rows.map((r) => (
        <div key={r.key} className="consent__row">
          <p className="consent__state">
            {!ready
              ? `${r.label}: checking…`
              : consent === null
                ? `${r.label}: off. You have not made a choice yet.`
                : `${r.label}: ${current[r.key] ? "on" : "off"} for this browser.`}
          </p>
          <div className="consent__actions">
            <button
              type="button"
              className="cookie__btn"
              onClick={() => flip(r.key, false)}
              disabled={!ready || (consent !== null && !current[r.key])}
            >
              Turn off
            </button>
            <button
              type="button"
              className="cookie__btn"
              onClick={() => flip(r.key, true)}
              disabled={!ready || current[r.key]}
            >
              Turn on
            </button>
          </div>
        </div>
      ))}
      <p className="consent__note">
        Turning analytics off stops further measurement straight away and removes the Google Analytics cookies this
        site has set.
      </p>
    </div>
  );
}
