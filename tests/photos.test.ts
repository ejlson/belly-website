import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import cms from "@/lib/cms.json";
import { galleryPhotos, loaderPhotos, photo, pic, SPOTS } from "@/lib/photos";

const FOCUS = /^\d{1,3}(\.\d)?% \d{1,3}(\.\d)?%$/;

describe("lib/photos.ts", () => {
  it("names the same spots as lib/cms.json, in the same order", () => {
    expect([...SPOTS]).toEqual(cms.photos.spots);
    expect(Object.keys(photo)).toEqual(cms.photos.spots);
  });

  it.each(SPOTS)("%s has a size, a focus, and a description unless decorative", (spot) => {
    const p = photo[spot];
    expect(p.width).toBeGreaterThan(0);
    expect(p.height).toBeGreaterThan(0);
    expect(p.focus).toMatch(FOCUS);
    if (cms.photos.decorative.includes(spot)) expect(p.alt).toBe("");
    else expect(p.alt.trim().length).toBeGreaterThan(5);
  });

  it("keeps the MICHELIN badge a small PNG and the link preview a JPEG", () => {
    expect(photo.michelin.src).toMatch(/\.png$/);
    expect(Math.max(photo.michelin.width, photo.michelin.height)).toBeLessThanOrEqual(256);
    expect(photo.shareImage.src).toMatch(/\.jpg$/);
  });

  it(`has ${cms.photos.loader.min}–${cms.photos.loader.max} small loader photos`, () => {
    expect(loaderPhotos.length).toBeGreaterThanOrEqual(cms.photos.loader.min);
    expect(loaderPhotos.length).toBeLessThanOrEqual(cms.photos.loader.max);
    for (const p of loaderPhotos) {
      expect(Math.max(p.width, p.height)).toBeLessThanOrEqual(640);
      expect(p.focus).toMatch(FOCUS);
    }
  });
});

describe("gallery photos in the snapshot", () => {
  // lib/gallery.ts lays the collage out from width ÷ height; a 0 × 0 photo would make it NaN.
  it.each(galleryPhotos.map((p, i) => [i + 1, p] as const))("photo %i has a real size", (_n, p) => {
    expect(Number.isFinite(p.width / p.height)).toBe(true);
    expect(p.width).toBeGreaterThan(0);
    expect(p.height).toBeGreaterThan(0);
  });

  it("loader photos have a real size too", () => {
    for (const p of loaderPhotos) expect(p.width > 0 && p.height > 0).toBe(true);
  });
});

describe("pic()", () => {
  it("gives RevealImage the spot's src, alt and focus, and nothing else", () => {
    const p = { src: "/cms/x.webp", width: 10, height: 20, alt: "A plate", focus: "20% 80%" };
    expect(pic(p)).toEqual({ src: "/cms/x.webp", alt: "A plate", focus: "20% 80%" });
    expect(pic(photo.founder)).toEqual({ src: photo.founder.src, alt: photo.founder.alt, focus: photo.founder.focus });
  });
});

/* Contract tests over the pages' and components' source (as in hero/intro tests): there is no
   React testing library. */
const root = join(__dirname, "..");
const sources = ["app", "components"].flatMap((d) =>
  (readdirSync(join(root, d), { recursive: true }) as string[])
    .filter((f) => f.endsWith(".tsx"))
    .map((f) => ({ file: `${d}/${f}`, src: readFileSync(join(root, d, f), "utf8") })),
);

/** Every <img>, <motion.img> and <RevealImage> element, as written. */
const elements = sources.flatMap(({ file, src }) =>
  [...src.matchAll(/<(img|motion\.img|RevealImage)\b([\s\S]*?)\/>/g)].map((m) => ({ file, tag: m[1], body: m[2] })),
);

describe("pages and components (source)", () => {
  it.each(SPOTS)("puts %s somewhere on the site", (spot) => {
    const used = sources.filter(({ src }) => new RegExp(`\\bphoto\\.${spot}\\b`).test(src)).map((s) => s.file);
    // The share image is only metadata, in app/layout.tsx.
    expect(used.length, `photo.${spot} is not used by any page or component`).toBeGreaterThan(0);
  });

  it("finds the site's photo elements", () => {
    expect(elements.length).toBeGreaterThan(15);
  });

  it("every frame showing a CMS photo keeps the editor's hotspot in view", () => {
    // Anything whose src is not a logo, the film poster or a Journal photo comes from lib/photos.ts.
    // RevealImage's own <motion.img src={src}> is covered by the next test.
    const cmsPhotos = elements.filter(({ body }) => !/src=\{(img\.|lead\.img|post\.img|b\.src|src\})/.test(body));
    // The MICHELIN badge is shown whole at a fixed square size, never cropped by a frame.
    const framed = cmsPhotos.filter(({ body }) => !/photo\.michelin/.test(body));
    expect(framed.length).toBeGreaterThanOrEqual(13);
    for (const { file, tag, body } of framed) {
      const hasFocus = /objectPosition:\s*[\w.[\]]+\.focus\b/.test(body) || /\{\.\.\.pic\(photo\.\w+\)\}/.test(body);
      expect(hasFocus, `${file}: <${tag}${body.slice(0, 80)}…> has no objectPosition / focus`).toBe(true);
    }
  });

  it("RevealImage turns its focus prop into the image's object-position", () => {
    const reveal = sources.find((s) => s.file === "components/Reveal.tsx")!.src;
    expect(reveal).toMatch(/focus\?:\s*string/);
    expect(reveal).toMatch(/objectPosition:\s*focus\b/);
  });

  it("the loader keys each photo by its place in the list, so the editor can repeat a photo", () => {
    const loader = sources.find((s) => s.file === "components/Loader.tsx")!.src;
    expect(loader).toMatch(/loaderPhotos\.map\(\(p, i\)/);
    expect(loader).toMatch(/key=\{`\$\{i\}-/);
    expect(loader).toMatch(/width=\{p\.width\}/);
    expect(loader).toMatch(/height=\{p\.height\}/);
  });

  it("nothing still points at the deleted photos in public/img", () => {
    for (const { file, src } of sources) {
      expect(src, file).not.toMatch(/\/img\/(?!belly-)[\w/-]+\.(jpg|png|webp)/);
      expect(src, file).not.toMatch(/\bimg\.(michelin|bar|caldereta|cooking|fish|kinilaw|martini|omar|room|saltsteak|scallops|tartare|tenderloin|wine)\b/);
    }
  });
});
