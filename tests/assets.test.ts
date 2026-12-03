import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import cms from "@/lib/cms.json";
import { galleryPhotos, loaderPhotos, photo } from "@/lib/photos";
import { film, img } from "@/lib/site";

const publicDir = join(__dirname, "..", "public");

const paths: [string, string][] = [
  ...Object.entries(img).map(([k, p]): [string, string] => [`img.${k}`, p]),
  ["film", film],
  ...Object.entries(photo).map(([k, p]): [string, string] => [`photo.${k}`, p.src]),
  ...loaderPhotos.map((p, i): [string, string] => [`loaderPhotos[${i}]`, p.src]),
  ...galleryPhotos.map((p, i): [string, string] => [`galleryPhotos[${i}]`, p.src]),
];

describe("referenced assets exist under public/", () => {
  it("has something to check", () => {
    expect(paths.length).toBeGreaterThan(0);
  });

  it.each(paths)("%s → %s", (_label, p) => {
    expect(p.startsWith("/"), `${p} should be root-relative`).toBe(true);
    const file = join(publicDir, p);
    expect(existsSync(file), `missing ${file}`).toBe(true);
    expect(statSync(file).size, `${file} is empty`).toBeGreaterThan(0);
  });
});

/* public/cms is replaced whole by `npm run pull-cms` and committed with the snapshots that point
   into it. A hand edit, a bad merge or a half-finished pull can leave a snapshot pointing at a
   file that is gone, or a file nothing points at (dead weight in every deploy). */
const root = join(__dirname, "..");
const snapshotFiles = [cms.snapshot, cms.menus.snapshot, cms.photos.snapshot];
const cmsRefs = new Set(
  snapshotFiles.flatMap((f) =>
    [...readFileSync(join(root, f), "utf8").matchAll(new RegExp(`"(${cms.imagePath}/[^"]+)"`, "g"))].map((m) => m[1]),
  ),
);

describe(`the snapshots and ${cms.imageDir}/ agree`, () => {
  it("the snapshots point into the image folder", () => {
    expect(cmsRefs.size).toBeGreaterThan(0);
  });

  it.each([...cmsRefs])("%s exists", (src) => {
    const file = join(publicDir, src);
    expect(existsSync(file), `missing ${file}`).toBe(true);
    expect(statSync(file).size, `${file} is empty`).toBeGreaterThan(0);
  });

  it("holds no file that no snapshot points at", () => {
    const files = readdirSync(join(root, cms.imageDir)).map((f) => `${cms.imagePath}/${f}`);
    expect(files.filter((f) => !cmsRefs.has(f))).toEqual([]);
  });
});

/* Source that names a public file as a string ("/img/…", "/video/…", "/cms/…", including CSS
   url()s) must name one that exists: the photos moved from public/img to the CMS, and the logos
   became live text, so a leftover literal would be a broken image only `next build` might miss. */
const sourceFiles = ["app", "components", "lib"].flatMap((d) =>
  (readdirSync(join(root, d), { recursive: true }) as string[])
    .filter((f) => /\.(tsx?|css)$/.test(f))
    .map((f) => ({ file: `${d}/${f}`, src: readFileSync(join(root, d, f), "utf8") })),
);
const literals = sourceFiles.flatMap(({ file, src }) =>
  [...src.matchAll(/["'`(]\/((?:img|video|cms)\/[\w./-]+\.\w+)/g)].map((m): [string, string] => [file, `/${m[1]}`]),
);

describe("asset paths written in source", () => {
  it("finds the poster and the film", () => {
    expect(literals.map(([, p]) => p)).toEqual(expect.arrayContaining([img.poster, film]));
  });

  it.each(literals)("%s → %s exists", (_file, p) => {
    expect(existsSync(join(publicDir, p)), `missing public${p}`).toBe(true);
  });

  it("public/img holds only files the source still names (the old photos and logos are gone)", () => {
    const named = new Set(literals.map(([, p]) => p));
    const files = readdirSync(join(publicDir, "img"), { recursive: true }) as string[];
    const stale = files
      .filter((f) => statSync(join(publicDir, "img", f)).isFile())
      .map((f) => `/img/${f}`)
      .filter((p) => !named.has(p));
    expect(stale).toEqual([]);
  });

  it("lib/site.ts no longer exports the logo or MICHELIN paths (both moved: Wordmark and the CMS)", () => {
    expect(Object.keys(img)).toEqual(["poster"]);
  });
});
