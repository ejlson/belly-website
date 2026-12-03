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

/** Every image lives in public/img; one map so components never hard-code paths. */
export const img = {
  logo: "/img/belly-logo.png",
  logoWhite: "/img/belly-logo-white.png",
  michelin: "/img/michelin.png",
  poster: "/img/belly-hero-poster.jpg",
  bar: "/img/bar.jpg",
  caldereta: "/img/caldereta.jpg",
  cooking: "/img/cooking.jpg",
  fish: "/img/fish.jpg",
  kinilaw: "/img/kinilaw.jpg",
  martini: "/img/martini.jpg",
  omar: "/img/omar.jpg",
  room: "/img/room.jpg",
  saltsteak: "/img/saltsteak.jpg",
  scallops: "/img/scallops.jpg",
  tartare: "/img/tartare.jpg",
  tenderloin: "/img/tenderloin.jpg",
  wine: "/img/wine.jpg",
} as const;

export const film = "/video/belly-hero.mp4";

/** Small (426×640) copies the first-visit loader flicks through, in order; full-size files would cost ~2MB up front. */
export const loaderPhotos = ["kinilaw", "scallops", "caldereta", "tartare", "saltsteak", "tenderloin", "martini"].map(
  (n) => `/img/loader/${n}.jpg`,
);
