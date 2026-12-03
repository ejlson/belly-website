/* Pull the Journal from the Maginhawa Group's shared Sanity CMS.
 *
 * Asks for every published post tagged "belly", downloads each post's main
 * photo (and any photos in its text) into public/cms/, and writes
 * lib/journal.snapshot.json, which lib/journal.ts reads. Same arrangement as
 * the Bintang, BUNSO and group sites' pull scripts.
 *
 * Also fetches Belly's two published menus (cms.menus.ids: Food, Drinks) into
 * lib/menu.snapshot.json, which lib/menu.ts turns into the shapes the menu
 * page uses. Both must be there and well formed; a dish ticked "Hide for now"
 * is left out.
 *
 * Also fetches "Belly – site photos" (cms.photos.id), the one document that
 * holds every other photo on the site: one per spot (cms.photos.spots), the
 * loader's photos and the gallery. Each is saved as shot (or as the editor
 * cropped it) and its hotspot becomes a CSS object-position (`focus`), so
 * the frames, which crop with object-fit: cover at every screen size, keep
 * the chosen point in view. Written to lib/photos.snapshot.json, which
 * lib/photos.ts reads.
 *
 * The snapshot and photos are committed, so the site, its tests and `next dev`
 * work offline and visitors never touch Sanity. `npm run build` pulls first so
 * a deploy carries the latest posts; it fails loudly if the CMS can't be
 * reached rather than shipping old ones without saying so.
 *
 * Only downloads from Sanity's image host for this project, only WebP/JPEG
 * (PNG for the MICHELIN badge, which needs its transparency),
 * only up to MAX_BYTES, never follows a redirect, and names every file after
 * Sanity's content hash, so nothing typed in the Studio picks a URL or path.
 *
 *   npm run pull-cms
 *   SKIP_CMS_PULL=1 npm run build    builds from the committed snapshots (Sanity down)
 */
import fs from "node:fs/promises";
import path from "node:path";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import cms from "../lib/cms.json" with { type: "json" };

const ROOT = path.resolve(import.meta.dirname, "..");
const IMAGE_DIR = path.join(ROOT, cms.imageDir);
// Photos land here and replace the old set only once every one has arrived.
const WORK_DIR = `${IMAGE_DIR}.partial`;
const OLD_DIR = `${IMAGE_DIR}.old`;
const SNAPSHOT = path.join(ROOT, cms.snapshot);
const MENU_SNAPSHOT = path.join(ROOT, cms.menus.snapshot);
const PHOTO_SNAPSHOT = path.join(ROOT, cms.photos.snapshot);
const CDN = `https://cdn.sanity.io/images/${cms.project}/${cms.dataset}/`;
const MAX_BYTES = 15 * 1024 * 1024;
const TYPES = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" };
/** Saved width. The static export serves images as they are, so this is the size visitors get. */
const WIDTH = 1600;

async function query(groq, params = {}) {
  const url = new URL(`https://${cms.project}.api.sanity.io/v${cms.apiVersion}/data/query/${cms.dataset}`);
  url.searchParams.set("query", groq);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(`$${k}`, JSON.stringify(v));
  url.searchParams.set("perspective", "published");
  const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`Sanity query failed (${res.status}): ${await res.text()}`);
  return (await res.json()).result;
}

/** "image-374db48…-1600x1067-jpg" -> "374db48…". Anything else is refused. */
function hashOf(asset) {
  const m = /^image-([a-f0-9]{20,64})-\d+x\d+-[a-z]+$/.exec(asset?._id ?? "");
  if (!m) throw new Error(`pull-cms: unexpected image id ${JSON.stringify(asset?._id)}`);
  if (!asset.url?.startsWith(CDN)) throw new Error(`pull-cms: image not on ${CDN}: ${asset.url}`);
  if (!(asset.w > 0 && asset.h > 0)) throw new Error(`pull-cms: image ${asset._id} has no dimensions`);
  return m[1];
}

/**
 * The part of the photo to save, in pixels: the editor's crop (fractions cut
 * from each side, as the Studio stores it), or the whole photo.
 */
export function cropRect(asset, crop) {
  const f = (v) => (typeof v === "number" && v > 0 && v < 1 ? v : 0);
  const [top, bottom, left, right] = [f(crop?.top), f(crop?.bottom), f(crop?.left), f(crop?.right)];
  // Round the edges, not the sizes, so the rectangle never runs past the photo.
  const x = Math.round(left * asset.w);
  const y = Math.round(top * asset.h);
  const w = Math.round((1 - right) * asset.w) - x;
  const h = Math.round((1 - bottom) * asset.h) - y;
  if (!(w > 0 && h > 0)) throw new Error(`pull-cms: image ${asset._id} is cropped to nothing`);
  return { x, y, w, h };
}

/**
 * The editor's crop, narrowed to a shape (width ÷ height) around the hotspot:
 * for frames that always show one shape, so the file is that shape and
 * nothing is wasted or stretched.
 */
export function fitRect(asset, crop, hotspot, ratio) {
  const r = cropRect(asset, crop);
  const centre = (v, size) => (typeof v === "number" && v >= 0 && v <= 1 ? v * size : null);
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  // Already that shape, give or take a pixel's rounding: keep it whole.
  if (Math.abs(r.w / r.h / ratio - 1) < 0.01) return r;
  if (r.w / r.h > ratio) {
    const w = Math.max(1, Math.round(r.h * ratio));
    const cx = centre(hotspot?.x, asset.w) ?? r.x + r.w / 2;
    return { x: clamp(Math.round(cx - w / 2), r.x, r.x + r.w - w), y: r.y, w, h: r.h };
  }
  const h = Math.max(1, Math.round(r.w / ratio));
  const cy = centre(hotspot?.y, asset.h) ?? r.y + r.h / 2;
  return { x: r.x, y: clamp(Math.round(cy - h / 2), r.y, r.y + r.h - h), w: r.w, h };
}

/** The hotspot as a CSS object-position within a saved rectangle (pixels of the original). Centre when unset. */
export function focusIn(asset, rect, hotspot) {
  const at = (point, size, start, span) => {
    const p = typeof point === "number" ? (point * size - start) / span : 0.5;
    return `${Math.round(Math.min(1, Math.max(0, p)) * 1000) / 10}%`;
  };
  return `${at(hotspot?.x, asset.w, rect.x, rect.w)} ${at(hotspot?.y, asset.h, rect.y, rect.h)}`;
}

const images = new Map();
/**
 * Saves a photo into WORK_DIR and returns its path and size. With no options
 * it is a Journal photo: the whole photo, 1600 wide, WebP, named after
 * Sanity's content hash. `rect` saves only that part (pixels of the original),
 * `long` caps the longest side instead of the width, `format: "png"` keeps
 * transparency, and `bg` fills transparency (for JPEG).
 * Never larger than the original: Sanity would upscale.
 */
async function localImage(asset, { rect, long, format = "webp", bg } = {}) {
  const hash = hashOf(asset);
  const r = rect ?? cropRect(asset);
  const whole = r.x === 0 && r.y === 0 && r.w === asset.w && r.h === asset.h;
  const scale = Math.min(1, long ? long / Math.max(r.w, r.h) : WIDTH / r.w);
  const w = Math.max(1, Math.round(r.w * scale));
  const h = Math.max(1, Math.round(r.h * scale));
  const plain = whole && !long && format === "webp";
  const name = plain ? hash : `${hash}-${r.x}-${r.y}-${r.w}-${r.h}-${w}`;
  const key = `${name}.${format}`;
  if (images.has(key)) return images.get(key);
  const params = new URLSearchParams({ ...(whole ? {} : { rect: `${r.x},${r.y},${r.w},${r.h}` }), w: String(w), fm: format, q: "80", ...(bg ? { bg } : {}) });
  const url = `${asset.url}?${params}`;
  const res = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error(`pull-cms: ${res.status} for ${url}`);
  if (Number(res.headers.get("content-length")) > MAX_BYTES) throw new Error(`pull-cms: ${url} is too large`);
  const ext = TYPES[(res.headers.get("content-type") ?? "").split(";")[0]];
  if (!ext || (format === "png") !== (ext === "png")) throw new Error(`pull-cms: ${url} is ${res.headers.get("content-type")}, not ${format}`);
  const body = Buffer.from(await res.arrayBuffer());
  if (body.length > MAX_BYTES) throw new Error(`pull-cms: ${url} is ${body.length} bytes`);
  const file = `${name}.${ext}`;
  await fs.writeFile(path.join(WORK_DIR, file), body);
  const image = { src: `${cms.imagePath}/${file}`, width: w, height: h };
  images.set(key, image);
  return image;
}

const KINDS = new Set(["ours", "press", "link"]);
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const text = (v) => (typeof v === "string" ? v.trim() : "");

/** Everything lib/journal.ts relies on, checked before anything on disk changes. */
function check(p) {
  const where = `pull-cms: "${p.slug}"`;
  if (!SLUG.test(p.slug ?? "")) throw new Error(`pull-cms: bad slug ${JSON.stringify(p.slug)}`);
  if (!DATE.test(p.date ?? "")) throw new Error(`${where} has no YYYY-MM-DD date`);
  if (!text(p.title)) throw new Error(`${where} has no title`);
  if (!text(p.summary)) throw new Error(`${where} has no summary`);
  if (!KINDS.has(p.kind)) throw new Error(`${where} has unknown kind ${JSON.stringify(p.kind)}`);
  if (p.kind !== "ours" && !p.url?.startsWith("https://")) throw new Error(`${where} has no https link`);
  if (p.kind === "press" && !p.outlet) throw new Error(`${where} has no publication`);
  hashOf(p.image?.asset);
}

/**
 * A post's text as the plain blocks app/journal/[slug] prints: paragraphs,
 * subheadings, list items, pull quotes, photos and YouTube links. Formatting
 * inside a paragraph (bold, links) is dropped; anything unknown is skipped.
 */
async function shapeBody(body) {
  const out = [];
  for (const b of body ?? []) {
    if (b._type === "block") {
      const t = text(b.text);
      if (!t) continue;
      if (b.listItem) out.push({ t: "li", list: b.listItem === "number" ? "number" : "bullet", text: t });
      else out.push({ t: b.style === "h2" ? "h" : "p", text: t });
    } else if (b._type === "pullQuote" && text(b.text)) {
      out.push({ t: "pull", text: text(b.text), ...(text(b.who) ? { who: text(b.who) } : {}) });
    } else if (b._type === "figure" && b.asset) {
      out.push({
        t: "img",
        ...(await localImage(b.asset)),
        alt: text(b.alt),
        ...(text(b.caption) ? { caption: text(b.caption) } : {}),
      });
    } else if (b._type === "video" && YOUTUBE_ID.test(b.id ?? "")) {
      out.push({ t: "video", id: b.id, title: text(b.title) || "Watch the film" });
    }
  }
  return out;
}

/* ---------- Menus ---------- */

/* The Studio's rules for Belly (schemaTypes/menu.ts): one figure per dish, or
   none for a market price ("see the board"); V and Vegan marks only. */
const MENU_PRICE = /^\d{1,3}(?:\.\d{1,2})?$/;
const MARKS = new Set(["v", "ve"]);
const isText = (v) => typeof v === "string" && v.trim() !== "";
const optText = (v) => v == null || typeof v === "string";

/** Everything lib/menu.ts relies on, checked before anything on disk changes. */
export function checkMenu(m) {
  const where = `pull-cms: menu "${m?.id}"`;
  if (m?.restaurant !== cms.site) throw new Error(`${where} belongs to ${JSON.stringify(m?.restaurant)}, not ${cms.site}`);
  if (!Array.isArray(m.sections) || m.sections.length === 0) throw new Error(`${where} has no sections`);
  m.sections.forEach((s, si) => {
    const at = `${where}, section ${si + 1} (${JSON.stringify(s?.title)})`;
    if (!isText(s?.title)) throw new Error(`${at} has no heading`);
    if (!Array.isArray(s.items)) throw new Error(`${at} has no dishes`);
    s.items.forEach((i, ii) => {
      const it = `${at}, dish ${ii + 1} (${JSON.stringify(i?.name)})`;
      if (!isText(i?.name)) throw new Error(`${it} has no name`);
      if (!optText(i.description)) throw new Error(`${it}: description is not text`);
      if (i.hide != null && typeof i.hide !== "boolean") throw new Error(`${it}: hide is not true/false`);
      if (i.price != null && i.price !== "" && (typeof i.price !== "string" || !MENU_PRICE.test(i.price))) throw new Error(`${it} has price ${JSON.stringify(i.price)}`);
      if (i.dietary != null && !(Array.isArray(i.dietary) && i.dietary.every((d) => MARKS.has(d))))
        throw new Error(`${it} has marks ${JSON.stringify(i.dietary)}; Belly prints V and VG only`);
    });
  });
  /* A menu with every dish hidden would print an empty page. */
  if (!m.sections.some((s) => s.items.some((i) => !i.hide))) throw new Error(`${where}: every dish is hidden. Show at least one.`);
}

/** One checked menu, as plain JSON for lib/menu.ts. Hidden dishes, and sections left empty, are dropped. */
export function shapeMenu(m) {
  checkMenu(m);
  return {
    id: m.id,
    title: text(m.title),
    sections: m.sections
      .map((s) => ({ ...s, items: s.items.filter((i) => !i.hide) }))
      .filter((s) => s.items.length > 0)
      .map((s) => ({
        title: text(s.title),
        items: s.items.map((i) => ({
          name: text(i.name),
          ...(isText(i.price) ? { price: i.price } : {}),
          ...(isText(i.description) ? { description: text(i.description) } : {}),
          ...(i.dietary?.length ? { dietary: [...i.dietary] } : {}),
        })),
      })),
  };
}

/** The menus, in cms.menus.ids order. */
async function pullMenus() {
  const { ids } = cms.menus;
  const docs = await query(cms.menus.query, { ids });
  if (!Array.isArray(docs)) throw new Error("pull-cms: the menu query did not return a list.");
  const missing = ids.filter((id) => !docs.some((d) => d?.id === id));
  if (missing.length) throw new Error(`pull-cms: menus missing from the CMS (or not published): ${missing.join(", ")}`);
  return ids.map((id) => shapeMenu(docs.find((d) => d.id === id)));
}

/* ---------- Site photos ---------- */

const PHOTO = `{ alt, crop, hotspot, "asset": asset->{ _id, url, "w": metadata.dimensions.width, "h": metadata.dimensions.height } }`;
const P = cms.photos;
export const photosQuery = `*[_id == $id][0]{ ${P.spots.map((s) => `"${s}": ${s}${PHOTO}`).join(", ")}, "loader": loader[]${PHOTO}, "gallery": gallery[]{ title, kind, "image": image${PHOTO} } }`;

/* Saved sizes: the badge is shown at 56px at most; the loader's photos are
   small on screen and must not slow a first visit; link previews are 1200 wide,
   and JPEG, which every app that shows them can read. */
const SPOT_SAVE = {
  michelin: { long: 256, format: "png" },
  // The link-preview shape (1200×630); paper behind any transparency.
  shareImage: { ratio: 1200 / 630, long: 1200, format: "jpg", bg: "FDFBF6" },
};
/* The loader's frame is always 2:3 portrait (globals.css .loader__photos), so
   each photo is cut to that shape around its hotspot and saved 426×640. */
const LOADER = { ratio: 2 / 3, long: 640 };

/** Everything lib/photos.ts relies on, checked before anything on disk changes. */
export function checkPhotos(doc) {
  if (!doc || typeof doc !== "object") throw new Error(`pull-cms: "${P.id}" is missing from the CMS, or not published`);
  const decorative = new Set(P.decorative);
  for (const spot of P.spots) {
    const where = `pull-cms: site photo "${spot}"`;
    if (!doc[spot]?.asset) throw new Error(`${where} has no photo`);
    hashOf(doc[spot].asset);
    cropRect(doc[spot].asset, doc[spot].crop);
    if (!decorative.has(spot) && !text(doc[spot].alt)) throw new Error(`${where} has no description`);
  }
  if (!doc.michelin.asset._id.endsWith("-png")) throw new Error("pull-cms: the MICHELIN badge must be a PNG");
  const list = (name, { min, max }) => {
    const v = doc[name];
    if (!Array.isArray(v) || v.length < min || v.length > max) {
      throw new Error(`pull-cms: ${name} has ${Array.isArray(v) ? v.length : "no"} photos; between ${min} and ${max} are needed`);
    }
    return v;
  };
  list("loader", P.loader).forEach((p, i) => {
    if (!p?.asset) throw new Error(`pull-cms: loader photo ${i + 1} is empty`);
    hashOf(p.asset);
    cropRect(p.asset, p.crop);
  });
  const kinds = new Set(P.galleryKinds);
  list("gallery", P.gallery).forEach((g, i) => {
    const where = `pull-cms: gallery photo ${i + 1} (${JSON.stringify(g?.title)})`;
    if (!text(g?.title)) throw new Error(`${where} has no caption`);
    if (!kinds.has(g.kind)) throw new Error(`${where} has category ${JSON.stringify(g.kind)}`);
    if (!g.image?.asset) throw new Error(`${where} has no photo`);
    hashOf(g.image.asset);
    cropRect(g.image.asset, g.image.crop);
    if (!text(g.image.alt)) throw new Error(`${where} has no description`);
  });
}

/** The checked document as plain JSON for lib/photos.ts, saving each photo into WORK_DIR. */
async function shapePhotos(doc) {
  const save = async (p, { ratio, ...opts } = {}) => {
    const rect = ratio ? fitRect(p.asset, p.crop, p.hotspot, ratio) : cropRect(p.asset, p.crop);
    return { ...(await localImage(p.asset, { rect, ...opts })), focus: focusIn(p.asset, rect, p.hotspot) };
  };
  const decorative = new Set(P.decorative);
  const spots = {};
  for (const spot of P.spots) {
    spots[spot] = { ...(await save(doc[spot], SPOT_SAVE[spot])), alt: decorative.has(spot) ? "" : text(doc[spot].alt) };
  }
  const loader = [];
  for (const p of doc.loader) loader.push(await save(p, LOADER));
  const gallery = [];
  for (const g of doc.gallery) {
    gallery.push({ ...(await save(g.image)), alt: text(g.image.alt), title: text(g.title), kind: g.kind });
  }
  return { spots, loader, gallery };
}

/* ---------- Pull ---------- */

async function pull() {
  // Menus first: a bad or missing menu stops the pull before anything on disk changes.
  const menus = await pullMenus();
  // Likewise the site photos: checked whole before any are downloaded.
  const photosDoc = await query(photosQuery, { id: P.id });
  checkPhotos(photosDoc);
  const posts = await query(cms.query, { site: cms.site });
  /* An empty answer is far more likely a broken query or a private dataset
     than a journal with nothing in it, and an empty snapshot also fails
     `next build` (the post route must prerender at least one page). */
  if (!Array.isArray(posts) || posts.length === 0) throw new Error("pull-cms: the CMS returned no posts; keeping the last snapshot.");
  posts.forEach(check);
  const dupes = posts.map((p) => p.slug).filter((s, i, all) => all.indexOf(s) !== i);
  if (dupes.length) throw new Error(`pull-cms: two posts share the address ${[...new Set(dupes)].join(", ")}`);
  await fs.rm(WORK_DIR, { recursive: true, force: true });
  await fs.mkdir(WORK_DIR, { recursive: true });

  const shaped = [];
  for (const p of posts) {
    shaped.push({
      kind: p.kind,
      slug: p.slug,
      title: text(p.title),
      date: p.date,
      summary: text(p.summary),
      category: text(p.category) || null,
      author: text(p.author) || null,
      url: p.url ?? null,
      outlet: p.outlet ?? null,
      image: { ...(await localImage(p.image.asset)), alt: text(p.image.alt) },
      body: p.kind === "link" ? [] : await shapeBody(p.body),
    });
  }

  const photos = await shapePhotos(photosDoc);

  /* The menus do not depend on the photos, so they go in first: a failure in
     the photo swap below then leaves a whole menu and the old journal. */
  await fs.writeFile(`${MENU_SNAPSHOT}.partial`, `${JSON.stringify({ menus }, null, 2)}\n`);
  await fs.rename(`${MENU_SNAPSHOT}.partial`, MENU_SNAPSHOT);
  // Write the new snapshot beside the old one first, so the swap below is quick renames.
  await fs.writeFile(`${SNAPSHOT}.partial`, `${JSON.stringify({ posts: shaped }, null, 2)}\n`);
  await fs.writeFile(`${PHOTO_SNAPSHOT}.partial`, `${JSON.stringify(photos, null, 2)}\n`);

  // Move the old photos aside rather than deleting them, so a failed rename can put them back.
  await fs.rm(OLD_DIR, { recursive: true, force: true });
  await fs.rename(IMAGE_DIR, OLD_DIR).catch((e) => {
    if (e.code !== "ENOENT") throw e;
  });
  /* Both snapshots point into public/cms, so they swap with it: each old one is
     moved aside too, and a failure anywhere puts the photos and every
     snapshot back as they were. */
  const SNAPS = [SNAPSHOT, PHOTO_SNAPSHOT];
  for (const snap of SNAPS) await fs.rm(`${snap}.old`, { force: true });
  try {
    await fs.rename(WORK_DIR, IMAGE_DIR);
    for (const snap of SNAPS) {
      await fs.rename(snap, `${snap}.old`).catch((e) => {
        if (e.code !== "ENOENT") throw e;
      });
      await fs.rename(`${snap}.partial`, snap);
    }
  } catch (e) {
    await fs.rm(IMAGE_DIR, { recursive: true, force: true });
    await fs.rename(OLD_DIR, IMAGE_DIR).catch(() => {});
    for (const snap of SNAPS) await fs.rename(`${snap}.old`, snap).catch(() => {});
    throw e;
  }
  await fs.rm(OLD_DIR, { recursive: true, force: true });
  for (const snap of SNAPS) await fs.rm(`${snap}.old`, { force: true });
  console.log(`pull-cms: ${shaped.length} posts, ${Object.keys(photos.spots).length} site photos, ${photos.loader.length} loader and ${photos.gallery.length} gallery photos; ${images.size} files -> ${cms.imageDir}`);
  const dishes = menus.reduce((n, m) => n + m.sections.reduce((k, s) => k + s.items.length, 0), 0);
  console.log(`pull-cms: ${menus.length} menus, ${dishes} dishes -> ${cms.menus.snapshot}`);
}

/* Run only from the command line, so tests can import checkMenu, shapeMenu,
   checkPhotos, cropRect, fitRect and focusIn.
   Real paths on both sides: through a symlink (macOS /tmp, some CI
   checkouts) argv[1] keeps the link while import.meta.url resolves it, and
   the pull would silently not run. */
const isCli = (() => {
  try {
    return realpathSync(process.argv[1] ?? "") === fileURLToPath(import.meta.url);
  } catch {
    return false;
  }
})();
if (isCli) {
  if (process.env.SKIP_CMS_PULL === "1") {
    console.log("pull-cms: SKIP_CMS_PULL=1, using the committed snapshots.");
  } else {
    try {
      await pull();
    } finally {
      // A failed pull leaves the last good set alone and nothing half-written in public/ or lib/.
      await fs.rm(WORK_DIR, { recursive: true, force: true });
      await fs.rm(`${SNAPSHOT}.partial`, { force: true });
      await fs.rm(`${MENU_SNAPSHOT}.partial`, { force: true });
      await fs.rm(`${PHOTO_SNAPSHOT}.partial`, { force: true });
    }
  }
}
