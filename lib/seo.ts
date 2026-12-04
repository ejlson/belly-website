/** Search-engine data built from lib/site.ts: sitemap routes and the Restaurant JSON-LD. */
import { posts } from "./journal";
import { site } from "./site";

export const origin = "https://www.bellylondon.com";

/** Every top-level page, trailing slash included (next.config.mjs sets trailingSlash). */
export const staticRoutes = ["/", "/menu/", "/story/", "/gallery/", "/journal/", "/privacy/"] as const;

/** Absolute URLs for the sitemap: the pages, then one per journal post. */
export function sitemapUrls(): { url: string; lastModified?: string }[] {
  return [
    ...staticRoutes.map((r) => ({ url: origin + r })),
    ...posts.map((p) => ({ url: `${origin}/journal/${p.slug}/`, lastModified: p.date })),
  ];
}

const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
const DAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

/** "Wed – Fri" → ["Wednesday","Thursday","Friday"]; "Sat" → ["Saturday"]. */
export function expandDays(label: string): string[] {
  const parts = label.split(/\s*[-–—]\s*/).map((p) => DAY_SHORT.indexOf(p.trim() as (typeof DAY_SHORT)[number]));
  if (parts.some((i) => i < 0)) throw new Error(`Unknown day in "${label}"`);
  const [a, b = a] = parts;
  return DAY_NAMES.slice(a, b + 1);
}

/** "17:00 — 23:00" → ["17:00","23:00"]; "Closed" → null. */
export function parseTimes(time: string): [string, string] | null {
  const m = time.match(/(\d{2}:\d{2})\s*[-–—]\s*(\d{2}:\d{2})/);
  return m ? [m[1], m[2]] : null;
}

/** schema.org Restaurant, so search results can show the address, hours and phone. */
export function restaurantJsonLd(image: string) {
  const openingHoursSpecification = site.hours.flatMap((h) => {
    const t = parseTimes(h.time);
    return t ? [{ "@type": "OpeningHoursSpecification", dayOfWeek: expandDays(h.days), opens: t[0], closes: t[1] }] : [];
  });
  return {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: site.name,
    description: site.description,
    url: `${origin}/`,
    image: new URL(image, origin).href,
    telephone: `+44 ${site.phone.replace(/^0/, "")}`,
    email: site.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: site.address.line1,
      addressLocality: site.address.city,
      postalCode: site.address.postcode,
      addressCountry: "GB",
    },
    servesCuisine: ["French", "Filipino"],
    acceptsReservations: site.booking,
    hasMenu: `${origin}/menu/`,
    sameAs: [site.instagram],
    openingHoursSpecification,
  };
}
