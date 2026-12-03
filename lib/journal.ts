import { img } from "./site";

export type JournalCategory = "Kitchen" | "Drinks" | "Wine" | "People" | "News";

export type Post = {
  slug: string;
  title: string;
  cat: JournalCategory;
  /** ISO date, YYYY-MM-DD. */
  date: string;
  /** One line under the title, on cards and the post page. */
  dek: string;
  img: string;
  alt: string;
  /** Paragraphs. Placeholder text is written in [square brackets] until the real piece exists. */
  body: string[];
  /** Pulled line set large, after the second paragraph. */
  pull?: string;
  /** Two photographs shown side by side after the body. */
  pair?: [{ src: string; alt: string }, { src: string; alt: string }];
};

/*
 * Stand-in posts, from canvas page "Journal (blog)". Only the Michelin date (30.01.2026),
 * the menu date (6.11.26) and the drinks-list date (29.04.26) are real; see SPEC.md.
 * Kept in any order here: `posts` below sorts them newest first.
 */
const all: Post[] = [
  {
    slug: "autumn-menu",
    title: "The autumn menu is here",
    cat: "Kitchen",
    date: "2026-11-06",
    dek: "A walk through the new menu, from the raw bar to the grill.",
    img: img.tartare,
    alt: "Steak tartare on potato rosti",
    body: [
      "Our new menu landed on 6 November. More from the grill as the evenings draw in, a few new things from the raw bar, and the dishes you keep asking for are still on it.",
      "[A walk through the menu, section by section.]",
    ],
  },
  {
    slug: "how-we-cook-a-steak",
    title: "Salt, fire, rest: how we cook a steak",
    cat: "Kitchen",
    date: "2026-07-18",
    dek: "Three steps between the butcher and your plate.",
    img: img.saltsteak,
    alt: "The chef salting a steak at the pass",
    body: [
      "Good steak is mostly patience. It is seasoned well ahead, cooked hard over the grill, and left to rest before it is sliced.",
      "[The cuts we buy, how long each one rests, and what to order it with.]",
    ],
  },
  {
    slug: "kinilaw-explained",
    title: "Kinilaw, explained",
    cat: "Kitchen",
    date: "2026-05-22",
    dek: "The Filipino way with raw fish, vinegar and citrus, and how it ended up next to the steak frites.",
    img: img.kinilaw,
    alt: "Ikijime trout kinilaw",
    body: [
      "Kinilaw is one of the oldest dishes in the Philippines: raw fish, cut and dressed in vinegar just before it is eaten. The acid firms the flesh and turns it opaque at the edges, while the middle stays soft.",
      "Every island has its own version. Some use coconut vinegar, some cane vinegar, some the juice of calamansi. Ginger, red onion and chilli are close to universal. In some places a spoon of coconut milk goes in at the end to round it off.",
      "At Belly we make it with ikijime trout, a fish killed and bled with care so the flesh stays clean and firm. It sits on the menu beside the bistro classics, which is exactly the point: the same table, two kitchens.",
      "[The rest of the piece: how the kitchen dresses it, what to drink with it, and a short version to make at home.]",
    ],
    pull: "The acid does the cooking. The rest is timing.",
    pair: [
      { src: img.cooking, alt: "Cooking over the open grill" },
      { src: img.fish, alt: "Grilled fish of the day" },
    ],
  },
  {
    slug: "spring-drinks-list",
    title: "A new drinks list for spring",
    cat: "Drinks",
    date: "2026-04-29",
    dek: "What is new behind the bar, coconut espresso martini included.",
    img: img.martini,
    alt: "A coconut espresso martini at the bar",
    body: [
      "The bar has a new list. The coconut espresso martini stays, and there are new cocktails to sit beside it.",
      "[The new drinks, one by one, and who made them.]",
    ],
  },
  {
    slug: "seafood-caldereta",
    title: "Inside the seafood caldereta",
    cat: "Kitchen",
    date: "2026-04-02",
    dek: "Clams, mussels and squid in a stew built for sharing.",
    img: img.caldereta,
    alt: "Seafood caldereta with clams, mussels and squid",
    body: [
      "Caldereta is a Filipino stew, usually made with goat or beef. Ours is all seafood: clams, mussels and squid, made for the middle of the table.",
      "[Where the recipe comes from and how the kitchen builds it.]",
    ],
  },
  {
    slug: "natural-wine-list",
    title: "Reading the natural wine list",
    cat: "Wine",
    date: "2026-03-06",
    dek: "How to find a bottle you will like, even if you have never heard of it.",
    img: img.wine,
    alt: "Tasting red wine at the bar",
    body: [
      "Our list is short and mostly natural. Most of the names will be new to you, and that is fine: tell us what you usually like and we will find the nearest thing.",
      "[A few bottles from the list and what to eat with them.]",
    ],
  },
  {
    slug: "omar-shah-on-belly",
    title: "Omar Shah on why Belly",
    cat: "People",
    date: "2026-02-14",
    dek: "Our founder on bistros, steak and the food he grew up with.",
    img: img.omar,
    alt: "Omar Shah, founder of Belly, in a white shirt and a striped apron",
    body: [
      "Belly is the latest from the Maginhawa Group, founded by Omar Shah. It brings his love for classic bistros and good steak together with the food of the Philippines.",
      "[The interview.]",
    ],
  },
  {
    slug: "michelin-guide-2026",
    title: "Belly enters the MICHELIN Guide",
    cat: "News",
    date: "2026-01-30",
    dek: "Michelin Selected 2026. Thank you to everyone who has eaten with us.",
    img: img.room,
    alt: "The dining room under the chandelier, white tablecloths and red candles",
    body: [
      "The MICHELIN Guide has named Belly a Selected restaurant for 2026. Thank you to the kitchen, the floor, and everyone who has booked a table with us.",
    ],
  },
];

/** Every post, newest first. */
export const posts: Post[] = [...all].sort((a, b) => b.date.localeCompare(a.date));

/** "2026-05-22" → "22.05.2026", the way dates are written across the site. */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}

export function getPost(slug: string): Post | undefined {
  return posts.find((p) => p.slug === slug);
}

/** The `count` posts after this one, wrapping round to the newest. */
export function morePosts(slug: string, count = 3): Post[] {
  const i = posts.findIndex((p) => p.slug === slug);
  const out: Post[] = [];
  for (let k = 1; out.length < Math.min(count, posts.length - 1); k++) out.push(posts[(i + k) % posts.length]);
  return out;
}
