/** Facts about the restaurant, in one place. Sources: bellylondon.com (footer, reservations, about). */
export const site = {
  name: "Belly Bistro",
  description:
    "A Michelin Selected French–Filipino bistro on Kentish Town Road, London. Wood-fire cooking, seasonal produce and natural wine.",
  address: { line1: "157 Kentish Town Road", city: "London", postcode: "NW1 8PD" },
  phone: "020 7424 9671",
  email: "belly@mgnhw.com",
  instagram: "https://www.instagram.com/belly_bistro/",
  booking:
    "https://www.opentable.co.uk/r/belly-reservations-london-2?restref=387702&lang=en-GB",
  // Footer hours on the current site. The reservations page disagrees (10pm close); see SPEC.md.
  hours: [
    { days: "Mon – Tue", time: "Closed" },
    { days: "Wed – Fri", time: "17:00 — 23:00" },
    { days: "Sat", time: "12:00 — 23:00" },
    { days: "Sun", time: "12:00 — 22:30" },
  ],
  lunch: "Lunch on Saturday and Sunday, 12:00 — 14:30",
} as const;

/**
 * The logos, and the film hero's film and poster (HeroSentence, not on a page
 * today). Every photo comes from the CMS: see lib/photos.ts.
 */
export const img = {
  logo: "/img/belly-logo.png",
  logoWhite: "/img/belly-logo-white.png",
  poster: "/img/belly-hero-poster.jpg",
} as const;

export const film = "/video/belly-hero.mp4";
