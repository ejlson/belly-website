import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import cms from "@/lib/cms.json";
import snapshot from "@/lib/menu.snapshot.json";

/* scripts/pull-cms.mjs has no type declarations; these are the shapes this file relies on. */
type Item = { name?: unknown; price?: unknown; description?: unknown; dietary?: unknown; hide?: unknown };
type Section = { title?: unknown; items?: Item[] };
type RawMenu = { id?: string; restaurant?: unknown; title?: unknown; sections?: Section[] };
type Rect = { x: number; y: number; w: number; h: number };
type PullCms = {
  checkPhotos: (doc: unknown) => void;
  cropRect: (asset: { _id: string; w: number; h: number }, crop?: unknown) => Rect;
  fitRect: (asset: { _id: string; w: number; h: number }, crop: unknown, hotspot: unknown, ratio: number) => Rect;
  focusIn: (asset: { w: number; h: number }, rect: Rect, hotspot?: unknown) => string;
  photosQuery: string;
  checkMenu: (m: unknown) => void;
  shapeMenu: (m: unknown) => { id: string; title: string; sections: { title: string; items: Record<string, unknown>[] }[] };
};

// A non-literal specifier keeps tsc from resolving the untyped .mjs; vitest resolves it at run time.
const SCRIPT = "../scripts/pull-cms.mjs";
let checkMenu: PullCms["checkMenu"];
let shapeMenu: PullCms["shapeMenu"];
let checkPhotos: PullCms["checkPhotos"];
let cropRect: PullCms["cropRect"];
let fitRect: PullCms["fitRect"];
let focusIn: PullCms["focusIn"];
let photosQuery: PullCms["photosQuery"];
const fetchSpy = vi.fn(() => Promise.reject(new Error("pull-cms touched the network on import")));

beforeAll(async () => {
  vi.stubGlobal("fetch", fetchSpy);
  ({ checkMenu, shapeMenu, checkPhotos, cropRect, fitRect, focusIn, photosQuery } = (await import(/* @vite-ignore */ SCRIPT)) as PullCms);
});

afterEach(() => {
  expect(fetchSpy).not.toHaveBeenCalled();
});

function menu(over: Partial<RawMenu> = {}): RawMenu {
  return {
    id: "menu-belly-food",
    restaurant: "belly",
    title: " Food ",
    sections: [{ title: "Small plates", items: [{ name: "Almonds", price: "3.5", dietary: ["ve"] }] }],
    ...over,
  };
}
const withItem = (item: Item): RawMenu => menu({ sections: [{ title: "Small plates", items: [item] }] });

describe("importing scripts/pull-cms.mjs", () => {
  it("exports checkMenu and shapeMenu without pulling", () => {
    expect(typeof checkMenu).toBe("function");
    expect(typeof shapeMenu).toBe("function");
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe("checkMenu", () => {
  it("accepts a well formed Belly menu", () => {
    expect(() => checkMenu(menu())).not.toThrow();
  });

  it("rejects another restaurant's menu, or one with no restaurant", () => {
    expect(() => checkMenu(menu({ restaurant: "bintang" }))).toThrow(/belongs to "bintang", not belly/);
    expect(() => checkMenu(menu({ restaurant: undefined }))).toThrow(/not belly/);
    expect(() => checkMenu(undefined)).toThrow(/not belly/);
  });

  it.each(["7 / 55", "£8", "8.555", "1000", "8.", ".5", "abc", " 8", "8 "])("rejects price %j", (price) => {
    expect(() => checkMenu(withItem({ name: "Wine", price }))).toThrow(/has price/);
  });

  it("rejects a price that is not a string", () => {
    expect(() => checkMenu(withItem({ name: "Wine", price: 8 }))).toThrow(/has price/);
  });

  it.each(["0", "7", "12.5", "3.50", "999.99"])("accepts price %j", (price) => {
    expect(() => checkMenu(withItem({ name: "Wine", price }))).not.toThrow();
  });

  it("allows an empty or missing price (market price)", () => {
    expect(() => checkMenu(withItem({ name: "Scallop" }))).not.toThrow();
    expect(() => checkMenu(withItem({ name: "Scallop", price: "" }))).not.toThrow();
    expect(() => checkMenu(withItem({ name: "Scallop", price: null }))).not.toThrow();
  });

  it("allows V and VG marks, or none", () => {
    for (const dietary of [["v"], ["ve"], ["v", "ve"], [], null, undefined]) {
      expect(() => checkMenu(withItem({ name: "Rice", price: "3", dietary })), JSON.stringify(dietary)).not.toThrow();
    }
  });

  it.each([[["gf"]], [["v", "gf"]], [["V"]], [["vg"]], ["v"]])("rejects marks %j", (dietary) => {
    expect(() => checkMenu(withItem({ name: "Rice", price: "3", dietary }))).toThrow(/V and VG only/);
  });

  it("rejects a section with no heading", () => {
    for (const title of [undefined, "", "   ", 3]) {
      expect(() => checkMenu(menu({ sections: [{ title, items: [{ name: "a", price: "1" }] }] })), String(title)).toThrow(
        /has no heading/,
      );
    }
  });

  it("rejects a dish with no name", () => {
    for (const name of [undefined, "", "  ", 4]) {
      expect(() => checkMenu(withItem({ name, price: "1" })), String(name)).toThrow(/has no name/);
    }
  });

  it("rejects a menu with no sections, or a section with no dish list", () => {
    expect(() => checkMenu(menu({ sections: [] }))).toThrow(/has no sections/);
    expect(() => checkMenu(menu({ sections: undefined }))).toThrow(/has no sections/);
    expect(() => checkMenu(menu({ sections: [{ title: "Sides" }] }))).toThrow(/has no dishes/);
  });

  it("rejects a description that is not text, and a hide that is not true/false", () => {
    expect(() => checkMenu(withItem({ name: "a", price: "1", description: 5 }))).toThrow(/description is not text/);
    expect(() => checkMenu(withItem({ name: "a", price: "1", hide: "yes" }))).toThrow(/hide is not true\/false/);
  });

  it("rejects a menu where every dish is hidden", () => {
    const m = menu({
      sections: [
        { title: "Small plates", items: [{ name: "a", price: "1", hide: true }] },
        { title: "Sides", items: [{ name: "b", price: "2", hide: true }] },
      ],
    });
    expect(() => checkMenu(m)).toThrow(/every dish is hidden/);
  });

  it("rejects a menu whose only sections are empty", () => {
    expect(() => checkMenu(menu({ sections: [{ title: "Sides", items: [] }] }))).toThrow(/every dish is hidden/);
  });

  it("names the menu, section and dish in its error", () => {
    expect(() => checkMenu(withItem({ name: "Wine", price: "£8" }))).toThrow(
      'pull-cms: menu "menu-belly-food", section 1 ("Small plates"), dish 1 ("Wine") has price "£8"',
    );
  });
});

describe("shapeMenu", () => {
  it("checks first", () => {
    expect(() => shapeMenu(menu({ restaurant: "bunso" }))).toThrow(/not belly/);
    expect(() => shapeMenu(withItem({ name: "Wine", price: "7 / 55" }))).toThrow(/has price/);
  });

  it("drops hidden dishes and the sections they leave empty", () => {
    const out = shapeMenu(
      menu({
        sections: [
          { title: "Small plates", items: [{ name: "a", price: "1" }, { name: "gone", price: "2", hide: true }] },
          { title: "Specials", items: [{ name: "gone too", price: "9", hide: true }] },
          { title: "Empty", items: [] },
          { title: "Sides", items: [{ name: "b", price: "3", hide: false }] },
        ],
      }),
    );
    expect(out.sections.map((s) => s.title)).toEqual(["Small plates", "Sides"]);
    expect(out.sections[0].items.map((i) => i.name)).toEqual(["a"]);
    expect(out.sections[1].items.map((i) => i.name)).toEqual(["b"]);
  });

  it("trims text, keeps only fields that are set, and drops restaurant and hide", () => {
    const out = shapeMenu(
      menu({
        sections: [
          {
            title: "  Small plates ",
            items: [
              { name: " Almonds ", price: "3.5", dietary: ["ve"], description: "  Roasted  ", hide: false },
              { name: "Scallop", price: "", description: "   ", dietary: [] },
              { name: "Bread", price: null, description: null, dietary: null },
            ],
          },
        ],
      }),
    );
    expect(out).toEqual({
      id: "menu-belly-food",
      title: "Food",
      sections: [
        {
          title: "Small plates",
          items: [
            { name: "Almonds", price: "3.5", description: "Roasted", dietary: ["ve"] },
            { name: "Scallop" },
            { name: "Bread" },
          ],
        },
      ],
    });
  });

  it("does not share the dietary array with its input", () => {
    const dietary = ["v"];
    const out = shapeMenu(withItem({ name: "Rice", price: "3", dietary }));
    dietary.push("ve");
    expect(out.sections[0].items[0].dietary).toEqual(["v"]);
  });
});

describe("lib/menu.snapshot.json", () => {
  it("holds the menus cms.menus.ids names, in that order", () => {
    expect(snapshot.menus.map((m) => m.id)).toEqual(cms.menus.ids);
  });

  it.each(snapshot.menus.map((m): [string, (typeof snapshot.menus)[number]] => [m.id, m]))(
    "%s round-trips through shapeMenu unchanged",
    (_id, m) => {
      expect(shapeMenu({ ...m, restaurant: cms.site })).toEqual(m);
    },
  );
});

/* ---------- Site photos ---------- */

const CDN = `https://cdn.sanity.io/images/${cms.project}/${cms.dataset}/`;
const asset = (n: number, fmt = "jpg", w = 1600, h = 1066) => {
  const hash = n.toString(16).padStart(40, "a");
  return { _id: `image-${hash}-${w}x${h}-${fmt}`, url: `${CDN}${hash}-${w}x${h}.${fmt}`, w, h };
};
type Doc = Record<string, unknown> & { loader: unknown[]; gallery: Record<string, unknown>[] };
function photosDoc(): Doc {
  const doc: Doc = { loader: [], gallery: [] };
  cms.photos.spots.forEach((s, i) => {
    doc[s] = { asset: s === "michelin" ? asset(i, "png", 1500, 1500) : asset(i), alt: `Photo ${s}` };
  });
  doc.loader = Array.from({ length: cms.photos.loader.min }, (_, i) => ({ asset: asset(100 + i) }));
  doc.gallery = Array.from({ length: cms.photos.gallery.min }, (_, i) => ({
    title: `Frame ${i}`,
    kind: "Plates",
    image: { asset: asset(200 + i), alt: `Gallery photo ${i}` },
  }));
  return doc;
}

describe("checkPhotos", () => {
  it("accepts a complete document", () => {
    expect(() => checkPhotos(photosDoc())).not.toThrow();
  });

  it("rejects a missing or unpublished document", () => {
    expect(() => checkPhotos(null)).toThrow(/missing from the CMS, or not published/);
  });

  it.each(cms.photos.spots)("rejects an empty %s", (spot) => {
    const doc = photosDoc();
    doc[spot] = { alt: "x" };
    expect(() => checkPhotos(doc)).toThrow(new RegExp(`"${spot}" has no photo`));
  });

  it("needs a description on every photo that is not decorative, and not on decorative ones", () => {
    const decorative = new Set(cms.photos.decorative);
    for (const spot of cms.photos.spots) {
      const doc = photosDoc();
      (doc[spot] as { alt?: string }).alt = "  ";
      if (decorative.has(spot)) expect(() => checkPhotos(doc)).not.toThrow();
      else expect(() => checkPhotos(doc)).toThrow(new RegExp(`"${spot}" has no description`));
    }
  });

  it("refuses a photo from anywhere but this project's image host", () => {
    const doc = photosDoc();
    (doc.founder as { asset: { url: string } }).asset.url = "https://example.com/x.jpg";
    expect(() => checkPhotos(doc)).toThrow(/not on https:\/\/cdn\.sanity\.io/);
  });

  it("needs the MICHELIN badge to be a PNG", () => {
    const doc = photosDoc();
    doc.michelin = { asset: asset(9), alt: "Badge" };
    expect(() => checkPhotos(doc)).toThrow(/must be a PNG/);
  });

  it.each([
    ["loader", cms.photos.loader.min - 1],
    ["loader", cms.photos.loader.max + 1],
    ["gallery", cms.photos.gallery.min - 1],
    ["gallery", cms.photos.gallery.max + 1],
  ] as const)("rejects %s with %i photos", (list, n) => {
    const doc = photosDoc();
    const one = doc[list][0];
    doc[list] = Array(n).fill(one);
    expect(() => checkPhotos(doc)).toThrow(new RegExp(`${list} has ${n} photos`));
  });

  it("rejects an empty loader photo", () => {
    const doc = photosDoc();
    doc.loader[1] = {};
    expect(() => checkPhotos(doc)).toThrow(/loader photo 2 is empty/);
  });

  it("needs a caption, a known category, a photo and a description on every gallery photo", () => {
    const cases: [Record<string, unknown>, RegExp][] = [
      [{ title: " " }, /has no caption/],
      [{ kind: "Food" }, /has category "Food"/],
      [{ kind: "plates" }, /has category "plates"/],
      [{ image: { alt: "x" } }, /has no photo/],
      [{ image: { asset: asset(300), alt: "" } }, /has no description/],
    ];
    for (const [change, error] of cases) {
      const doc = photosDoc();
      doc.gallery[2] = { ...doc.gallery[2], ...change };
      expect(() => checkPhotos(doc)).toThrow(error);
    }
  });

  it("asks for every spot, the loader and the gallery", () => {
    for (const spot of cms.photos.spots) expect(photosQuery).toContain(`"${spot}": ${spot}{`);
    expect(photosQuery).toContain('"loader": loader[]{');
    expect(photosQuery).toContain('"gallery": gallery[]{');
  });
});

describe("cropRect", () => {
  const a = { _id: "image-x-2000x1000-jpg", w: 2000, h: 1000 };

  it("is the whole photo with no crop", () => {
    expect(cropRect(a)).toEqual({ x: 0, y: 0, w: 2000, h: 1000 });
    expect(cropRect(a, {})).toEqual({ x: 0, y: 0, w: 2000, h: 1000 });
  });

  it("cuts the editor's crop from each side", () => {
    expect(cropRect(a, { top: 0.1, bottom: 0.2, left: 0.25, right: 0.05 })).toEqual({ x: 500, y: 100, w: 1400, h: 700 });
  });

  it("ignores nonsense values", () => {
    expect(cropRect(a, { top: -1, left: "0.5", right: 2 })).toEqual({ x: 0, y: 0, w: 2000, h: 1000 });
  });

  it("refuses a crop that leaves nothing", () => {
    expect(() => cropRect(a, { left: 0.6, right: 0.6 })).toThrow(/cropped to nothing/);
  });
});

describe("cropRect rounding", () => {
  it("never runs past the photo when an edge lands on a half pixel", () => {
    const b = { _id: "image-x-1066x1600-jpg", w: 1066, h: 1600 };
    for (const left of [0.25, 0.1, 0.333, 0.4999]) {
      for (const right of [0, 0.25, 0.1]) {
        const r = cropRect(b, { left, right });
        expect(r.x + r.w).toBeLessThanOrEqual(b.w);
        expect(r.x).toBeGreaterThanOrEqual(0);
      }
    }
  });
});

describe("fitRect", () => {
  const a = { _id: "image-x-2000x1000-jpg", w: 2000, h: 1000 };

  it("cuts a wide photo to a portrait shape around the hotspot", () => {
    expect(fitRect(a, undefined, { x: 0.25, y: 0.5 }, 2 / 3)).toEqual({ x: 167, y: 0, w: 667, h: 1000 });
  });

  it("centres it when there is no hotspot", () => {
    expect(fitRect(a, undefined, undefined, 1)).toEqual({ x: 500, y: 0, w: 1000, h: 1000 });
  });

  it("keeps the cut inside the photo and inside the editor's crop", () => {
    expect(fitRect(a, undefined, { x: 0.99, y: 0.5 }, 1)).toEqual({ x: 1000, y: 0, w: 1000, h: 1000 });
    expect(fitRect(a, { left: 0.1 }, { x: 0, y: 0.5 }, 1)).toEqual({ x: 200, y: 0, w: 1000, h: 1000 });
  });

  it("leaves a photo that is already the shape, give or take rounding", () => {
    const p = { _id: "image-x-1066x1600-jpg", w: 1066, h: 1600 };
    expect(fitRect(p, undefined, { x: 0.5, y: 0.9 }, 2 / 3)).toEqual({ x: 0, y: 0, w: 1066, h: 1600 });
  });

  it("cuts a tall photo to a wide shape around the hotspot", () => {
    const t = { _id: "image-x-1000x2000-jpg", w: 1000, h: 2000 };
    expect(fitRect(t, undefined, { x: 0.5, y: 0.1 }, 1200 / 630)).toEqual({ x: 0, y: 0, w: 1000, h: 525 });
  });
});

describe("focusIn", () => {
  const a = { w: 2000, h: 1000 };
  const whole = { x: 0, y: 0, w: 2000, h: 1000 };

  it("is the centre with no hotspot", () => {
    expect(focusIn(a, whole)).toBe("50% 50%");
  });

  it("is the hotspot's point as a percentage", () => {
    expect(focusIn(a, whole, { x: 0.3, y: 0.8 })).toBe("30% 80%");
  });

  it("is measured within the saved rectangle", () => {
    // The rectangle keeps x 400–1200; a hotspot at 0.4 (x 800) is its middle.
    expect(focusIn(a, { x: 400, y: 0, w: 800, h: 1000 }, { x: 0.4, y: 0.5 })).toBe("50% 50%");
  });

  it("stays inside the photo when the hotspot is outside the rectangle", () => {
    expect(focusIn(a, { x: 400, y: 0, w: 800, h: 700 }, { x: 0.05, y: 0.99 })).toBe("0% 100%");
  });
});
