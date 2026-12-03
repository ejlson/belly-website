/**
 * The Journal: posts tagged "belly" in the Maginhawa Group's shared Sanity CMS.
 * `npm run pull-cms` (scripts/pull-cms.mjs, also run by `npm run build`)
 * refreshes lib/journal.snapshot.json and the photos in public/cms/.
 *
 * Three kinds of post, as in the Studio:
 * - "ours":  written by us, printed in full on its own page
 * - "press": another publication wrote about us; the page gives our summary
 *            and links to the article rather than copying it
 * - "link":  our story published somewhere else; the page links out to it
 */
import snapshot from "./journal.snapshot.json";

export type Kind = "ours" | "press" | "link";

/** One block of a post's text. */
export type Block =
  | { t: "p" | "h"; text: string }
  | { t: "li"; list: "bullet" | "number"; text: string }
  | { t: "pull"; text: string; who?: string }
  | { t: "img"; src: string; width: number; height: number; alt: string; caption?: string }
  | { t: "video"; id: string; title: string };

type SnapshotPost = {
  kind: string;
  slug: string;
  title: string;
  date: string;
  summary: string;
  category: string | null;
  author: string | null;
  url: string | null;
  outlet: string | null;
  image: { src: string; width: number; height: number; alt: string };
  body: Block[];
};

export type Post = {
  slug: string;
  kind: Kind;
  title: string;
  /** Small label over the headline: the publication for press, the category for our posts. */
  label: string;
  /** ISO date, YYYY-MM-DD. */
  date: string;
  /** One line under the title, on cards and the post page: the CMS summary. */
  dek: string;
  img: string;
  /** Empty when the editor left the photo undescribed; the photo is then treated as decorative. */
  alt: string;
  body: Block[];
  /** Where the full story lives, for press and link posts. */
  link?: { href: string; text: string };
};

function shape(p: SnapshotPost): Post {
  const kind = p.kind as Kind;
  const link =
    kind === "press"
      ? { href: p.url!, text: `Read the article in ${p.outlet}` }
      : kind === "link"
        ? { href: p.url!, text: "Read the full story" }
        : undefined;
  return {
    slug: p.slug,
    kind,
    title: p.title,
    label: kind === "press" ? p.outlet! : (p.category ?? (kind === "link" ? "Elsewhere" : "Journal")),
    date: p.date,
    dek: p.summary,
    img: p.image.src,
    alt: p.image.alt,
    body: p.body,
    ...(link ? { link } : {}),
  };
}

/** Every post, newest first; posts on the same day keep the CMS order. */
export const posts: Post[] = (snapshot.posts as SnapshotPost[])
  .map(shape)
  .sort((a, b) => b.date.localeCompare(a.date));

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
