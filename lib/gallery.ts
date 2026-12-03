import { img } from "./site";

export type GalleryKind = "Room" | "Kitchen" | "Plates" | "Bar";

export type Photo = {
  /** Frame number, shown as "01". */
  n: string;
  title: string;
  kind: GalleryKind;
  src: string;
  alt: string;
  /** Width ÷ height of the photograph as shot. */
  ratio: number;
  /**
   * Where it sits in the collage, in % of the collage's width:
   * `left` and `width` as plain %, `top` in cqw (so the whole collage scales as one picture).
   */
  at: { left: number; top: number; width: number };
};

const L = 3 / 2;
const P = 2 / 3;

/** Thirteen photographs, in reading order. Placement follows Gallery 3 on the design canvas. */
export const photos: Photo[] = [
  { n: "01", title: "The room", kind: "Room", src: img.room, ratio: L, alt: "The dining room under the chandelier, white tablecloths and red candles", at: { left: 6, top: 0, width: 44 } },
  { n: "02", title: "Coconut espresso martini", kind: "Bar", src: img.martini, ratio: P, alt: "A coconut espresso martini at the bar", at: { left: 62, top: 9.7, width: 23 } },
  { n: "03", title: "Ikijime trout kinilaw", kind: "Plates", src: img.kinilaw, ratio: P, alt: "Ikijime trout kinilaw in coconut milk and cane vinegar", at: { left: 30, top: 38.9, width: 21 } },
  { n: "04", title: "The open grill", kind: "Kitchen", src: img.cooking, ratio: L, alt: "Cooking over the open grill", at: { left: 58, top: 48.6, width: 36 } },
  { n: "05", title: "Omar Shah, founder", kind: "Kitchen", src: img.omar, ratio: P, alt: "Omar Shah, founder of Belly, in a white shirt and a black and white striped apron", at: { left: 3, top: 61.1, width: 19 } },
  { n: "06", title: "Scallops on the shell", kind: "Plates", src: img.scallops, ratio: L, alt: "Scallops on the shell", at: { left: 34, top: 81.9, width: 33 } },
  { n: "07", title: "Seafood caldereta", kind: "Plates", src: img.caldereta, ratio: P, alt: "Seafood caldereta with clams, mussels and squid", at: { left: 75, top: 90.3, width: 19 } },
  { n: "08", title: "Steak tartare, rösti", kind: "Plates", src: img.tartare, ratio: L, alt: "Steak tartare on potato rosti", at: { left: 9, top: 113.9, width: 30 } },
  { n: "09", title: "Salt, then fire", kind: "Kitchen", src: img.saltsteak, ratio: P, alt: "The chef salting a steak at the pass", at: { left: 47, top: 123.6, width: 21 } },
  { n: "10", title: "The bar", kind: "Bar", src: img.bar, ratio: L, alt: "The bar at Belly, lined with wine bottles", at: { left: 64, top: 150, width: 31 } },
  { n: "11", title: "Sliced beef", kind: "Plates", src: img.tenderloin, ratio: P, alt: "Sliced beef with sauce on a white tablecloth", at: { left: 20, top: 156.9, width: 18 } },
  { n: "12", title: "Fish of the day", kind: "Plates", src: img.fish, ratio: L, alt: "Grilled fish of the day", at: { left: 43, top: 181.9, width: 27 } },
  { n: "13", title: "A glass of red", kind: "Bar", src: img.wine, ratio: P, alt: "Tasting red wine at the bar", at: { left: 80, top: 181.9, width: 15 } },
];

/** How far down the collage reaches, in cqw: the lowest photo's bottom edge plus room for its caption. */
export const collageHeight = Math.ceil(
  Math.max(...photos.map((p) => p.at.top + p.at.width / p.ratio)) + 6,
);
