import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import cms from "@/lib/cms.json";
import { collageHeight, heightOf, layout, MAX_RATIO, MIN_RATIO, photos, type Photo } from "@/lib/gallery";
import { galleryPhotos } from "@/lib/photos";

const publicDir = join(__dirname, "..", "public");

type Placed = { ratio: number; at: Photo["at"] };

/** Collage box in cqw (left/width are % of the collage width, which is the cqw unit). */
const box = (p: Placed) => ({
  x0: p.at.left,
  x1: p.at.left + p.at.width,
  y0: p.at.top,
  y1: p.at.top + p.at.width / p.ratio,
});

/** Every rule a collage must keep, for any list of photos. */
function expectSound(placed: Placed[]) {
  for (const [i, p] of placed.entries()) {
    const b = box(p);
    expect(p.at.width, `photo ${i + 1} width`).toBeGreaterThan(5);
    expect(b.x0, `photo ${i + 1} left edge`).toBeGreaterThanOrEqual(0);
    expect(b.x1, `photo ${i + 1} right edge`).toBeLessThanOrEqual(100);
    expect(b.y0, `photo ${i + 1} top`).toBeGreaterThanOrEqual(0);
    if (i > 0) expect(p.at.top, `photo ${i + 1} reads after photo ${i}`).toBeGreaterThan(placed[i - 1].at.top);
  }
  for (const [i, a] of placed.entries()) {
    for (const [j, b] of placed.slice(i + 1).entries()) {
      const A = box(a);
      const B = box(b);
      const w = Math.max(0, Math.min(A.x1, B.x1) - Math.max(A.x0, B.x0));
      const h = Math.max(0, Math.min(A.y1, B.y1) - Math.max(A.y0, B.y0));
      expect(w * h, `photos ${i + 1} and ${i + j + 2} overlap`).toBe(0);
    }
  }
  const lowest = Math.max(...placed.map((p) => box(p).y1));
  expect(heightOf(placed)).toBeGreaterThan(lowest);
}

/** A small seeded random, so a failing mix can be reproduced. */
function rng(seed: number) {
  return () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
}

/** As lib/gallery.ts frames a shape: within the limits, or square when it is no shape at all. */
const clamp = (r: number) => (r > 0 ? Math.min(MAX_RATIO, Math.max(MIN_RATIO, r)) : 1);

describe("gallery photos (from the CMS snapshot)", () => {
  it(`has between ${cms.photos.gallery.min} and ${cms.photos.gallery.max} photos`, () => {
    expect(photos.length).toBeGreaterThanOrEqual(cms.photos.gallery.min);
    expect(photos.length).toBeLessThanOrEqual(cms.photos.gallery.max);
    expect(photos).toHaveLength(galleryPhotos.length);
  });

  it("frame numbers run 01, 02, … in list order", () => {
    expect(photos.map((p) => p.n)).toEqual(photos.map((_, i) => String(i + 1).padStart(2, "0")));
    expect(photos.map((p) => p.src)).toEqual(galleryPhotos.map((p) => p.src));
  });

  it.each(photos)("$n $title: has a caption, a category, a meaningful alt and a focus", (p) => {
    expect(p.title.trim()).not.toBe("");
    expect(cms.photos.galleryKinds).toContain(p.kind);
    expect(p.alt.trim().length).toBeGreaterThan(5);
    expect(p.focus).toMatch(/^\d{1,3}(\.\d)?% \d{1,3}(\.\d)?%$/);
  });

  it.each(photos)("$n $src exists under public/", (p) => {
    const file = join(publicDir, p.src);
    expect(existsSync(file), `missing ${file}`).toBe(true);
    expect(statSync(file).size).toBeGreaterThan(0);
  });

  it.each(photos)("$n: frame ratio is the photo's own shape, within limits", (p) => {
    const g = galleryPhotos[Number(p.n) - 1];
    expect(p.ratio).toBeCloseTo(clamp(g.width / g.height), 5);
  });

  it("the collage is sound", () => {
    expectSound(photos);
    expect(collageHeight).toBe(heightOf(photos));
  });
});

describe("gallery collage layout, for any list the Studio allows", () => {
  const { min, max } = cms.photos.gallery;
  const shapes = { landscape: 3 / 2, portrait: 2 / 3, square: 1, panorama: 3, tall: 0.4 };

  it.each(Object.entries(shapes))("all %s", (_name, ratio) => {
    for (let n = min; n <= max; n++) {
      const ratios = Array<number>(n).fill(ratio);
      expectSound(layout(ratios).map((at, i) => ({ at, ratio: clamp(ratios[i]) })));
    }
  });

  it.each([1, 2, 3, 4, 5, 6, 7, 8])("random mixes (seed %i)", (seed) => {
    const rand = rng(seed);
    for (let k = 0; k < 25; k++) {
      const n = min + Math.floor(rand() * (max - min + 1));
      const ratios = Array.from({ length: n }, () => 0.4 + rand() * 2.6);
      expectSound(layout(ratios).map((at, i) => ({ at, ratio: clamp(ratios[i]) })));
    }
  });

  it("places a single photo at the top, in the first slot", () => {
    for (const ratio of [3 / 2, 2 / 3, 1]) {
      const at = layout([ratio]);
      expect(at).toHaveLength(1);
      expect(at[0].top).toBe(0);
      expect(at[0].left).toBe(6);
      expectSound(at.map((a) => ({ at: a, ratio: clamp(ratio) })));
    }
    expect(layout([])).toEqual([]);
  });

  it("frames extreme shapes within MIN_RATIO–MAX_RATIO, and no shape (0, negative) square", () => {
    expect(layout([1e-9])).toEqual(layout([MIN_RATIO]));
    expect(layout([0])).toEqual(layout([1]));
    expect(layout([-1])).toEqual(layout([1]));
    expect(layout([1e9])).toEqual(layout([MAX_RATIO]));
    expect(layout([Infinity])).toEqual(layout([MAX_RATIO]));
    const ratios = [0, 1e9, 1e-9, Infinity, 0.01, 50, 3 / 2, 2 / 3];
    expectSound(layout(ratios).map((at, i) => ({ at, ratio: clamp(ratios[i]) })));
  });

  it("never runs a photo past the edges, even past the thirteen slots", () => {
    const ratios = Array<number>(cms.photos.gallery.max * 2).fill(MAX_RATIO);
    expectSound(layout(ratios).map((at, i) => ({ at, ratio: clamp(ratios[i]) })));
  });

  it("keeps the hand-placed design's left edges and sizes for its own thirteen shapes", () => {
    const original = [3 / 2, 2 / 3, 2 / 3, 3 / 2, 2 / 3, 3 / 2, 2 / 3, 3 / 2, 2 / 3, 3 / 2, 2 / 3, 3 / 2, 2 / 3];
    const at = layout(original);
    expect(at.map((a) => a.left)).toEqual([6, 62, 30, 58, 3, 34, 75, 9, 47, 64, 20, 43, 80]);
    expect(at.map((a) => a.width)).toEqual([44, 23, 21, 36, 19, 33, 19, 30, 21, 31, 18, 27, 15]);
  });

  it("frames a bad shape (NaN, from a hand-edited snapshot) square instead of breaking", () => {
    const at = layout([1.5, Number.NaN, 1.5]);
    for (const a of at) for (const v of Object.values(a)) expect(Number.isFinite(v)).toBe(true);
    expect(at[1]).toEqual(layout([1.5, 1, 1.5])[1]);
  });
});
