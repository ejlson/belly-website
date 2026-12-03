import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { anchor, drinks, FIXED_ANCHORS, food, formatPrice, toDish, toSections, type Dish } from "@/lib/menu";

const root = join(__dirname, "..");

describe("formatPrice", () => {
  it("shows whole pounds bare", () => {
    expect(formatPrice(14)).toBe("14");
    expect(formatPrice(7)).toBe("7");
    expect(formatPrice(0)).toBe("0");
    expect(formatPrice(100)).toBe("100");
  });

  it("shows pence to two places", () => {
    expect(formatPrice(3.5)).toBe("3.50");
    expect(formatPrice(3.75)).toBe("3.75");
    expect(formatPrice(5.5)).toBe("5.50");
    expect(formatPrice(0.5)).toBe("0.50");
  });

  it("treats a float that is exactly whole as whole", () => {
    expect(formatPrice(14.0)).toBe("14");
  });
});

describe("menu data", () => {
  const groups: [string, Dish[]][] = [
    ...food.map((s): [string, Dish[]] => [`food:${s.id}`, s.items]),
    ...drinks.map((s): [string, Dish[]] => [`drinks:${s.id}`, s.items]),
  ];

  it("has food and drinks", () => {
    expect(food.length).toBeGreaterThan(0);
    expect(drinks.length).toBeGreaterThan(0);
  });

  it.each(groups)("%s has dishes", (_label, items) => {
    expect(items.length).toBeGreaterThan(0);
  });

  it.each(groups)("%s: every dish has a name and a positive price or null", (_label, items) => {
    for (const d of items) {
      expect(typeof d.name, JSON.stringify(d)).toBe("string");
      expect(d.name.trim().length, JSON.stringify(d)).toBeGreaterThan(0);
      if (d.price !== null) {
        expect(typeof d.price, d.name).toBe("number");
        expect(Number.isFinite(d.price), d.name).toBe(true);
        expect(d.price, d.name).toBeGreaterThan(0);
      }
    }
  });

  it("section anchors are unique and never take the page's own", () => {
    const ids = [...food, ...drinks].map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of FIXED_ANCHORS) expect(ids).not.toContain(id);
  });

  it("the menu page links to every food section, then drinks and wine", () => {
    const page = readFileSync(join(root, "app/menu/page.tsx"), "utf8");
    expect(page).toMatch(/food\.map\(\(sec\) => \(\s*<a key=\{sec\.id\} className="ul" href=\{`#\$\{sec\.id\}`\}/);
    expect(page).toMatch(/id=\{sec\.id\}/);
    expect(page).toMatch(/<section[^>]*\bid="drinks"/);
    expect(page).toMatch(/<section[^>]*\bid="wine"/);
  });
});

describe("CMS menu to the page's shapes", () => {
  it("makes anchors from headings", () => {
    expect(anchor("Small plates")).toBe("small-plates");
    expect(anchor("Rosé & Orange")).toBe("rose-and-orange");
  });

  it("reads prices, marks and descriptions", () => {
    expect(toDish({ name: "Almonds", price: "3.5", dietary: ["ve"] })).toEqual({ name: "Almonds", price: 3.5, tag: "VG" });
    expect(toDish({ name: "Bread", price: "4.50", dietary: ["v"] })).toEqual({ name: "Bread", price: 4.5, tag: "V" });
    expect(toDish({ name: "Scallop", description: "See the board" })).toEqual({ name: "Scallop", desc: "See the board", price: null });
    // A dish ticked both vegetarian and vegan prints as vegan.
    expect(toDish({ name: "Rice", price: "3", dietary: ["v", "ve"] }).tag).toBe("VG");
  });

  it("keeps anchors unique when headings clash with each other or the page", () => {
    const ids = toSections({
      id: "x",
      title: "x",
      sections: [
        { title: "Drinks", items: [{ name: "a", price: "1" }] },
        { title: "Sides", items: [{ name: "b", price: "1" }] },
        { title: "Sides!", items: [{ name: "c", price: "1" }] },
      ],
    }).map((s) => s.id);
    expect(ids).toEqual(["drinks-2", "sides", "sides-2"]);
  });
});
