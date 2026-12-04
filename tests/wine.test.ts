import { describe, expect, it } from "vitest";
import { drinks, FIXED_ANCHORS, food, toSections } from "@/lib/menu";
import { wine } from "@/lib/wine";

describe("wine list", () => {
  it("has the six sections in list order", () => {
    expect(wine.map((s) => s.title)).toEqual(["Sparkling", "Rosé", "White", "Orange", "Red", "Sweet"]);
  });

  it.each(wine.map((s): [string, typeof s] => [s.title, s]))("%s: every wine has a name, origin, grapes and sane prices", (_t, sec) => {
    expect(sec.wines.length).toBeGreaterThan(0);
    for (const w of sec.wines) {
      for (const f of [w.name, w.region, w.grapes]) expect(f.trim().length, w.name).toBeGreaterThan(0);
      expect(w.bottle, w.name).toBeGreaterThan(0);
      if (w.glass !== undefined) expect(w.glass, w.name).toBeLessThan(w.bottle);
      if (w.carafe !== undefined) {
        expect(w.carafe, w.name).toBeLessThan(w.bottle);
        if (w.glass !== undefined) expect(w.carafe, w.name).toBeGreaterThan(w.glass);
      }
    }
  });

  it("names are unique and section ids clash with nothing else on the page", () => {
    const names = wine.flatMap((s) => s.wines.map((w) => w.name));
    expect(new Set(names).size).toBe(names.length);
    const wineIds = wine.map((s) => s.id);
    expect(new Set(wineIds).size).toBe(wineIds.length);
    const cms = [...food, ...drinks].map((s) => s.id);
    const pageIds = ["drinks", "wine", "main", "menu", "menu-h", "drinks-h", "wine-h", ...cms, ...cms.map((id) => `${id}-h`)];
    for (const id of wineIds) expect(pageIds).not.toContain(id);
  });

  it("a CMS section titled like a wine section steps aside", () => {
    expect(FIXED_ANCHORS).toEqual(expect.arrayContaining(wine.map((s) => s.id)));
    const [sec] = toSections({ id: "x", title: "x", sections: [{ title: "Wine red", items: [] }] });
    expect(sec.id).toBe("wine-red-2");
  });
});
