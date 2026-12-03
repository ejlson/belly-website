import { galleryPhotos, type GalleryKind, type GalleryPic } from "./photos";

export type { GalleryKind };

export type Photo = {
  /** Frame number, shown as "01". */
  n: string;
  title: string;
  kind: GalleryKind;
  src: string;
  alt: string;
  /** The editor's hotspot as a CSS object-position. */
  focus: string;
  /** Width ÷ height of the frame: the photograph as shot, kept within MIN_RATIO–MAX_RATIO. */
  ratio: number;
  /**
   * Where it sits in the collage, in % of the collage's width:
   * `left` and `width` as plain %, `top` in cqw (so the whole collage scales as one picture).
   */
  at: { left: number; top: number; width: number };
};

/*
 * The collage is laid out from however many photos the editor lists (6–40 in the Studio).
 *
 * Each photo takes the next of these thirteen slots, in turn: the left edge and size of the
 * hand-placed collage this replaces (Gallery 3 on the design canvas). A photo keeps its slot's
 * area whatever its shape, so a portrait in a landscape slot is narrower and taller. It then
 * drops to just below every earlier photo it would touch, plus room for a caption, and at least
 * a little below the photo before it, so the collage reads top to bottom in list order and no
 * two photos ever overlap.
 */
const SLOTS: { left: number; width: number; ratio: number }[] = [
  { left: 6, width: 44, ratio: 3 / 2 },
  { left: 62, width: 23, ratio: 2 / 3 },
  { left: 30, width: 21, ratio: 2 / 3 },
  { left: 58, width: 36, ratio: 3 / 2 },
  { left: 3, width: 19, ratio: 2 / 3 },
  { left: 34, width: 33, ratio: 3 / 2 },
  { left: 75, width: 19, ratio: 2 / 3 },
  { left: 9, width: 30, ratio: 3 / 2 },
  { left: 47, width: 21, ratio: 2 / 3 },
  { left: 64, width: 31, ratio: 3 / 2 },
  { left: 20, width: 18, ratio: 2 / 3 },
  { left: 43, width: 27, ratio: 3 / 2 },
  { left: 80, width: 15, ratio: 2 / 3 },
];

/** Very tall or very wide photos are framed within these shapes (object-fit: cover crops the rest). */
export const MIN_RATIO = 0.55;
export const MAX_RATIO = 1.9;
/** Edges the collage keeps clear, in %. */
const EDGE = 2;
/** Below a photo before the next one in its way: room for the caption. */
const GAP = 8;
/** The least each photo sits below the one before it. */
const STEP = 6;
/** Room under the lowest photo for its caption. */
const CAPTION = 6;

const round = (v: number) => Math.round(v * 10) / 10;
/** A shape that is no shape (0, negative or NaN, from a hand-edited snapshot) is framed square rather than breaking the collage. */
const clampRatio = (r: number) => (r > 0 ? Math.min(MAX_RATIO, Math.max(MIN_RATIO, r)) : 1);

/** Places photos of these shapes (width ÷ height), in order. */
export function layout(ratios: number[]): Photo["at"][] {
  const placed: { x0: number; x1: number; top: number; bottom: number }[] = [];
  return ratios.map((raw, i) => {
    const ratio = clampRatio(raw);
    const slot = SLOTS[i % SLOTS.length];
    // Same area as the slot's own photo: area = width² ÷ ratio.
    const width = round(Math.min(100 - 2 * EDGE, Math.sqrt((slot.width ** 2 / slot.ratio) * ratio)));
    const left = round(Math.min(100 - EDGE - width, Math.max(EDGE, slot.left)));
    const x0 = left;
    const x1 = left + width;
    const prev = placed[placed.length - 1];
    let top = prev ? prev.top + STEP : 0;
    for (const p of placed) if (p.x0 < x1 && x0 < p.x1) top = Math.max(top, p.bottom + GAP);
    top = Math.ceil(top * 10) / 10;
    placed.push({ x0, x1, top, bottom: top + width / ratio });
    return { left, top, width };
  });
}

const frameRatio = (p: Pick<GalleryPic, "width" | "height">) => clampRatio(p.width / p.height);

/** The gallery, in the order the editor listed it. */
export const photos: Photo[] = (() => {
  const ratios = galleryPhotos.map(frameRatio);
  const at = layout(ratios);
  return galleryPhotos.map((p, i) => ({
    n: String(i + 1).padStart(2, "0"),
    title: p.title,
    kind: p.kind,
    src: p.src,
    alt: p.alt,
    focus: p.focus,
    ratio: ratios[i],
    at: at[i],
  }));
})();

/** How far down a collage reaches, in cqw: its lowest photo's bottom edge plus room for that caption. */
export const heightOf = (placed: { ratio: number; at: Photo["at"] }[]) =>
  Math.ceil(Math.max(0, ...placed.map((p) => p.at.top + p.at.width / p.ratio)) + CAPTION);

export const collageHeight = heightOf(photos);
