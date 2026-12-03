/**
 * Every photo on the site, from "Belly – site photos" in the Maginhawa Group's
 * shared Sanity CMS. `npm run pull-cms` (scripts/pull-cms.mjs, also run by
 * `npm run build`) refreshes lib/photos.snapshot.json and the files in
 * public/cms/.
 *
 * A spot is a place on a page, not a photo: the editor can put the same photo
 * in two spots or change one without the other. `focus` is the editor's
 * hotspot as a CSS object-position; frames crop with object-fit: cover, so
 * set it on the <img> and the chosen point stays in view at every size.
 *
 * Only the film hero's poster stays in public/img and its film in public/video
 * (lib/site.ts); the logo is live text (components/Wordmark.tsx).
 */
import snapshot from "./photos.snapshot.json";

export type Pic = {
  src: string;
  width: number;
  height: number;
  /** "" for a decorative photo (render alt="" and aria-hidden). */
  alt: string;
  /** CSS object-position, e.g. "50% 30%". */
  focus: string;
};

/** Must match cms.photos.spots in lib/cms.json (tests/photos.test.ts checks). */
export const SPOTS = [
  "heroLeft",
  "heroRight",
  "kitchenLeft",
  "kitchenRight",
  "menusPhoto",
  "previewFood",
  "previewDrinks",
  "previewWine",
  "collageLarge",
  "collageSmall",
  "menuLeft",
  "menuRight",
  "winePhoto",
  "founder",
  "storySecond",
  "bookingPhoto",
  "michelin",
  "shareImage",
] as const;

export type Spot = (typeof SPOTS)[number];

export const photo: Record<Spot, Pic> = snapshot.spots;

/** The small copies the first-visit loader flicks through, in order. */
export const loaderPhotos: Omit<Pic, "alt">[] = snapshot.loader;

export type GalleryKind = "Room" | "Kitchen" | "Plates" | "Bar";

export type GalleryPic = Pic & { title: string; kind: GalleryKind };

export const galleryPhotos = snapshot.gallery as GalleryPic[];

/** A spot as RevealImage's props: `<RevealImage {...pic(photo.founder)} />`. */
export const pic = (p: Pic) => ({ src: p.src, alt: p.alt, focus: p.focus });
