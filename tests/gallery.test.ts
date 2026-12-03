import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { collageHeight, photos, type Photo } from "@/lib/gallery";

const publicDir = join(__dirname, "..", "public");

/** Pixel size of a JPEG, read from its first SOFn marker. */
function jpegSize(file: string): { width: number; height: number } {
  const b = readFileSync(file);
  expect(b[0] === 0xff && b[1] === 0xd8, `${file} is not a JPEG`).toBe(true);
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) throw new Error(`bad marker at ${i} in ${file}`);
    const marker = b[i + 1];
    if (marker === 0xff) { i++; continue; } // fill byte
    const len = b.readUInt16BE(i + 2);
    // SOF0–SOF15, except DHT (C4), JPG (C8) and DAC (CC).
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) };
    }
    i += 2 + len;
  }
  throw new Error(`no SOF marker in ${file}`);
}

/** Collage box in cqw (left/width are % of the collage width, which is the cqw unit). */
const box = (p: Photo) => ({
  x0: p.at.left,
  x1: p.at.left + p.at.width,
  y0: p.at.top,
  y1: p.at.top + p.at.width / p.ratio,
});

describe("gallery photos", () => {
  it("has thirteen photos", () => {
    expect(photos).toHaveLength(13);
  });

  it("frame numbers run 01, 02, … in order with no repeats", () => {
    expect(photos.map((p) => p.n)).toEqual(photos.map((_, i) => String(i + 1).padStart(2, "0")));
  });

  it("srcs are unique", () => {
    expect(new Set(photos.map((p) => p.src)).size).toBe(photos.length);
  });

  it.each(photos)("$n $title: has a title and a meaningful alt", (p) => {
    expect(p.title.trim()).not.toBe("");
    expect(p.alt.trim().length).toBeGreaterThan(5);
  });

  it.each(photos)("$n $src exists under public/", (p) => {
    expect(p.src.startsWith("/"), `${p.src} should be root-relative`).toBe(true);
    const file = join(publicDir, p.src);
    expect(existsSync(file), `missing ${file}`).toBe(true);
    expect(statSync(file).size).toBeGreaterThan(0);
  });

  // All gallery JPEGs carry EXIF orientation=upper-left (or none), so stored pixels = displayed pixels.
  it.each(photos)("$n $src: ratio matches the image's orientation and shape", (p) => {
    const { width, height } = jpegSize(join(publicDir, p.src));
    const real = width / height;
    expect(p.ratio > 1, `ratio ${p.ratio} vs file ${width}x${height}`).toBe(real > 1);
    expect(Math.abs(p.ratio - real) / real, `ratio ${p.ratio} vs file ${real.toFixed(3)}`).toBeLessThan(0.05);
  });
});

describe("gallery collage layout", () => {
  it.each(photos)("$n stays inside the collage horizontally", (p) => {
    const b = box(p);
    expect(p.at.width).toBeGreaterThan(0);
    expect(b.x0).toBeGreaterThanOrEqual(0);
    expect(b.x1).toBeLessThanOrEqual(100);
    expect(b.y0).toBeGreaterThanOrEqual(0);
  });

  it("collageHeight covers the lowest photo's bottom edge", () => {
    const lowest = Math.max(...photos.map((p) => box(p).y1));
    expect(collageHeight).toBeGreaterThanOrEqual(lowest);
    expect(Number.isFinite(collageHeight)).toBe(true);
  });

  it("no photo is mostly hidden behind another", () => {
    for (const [i, a] of photos.entries()) {
      for (const b of photos.slice(i + 1)) {
        const A = box(a);
        const B = box(b);
        const w = Math.max(0, Math.min(A.x1, B.x1) - Math.max(A.x0, B.x0));
        const h = Math.max(0, Math.min(A.y1, B.y1) - Math.max(A.y0, B.y0));
        const smaller = Math.min((A.x1 - A.x0) * (A.y1 - A.y0), (B.x1 - B.x0) * (B.y1 - B.y0));
        expect((w * h) / smaller, `${a.n} and ${b.n} overlap`).toBeLessThan(0.5);
      }
    }
  });
});
