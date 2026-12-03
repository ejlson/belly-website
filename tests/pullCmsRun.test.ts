import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import cms from "@/lib/cms.json";

/*
 * Runs scripts/pull-cms.mjs for real, as `npm run pull-cms` does, but in a throwaway copy of the
 * project (scripts/ and lib/cms.json only) with fetch replaced by a fake Sanity, so it never
 * touches the network or this checkout. Checks what lands on disk, and what does not.
 */

const repo = join(__dirname, "..");
const CDN = `https://cdn.sanity.io/images/${cms.project}/${cms.dataset}/`;
const OLD = '{"old":true}\n';
const sandboxes: string[] = [];

afterAll(() => {
  for (const dir of sandboxes) rmSync(dir, { recursive: true, force: true });
});

type Asset = { _id: string; url: string; w: number; h: number };
const asset = (n: number, w = 1600, h = 1066, fmt = "jpg"): Asset => {
  const hash = n.toString(16).padStart(40, "c");
  return { _id: `image-${hash}-${w}x${h}-${fmt}`, url: `${CDN}${hash}-${w}x${h}.${fmt}`, w, h };
};
const hash = (a: Asset) => a._id.split("-")[1];

/* Stands in for Sanity: answers the three queries from scenario.json and serves any image
   from the CDN in the format asked for. Logs every URL, in order, to fetch.log. */
const STUB = `
import { appendFileSync, readFileSync } from "node:fs";
const dir = process.env.PULL_SANDBOX;
const scenario = JSON.parse(readFileSync(dir + "/scenario.json", "utf8"));
const TYPES = { webp: "image/webp", png: "image/png", jpg: "image/jpeg" };
globalThis.fetch = async (input) => {
  const url = new URL(String(input));
  appendFileSync(dir + "/fetch.log", url.href + "\\n");
  if (url.hostname.endsWith(".api.sanity.io")) {
    const q = url.searchParams.get("query");
    const result = q.includes('_type == "menu"') ? scenario.menus : q.includes("$id") ? scenario.photos : scenario.posts;
    return Response.json({ result });
  }
  if (url.href.startsWith(${JSON.stringify(CDN)})) {
    return new Response(new Uint8Array([1, 2, 3]), { headers: { "content-type": TYPES[url.searchParams.get("fm")] } });
  }
  throw new Error("unexpected fetch " + url.href);
};
`;

type Scenario = { menus: unknown[]; photos: Record<string, unknown> | null; posts: unknown[] };

function scenario(): Scenario {
  const menus = cms.menus.ids.map((id) => ({
    id,
    restaurant: cms.site,
    title: id,
    sections: [{ title: "Plates", items: [{ name: "Almonds", price: "3.5" }] }],
  }));
  const photos: Record<string, unknown> = {};
  cms.photos.spots.forEach((s, i) => {
    photos[s] = { asset: asset(10 + i), alt: `Photo of ${s}` };
  });
  photos.michelin = { asset: asset(40, 1500, 1500, "png"), alt: "MICHELIN Selected" };
  photos.shareImage = { asset: asset(41, 1600, 900), alt: "" };
  // A crop that keeps the middle half across, and a hotspot near the top of it.
  photos.heroLeft = { asset: asset(42, 2000, 1000), alt: "Hero", crop: { left: 0.25, right: 0.25, top: 0, bottom: 0 }, hotspot: { x: 0.5, y: 0.3, width: 0.2, height: 0.2 } };
  // The same photo, uncropped, in two spots.
  photos.menuLeft = { asset: asset(43), alt: "Scallops" };
  photos.menuRight = { asset: asset(43), alt: "Scallops again" };
  photos.loader = Array.from({ length: cms.photos.loader.min }, (_, i) => ({ asset: asset(60 + i, 1066, 1600) }));
  photos.gallery = Array.from({ length: cms.photos.gallery.min }, (_, i) => ({
    title: `Frame ${i + 1}`,
    kind: "Plates",
    // Frame 1 is the Journal post's own photo.
    image: { asset: i === 0 ? asset(1) : asset(80 + i), alt: `Gallery photo ${i + 1}` },
  }));
  const posts = [
    { kind: "ours", slug: "first-post", date: "2026-01-02", title: "First", summary: "A post", image: { alt: "Lead", asset: asset(1) }, body: [] },
    // Larger than WIDTH, and smaller: the Journal's sizing must not change.
    { kind: "ours", slug: "big-photo", date: "2026-01-01", title: "Big", summary: "A post", image: { alt: "Lead", asset: asset(2, 3000, 2000) }, body: [] },
    { kind: "ours", slug: "small-photo", date: "2025-12-31", title: "Small", summary: "A post", image: { alt: "Lead", asset: asset(3, 800, 600) }, body: [] },
  ];
  return { menus, photos, posts };
}

/** A fresh copy of the project's pull script with an old set of photos and snapshots in place. */
function sandbox(s: Scenario) {
  const dir = mkdtempSync(join(tmpdir(), "belly-pull-"));
  sandboxes.push(dir);
  for (const d of ["scripts", "lib", cms.imageDir]) mkdirSync(join(dir, d), { recursive: true });
  copyFileSync(join(repo, "scripts/pull-cms.mjs"), join(dir, "scripts/pull-cms.mjs"));
  copyFileSync(join(repo, "lib/cms.json"), join(dir, "lib/cms.json"));
  writeFileSync(join(dir, cms.imageDir, "old-photo.webp"), "old");
  for (const f of [cms.snapshot, cms.menus.snapshot, cms.photos.snapshot]) writeFileSync(join(dir, f), OLD);
  writeFileSync(join(dir, "scenario.json"), JSON.stringify(s));
  writeFileSync(join(dir, "stub.mjs"), STUB);
  writeFileSync(join(dir, "fetch.log"), "");
  const run = spawnSync(process.execPath, ["--import", pathToFileURL(join(dir, "stub.mjs")).href, join(dir, "scripts/pull-cms.mjs")], {
    env: { ...process.env, PULL_SANDBOX: dir, SKIP_CMS_PULL: "" },
    encoding: "utf8",
    timeout: 30_000,
  });
  const fetched = readFileSync(join(dir, "fetch.log"), "utf8").split("\n").filter(Boolean);
  const json = (f: string) => JSON.parse(readFileSync(join(dir, f), "utf8"));
  return { dir, run, fetched, json, cdn: fetched.filter((u) => u.startsWith(CDN)) };
}

/** Nothing the site reads has changed, and nothing half-written is left behind. */
function expectUntouched(dir: string) {
  expect(readdirSync(join(dir, cms.imageDir))).toEqual(["old-photo.webp"]);
  for (const f of [cms.snapshot, cms.menus.snapshot, cms.photos.snapshot]) {
    expect(readFileSync(join(dir, f), "utf8"), f).toBe(OLD);
    expect(existsSync(join(dir, `${f}.partial`)), `${f}.partial`).toBe(false);
  }
  expect(existsSync(join(dir, `${cms.imageDir}.partial`))).toBe(false);
  expect(existsSync(join(dir, `${cms.imageDir}.old`))).toBe(false);
}

describe("npm run pull-cms, against a fake Sanity", () => {
  const s = scenario();
  const ok = sandbox(s);
  const photos = () => ok.json(cms.photos.snapshot);
  const journal = () => ok.json(cms.snapshot).posts as { slug: string; image: { src: string; width: number; height: number } }[];
  const fileOf = (src: string) => src.replace(`${cms.imagePath}/`, "");

  it("succeeds and swaps in a whole new set", () => {
    expect(ok.run.status, ok.run.stderr).toBe(0);
    const files = readdirSync(join(ok.dir, cms.imageDir));
    expect(files).not.toContain("old-photo.webp");
    expect(existsSync(join(ok.dir, `${cms.imageDir}.partial`))).toBe(false);
    expect(existsSync(join(ok.dir, `${cms.imageDir}.old`))).toBe(false);
    expect(existsSync(join(ok.dir, `${cms.photos.snapshot}.partial`))).toBe(false);
  });

  it("asks for the site photos and checks them before downloading any photo", () => {
    const photosQuery = ok.fetched.findIndex((u) => u.includes("api.sanity.io") && new URL(u).searchParams.get("query")!.includes("$id"));
    const firstImage = ok.fetched.findIndex((u) => u.startsWith(CDN));
    expect(photosQuery).toBeGreaterThan(-1);
    expect(firstImage).toBeGreaterThan(photosQuery);
  });

  it("keeps Journal photo file names and sizes as before: <hash>.webp, 1600 wide at most, never upscaled", () => {
    const [first, big, small] = journal();
    expect(first.image).toMatchObject({ src: `${cms.imagePath}/${hash(asset(1))}.webp`, width: 1600, height: 1066 });
    expect(big.image).toMatchObject({ src: `${cms.imagePath}/${hash(asset(2, 3000, 2000))}.webp`, width: 1600, height: 1067 });
    expect(small.image).toMatchObject({ src: `${cms.imagePath}/${hash(asset(3, 800, 600))}.webp`, width: 800, height: 600 });
    const url = new URL(ok.cdn.find((u) => u.includes(hash(asset(2, 3000, 2000))))!);
    expect(Object.fromEntries(url.searchParams)).toEqual({ w: "1600", fm: "webp", q: "80" });
  });

  it("every photo in both snapshots is on disk", () => {
    const p = photos();
    const srcs = [
      ...journal().map((x) => x.image.src),
      ...Object.values(p.spots as Record<string, { src: string }>).map((x) => x.src),
      ...(p.loader as { src: string }[]).map((x) => x.src),
      ...(p.gallery as { src: string }[]).map((x) => x.src),
    ];
    for (const src of srcs) expect(existsSync(join(ok.dir, cms.imageDir, fileOf(src))), src).toBe(true);
  });

  it("downloads a photo used in several places once, and shares the file", () => {
    const p = photos();
    expect(p.spots.menuLeft.src).toBe(p.spots.menuRight.src);
    expect(p.spots.menuLeft.alt).not.toBe(p.spots.menuRight.alt);
    expect(p.gallery[0].src).toBe(journal()[0].image.src);
    expect(new Set(ok.cdn).size).toBe(ok.cdn.length);
  });

  it("saves the editor's crop, named after it, with the hotspot measured within it", () => {
    const hero = photos().spots.heroLeft;
    expect(hero).toEqual({ src: `${cms.imagePath}/${hash(asset(42, 2000, 1000))}-500-0-1000-1000-1000.webp`, width: 1000, height: 1000, focus: "50% 30%", alt: "Hero" });
    const url = new URL(ok.cdn.find((u) => u.includes(hash(asset(42, 2000, 1000))))!);
    expect(url.searchParams.get("rect")).toBe("500,0,1000,1000");
    expect(url.searchParams.get("w")).toBe("1000");
  });

  it("saves the badge as a 256px PNG, the share image as a 1200px JPEG and the loader at 640px", () => {
    const p = photos();
    expect(p.spots.michelin).toMatchObject({ src: `${cms.imagePath}/${hash(asset(40, 1500, 1500, "png"))}-0-0-1500-1500-256.png`, width: 256, height: 256 });
    // 1600×900 is cut to the link-preview shape around the centre: 1600×840 from y 30.
    expect(p.spots.shareImage).toMatchObject({ src: `${cms.imagePath}/${hash(asset(41, 1600, 900))}-0-30-1600-840-1200.jpg`, width: 1200, height: 630, alt: "" });
    for (const l of p.loader) expect(l).toMatchObject({ width: 426, height: 640, focus: "50% 50%" });
    expect(p.loader[0].src).toBe(`${cms.imagePath}/${hash(asset(60, 1066, 1600))}-0-0-1066-1600-426.webp`);
    expect(new URL(ok.cdn.find((u) => u.includes(hash(asset(40, 1500, 1500, "png"))))!).searchParams.get("fm")).toBe("png");
    const share = new URL(ok.cdn.find((u) => u.includes(hash(asset(41, 1600, 900))))!).searchParams;
    expect(share.get("fm")).toBe("jpg");
    expect(share.get("rect")).toBe("0,30,1600,840");
    expect(share.get("bg")).toBe("FDFBF6");
  });

  it("keeps gallery photos whole and full size, with caption, category and focus", () => {
    const g = photos().gallery[1];
    expect(g).toEqual({ src: `${cms.imagePath}/${hash(asset(81))}.webp`, width: 1600, height: 1066, focus: "50% 50%", alt: "Gallery photo 2", title: "Frame 2", kind: "Plates" });
  });

  it("leaves everything as it was, and downloads nothing, when the site photos fail their check", () => {
    const bad = scenario();
    (bad.photos!.gallery as { title: string }[])[3].title = " ";
    const r = sandbox(bad);
    expect(r.run.status).not.toBe(0);
    expect(r.run.stderr).toMatch(/gallery photo 4 .* has no caption/);
    expect(r.cdn).toEqual([]);
    expectUntouched(r.dir);
  });

  it("leaves everything as it was when the site photos document is missing", () => {
    const r = sandbox({ ...scenario(), photos: null });
    expect(r.run.status).not.toBe(0);
    expect(r.run.stderr).toMatch(/missing from the CMS, or not published/);
    expect(r.cdn).toEqual([]);
    expectUntouched(r.dir);
  });

  it("leaves everything as it was when a photo is cropped to nothing", () => {
    const bad = scenario();
    (bad.photos!.founder as { crop: unknown }).crop = { left: 0.6, right: 0.6 };
    const r = sandbox(bad);
    expect(r.run.status).not.toBe(0);
    expect(r.run.stderr).toMatch(/cropped to nothing/);
    // checkPhotos checks every crop, so nothing is downloaded.
    expect(r.cdn).toEqual([]);
    expectUntouched(r.dir);
  });

  it("leaves everything as it was, and downloads nothing, when the badge is not a PNG", () => {
    const bad = scenario();
    // A JPEG asset id on the badge spot is refused by checkPhotos, before any download.
    bad.photos!.michelin = { asset: asset(40, 1500, 1500, "jpg"), alt: "Badge" };
    const r = sandbox(bad);
    expect(r.run.status).not.toBe(0);
    expect(r.run.stderr).toMatch(/must be a PNG/);
    expect(r.cdn).toEqual([]);
    expectUntouched(r.dir);
  });
});
