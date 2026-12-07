"use client";

import Script from "next/script";
import { useEffect, useState } from "react";
import { GA_ID, readConsent, subscribeConsent, type ConsentRecord } from "@/lib/consent";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    // Google's opt-out switch for one measurement ID.
    [key: `ga-disable-${string}`]: boolean;
  }
}

/**
 * Google Analytics 4, only after the visitor accepts analytics. Without consent nothing is
 * requested from Google at all (PECR wants consent before anything is written to the device),
 * rather than loading the tag with Consent Mode switched off. Consent Mode still starts at
 * "denied" so that any Google product added here later starts off too.
 *
 * Page views: `config` sends the first one (send_page_view defaults to true), and GA4's Enhanced
 * Measurement setting "Page changes based on browser history events" (on by default) counts each
 * client-side navigation. No page_view is sent by hand, so nothing is counted twice. If that
 * setting is turned off in GA, client-side page changes stop being counted.
 */
export function startGtag(): void {
  const w = window;
  w[`ga-disable-${GA_ID}`] = false;
  if (typeof w.gtag === "function") {
    // Turned back on after a withdrawal in the same visit: the tag is already loaded and configured.
    // No second `config`, which would send another page_view for the same page.
    w.gtag("consent", "update", { analytics_storage: "granted" });
    return;
  }
  w.dataLayer = w.dataLayer || [];
  // gtag.js reads `arguments` objects off the dataLayer, not arrays, so this can't be a rest parameter.
  w.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer!.push(arguments);
  };
  w.gtag("js", new Date());
  w.gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "denied",
  });
  w.gtag("consent", "update", { analytics_storage: "granted" });
  // Sends the first page_view; Enhanced Measurement counts client navigations after it.
  // Google Signals and ad personalisation are off, as the privacy notice says.
  w.gtag("config", GA_ID, { allow_google_signals: false, allow_ad_personalization_signals: false });
}

/** The first-party cookies GA4 sets for this measurement ID. */
export function gaCookieNames(): string[] {
  return ["_ga", `_ga_${GA_ID.replace(/^G-/, "")}`];
}

/**
 * Expires the GA cookies for this site. GA writes them on the widest domain it can, so each is
 * expired with no domain, then on the hostname and every parent domain (the browser ignores the
 * ones it could never have set).
 */
export function clearGaCookies(): void {
  const parts = window.location.hostname.split(".");
  const domains = parts.slice(0, -1).map((_, i) => parts.slice(i).join("."));
  for (const name of gaCookieNames()) {
    document.cookie = `${name}=; Max-Age=0; path=/`;
    for (const d of domains) document.cookie = `${name}=; Max-Age=0; path=/; domain=.${d}`;
  }
}

/**
 * Withdrawal. Unmounting the <Script> can't unload gtag.js, so tell it consent is denied and set
 * Google's documented opt-out flag, which stops it sending anything for the rest of the visit.
 * Then expire the GA cookies already set for this site.
 *
 * Only acts if gtag was started in this page: the first render always has analytics off (storage
 * isn't read yet), and clearing then would wipe a consenting visitor's _ga on every load.
 */
export function stopGtag(): void {
  const w = window;
  if (typeof w.gtag !== "function") return;
  w.gtag("consent", "update", { analytics_storage: "denied" });
  w[`ga-disable-${GA_ID}`] = true;
  clearGaCookies();
}

export default function GoogleTag() {
  // Off until the effect has read storage, so the static HTML and the first client render match.
  const [analytics, setAnalytics] = useState(false);

  useEffect(() => {
    const sync = (r: ConsentRecord | null) => setAnalytics(r?.analytics === true);
    sync(readConsent());
    return subscribeConsent(sync);
  }, []);

  useEffect(() => {
    if (analytics) startGtag();
    else stopGtag();
  }, [analytics]);

  if (!analytics) return null;
  return <Script id="ga4" strategy="afterInteractive" src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} />;
}
